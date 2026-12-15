-- ASTRA NEWS NETWORK — database schema (Step 5)
--
-- Security model
--   * Every table has Row Level Security on.
--   * Reads are allowed by policies (published news is public; the rest depends on role).
--   * Every write that changes a workflow state (save/submit/publish an article, verify a
--     reporter, record a payment …) goes through a SECURITY DEFINER function below, which
--     checks the caller's role and the business rules and writes the activity log.
--     Clients cannot update those tables directly.
--   * Keep the role → permission map in sync with src/lib/admin/permissions.ts.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('super_admin', 'admin', 'editor', 'reporter');
create type public.user_status as enum ('pending', 'active', 'suspended', 'rejected');
create type public.verification_status as enum ('not_submitted', 'pending', 'approved', 'rejected');
create type public.id_doc_type as enum ('aadhaar_masked', 'voter_id', 'pan', 'driving_licence');
create type public.subscription_status as enum ('none', 'active', 'expired');
create type public.payment_method as enum ('manual_upi', 'cash', 'razorpay');
create type public.article_status as enum ('draft', 'pending', 'changes_requested', 'published', 'rejected', 'archived');
create type public.media_type as enum ('image', 'video');
create type public.media_source as enum ('upload', 'youtube');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_hi text not null check (length(name_hi) between 1 and 40),
  name_en text not null check (length(name_en) between 1 and 40),
  visible boolean not null default true,
  position int not null default 0
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '' check (length(name) <= 80),
  phone text check (length(phone) <= 15),
  role public.app_role not null default 'reporter',
  status public.user_status not null default 'pending',
  city text check (length(city) <= 60),
  district text check (length(district) <= 60),
  bio text check (length(bio) <= 500),
  card_no text unique,
  created_at timestamptz not null default now()
);

create table public.verifications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  status public.verification_status not null default 'not_submitted',
  doc_type public.id_doc_type,
  -- Only the last 4 characters of the document number. Never the full number.
  doc_last4 text check (doc_last4 ~ '^[A-Z0-9]{4}$'),
  doc_file_name text,
  selfie_file_name text,
  submitted_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  note text check (length(note) <= 500)
);

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  status public.subscription_status not null default 'none',
  valid_till timestamptz
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  base_amount numeric(10, 2) not null check (base_amount >= 0),
  gst_rate numeric(5, 2) not null default 0 check (gst_rate >= 0),
  gst_amount numeric(10, 2) not null default 0 check (gst_amount >= 0),
  total numeric(10, 2) not null check (total >= 0),
  method public.payment_method not null,
  reference text check (length(reference) <= 64),
  period_start timestamptz not null,
  period_end timestamptz not null,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index payments_reference_unique on public.payments (reference) where reference is not null;
create index payments_user_idx on public.payments (user_id, created_at desc);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  category text not null references public.categories (slug) on update cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  status public.article_status not null default 'draft',
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  cover_media_id uuid,
  is_breaking boolean not null default false,
  is_exclusive boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  published_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text check (length(review_note) <= 1000)
);
create index articles_status_idx on public.articles (status, published_at desc);
create index articles_author_idx on public.articles (author_id, updated_at desc);
create index articles_category_idx on public.articles (category, published_at desc);

create table public.article_translations (
  article_id uuid not null references public.articles (id) on delete cascade,
  lang text not null check (lang in ('hi', 'en')),
  title text not null check (length(title) between 1 and 150),
  subtitle text not null default '' check (length(subtitle) <= 220),
  excerpt text not null default '' check (length(excerpt) <= 300),
  body_html text not null default '' check (length(body_html) <= 200000),
  primary key (article_id, lang)
);

create table public.article_media (
  id uuid primary key,
  article_id uuid not null references public.articles (id) on delete cascade,
  type public.media_type not null,
  source public.media_source not null,
  url text not null check (url ~ '^https://' and length(url) <= 1000),
  thumbnail text check (thumbnail ~ '^https://'),
  caption text check (length(caption) <= 300),
  alt text check (length(alt) <= 300),
  credit text check (length(credit) <= 120),
  position int not null default 0
);
create index article_media_article_idx on public.article_media (article_id, position);

create table public.media_library (
  id uuid primary key default gen_random_uuid(),
  type public.media_type not null,
  source public.media_source not null,
  url text not null check (url ~ '^https://' and length(url) <= 1000),
  title text not null check (length(title) between 1 and 120),
  added_by uuid references public.profiles (id) on delete set null,
  added_at timestamptz not null default now()
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  -- Facts needed to describe the action later (titles, names); rendered per language by the app.
  details jsonb not null default '{}'
);
create index activity_log_at_idx on public.activity_log (at desc);

create table public.settings (
  key text primary key,
  value jsonb not null
);

create sequence public.card_no_seq;

-- ---------------------------------------------------------------------------
-- Permission helpers
-- ---------------------------------------------------------------------------
create or replace function public.role_permissions(r public.app_role)
returns text[] language sql immutable as $$
  select case r
    when 'super_admin' then array[
      'articles.viewAll','articles.editAll','articles.publish','articles.delete','media.manage',
      'categories.manage','users.view','users.verify','users.suspend','users.roles',
      'payments.manage','activity.view','settings.manage']
    when 'admin' then array[
      'articles.viewAll','articles.editAll','articles.publish','articles.delete','media.manage',
      'categories.manage','users.view','users.verify','users.suspend','activity.view']
    when 'editor' then array['articles.viewAll','articles.editAll','articles.publish','media.manage']
    else array['reporter.portal']
  end
$$;

-- Does the signed-in, ACTIVE user have this permission?
create or replace function public.has_permission(perm text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p
    where p.id = auth.uid() and p.status = 'active' and perm = any (public.role_permissions(p.role))
  )
$$;

create or replace function public.role_rank(r public.app_role)
returns int language sql immutable as $$
  select case r when 'reporter' then 0 when 'editor' then 1 when 'admin' then 2 else 3 end
$$;

-- Card is valid: account active, ID approved, subscription paid and not expired.
create or replace function public.card_valid(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from profiles p
    join verifications v on v.user_id = p.id
    join subscriptions s on s.user_id = p.id
    where p.id = uid and p.status = 'active' and v.status = 'approved'
      and s.status = 'active' and s.valid_till > now() and p.card_no is not null
  )
$$;

create or replace function public.fail(code text)
returns void language plpgsql as $$
begin
  -- The app maps "ASTRA:<code>" to a translated message.
  raise exception using message = 'ASTRA:' || code, errcode = 'P0001';
end
$$;

create or replace function public.log_activity(p_action text, p_target_type text, p_target_id text, p_details jsonb)
returns void language sql security definer set search_path = public as $$
  insert into activity_log (actor_id, action, target_type, target_id, details)
  values (auth.uid(), p_action, p_target_type, p_target_id, coalesce(p_details, '{}'))
$$;

-- ---------------------------------------------------------------------------
-- New sign-ups → profile rows (reporter, pending)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), coalesce(left(new.raw_user_meta_data ->> 'name', 80), ''));
  insert into verifications (user_id) values (new.id);
  insert into subscriptions (user_id) values (new.id);
  return new;
end
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.verifications enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.articles enable row level security;
alter table public.article_translations enable row level security;
alter table public.article_media enable row level security;
alter table public.media_library enable row level security;
alter table public.activity_log enable row level security;
alter table public.settings enable row level security;

create policy "categories are public" on public.categories for select using (true);

create policy "own profile or user managers" on public.profiles for select
  using (id = auth.uid() or public.has_permission('users.view'));

create policy "own verification or verifiers" on public.verifications for select
  using (user_id = auth.uid() or public.has_permission('users.view'));

create policy "own subscription or user managers" on public.subscriptions for select
  using (user_id = auth.uid() or public.has_permission('users.view'));

create policy "own payments or payment managers" on public.payments for select
  using (user_id = auth.uid() or public.has_permission('payments.manage'));

create policy "published, own, or newsroom" on public.articles for select
  using (status = 'published' or author_id = auth.uid() or public.has_permission('articles.viewAll'));

create policy "translations follow article" on public.article_translations for select
  using (exists (select 1 from public.articles a where a.id = article_id));

create policy "media follow article" on public.article_media for select
  using (exists (select 1 from public.articles a where a.id = article_id));

create policy "library readable by active users" on public.media_library for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active'));
create policy "library managers add" on public.media_library for insert
  with check (public.has_permission('media.manage') and added_by = auth.uid());
create policy "library managers remove" on public.media_library for delete
  using (public.has_permission('media.manage'));

create policy "activity for managers" on public.activity_log for select
  using (public.has_permission('activity.view'));

create policy "settings readable by signed-in users" on public.settings for select
  using (auth.uid() is not null);

-- Bylines: anyone signed in may see names (not emails/phones) of people.
create view public.people with (security_invoker = false) as
  select id, name, role, district from public.profiles;
revoke all on public.people from anon, public;
grant select on public.people to authenticated;

-- ---------------------------------------------------------------------------
-- Workflow functions (the only way to change these tables)
-- ---------------------------------------------------------------------------

-- Reporter registration: fills the profile created at sign-up and submits the ID for checking.
create or replace function public.complete_registration(
  p_name text, p_phone text, p_city text, p_district text, p_bio text,
  p_doc_type public.id_doc_type, p_doc_last4 text, p_doc_file text, p_selfie_file text
) returns void language plpgsql security definer set search_path = public as $$
declare me profiles;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null then perform fail('not_signed_in'); end if;
  if me.role <> 'reporter' or exists (select 1 from verifications where user_id = me.id and status in ('pending', 'approved')) then
    perform fail('already_registered');
  end if;
  if length(trim(p_name)) < 3 then perform fail('invalid_input'); end if;
  if p_doc_type = 'aadhaar_masked' and upper(p_doc_last4) !~ '^[0-9]{4}$' then perform fail('invalid_input'); end if;
  if upper(p_doc_last4) !~ '^[A-Z0-9]{4}$' or coalesce(p_doc_file, '') = '' or coalesce(p_selfie_file, '') = '' then
    perform fail('invalid_input');
  end if;

  update profiles set name = trim(p_name), phone = nullif(trim(p_phone), ''), city = trim(p_city),
    district = trim(p_district), bio = nullif(trim(p_bio), ''), status = 'pending'
  where id = me.id;
  update verifications set status = 'pending', doc_type = p_doc_type, doc_last4 = upper(p_doc_last4),
    doc_file_name = left(p_doc_file, 200), selfie_file_name = left(p_selfie_file, 200), submitted_at = now(),
    reviewed_by = null, reviewed_at = null, note = null
  where user_id = me.id;
  perform log_activity('user.register', 'user', me.id::text, jsonb_build_object('name', trim(p_name)));
end
$$;

-- Create (p_id null) or update an article with its translations and media, atomically.
-- p = { slug, category, hi:{title,subtitle,excerpt,bodyHtml}, en:{…}|null, tags:[], media:[{id,type,source,url,thumbnail,caption,alt,credit}], coverMediaId, flags:{breaking,exclusive} }
create or replace function public.save_article(p_id uuid, p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me profiles;
  a articles;
  v_id uuid;
  v_publisher boolean := public.has_permission('articles.publish');
  v_slug text := lower(trim(p ->> 'slug'));
  v_title text := trim(p -> 'hi' ->> 'title');
  m jsonb;
  i int := 0;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null or me.status <> 'active' then perform fail('account_inactive'); end if;
  if v_title is null or v_title = '' then perform fail('title_required'); end if;
  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then perform fail('invalid_slug'); end if;
  if exists (select 1 from articles where slug = v_slug and id is distinct from p_id) then perform fail('slug_taken'); end if;
  if not exists (select 1 from categories where slug = p ->> 'category') then perform fail('invalid_input'); end if;

  if p_id is null then
    insert into articles (slug, category, author_id) values (v_slug, p ->> 'category', me.id) returning id into v_id;
    select * into a from articles where id = v_id;
  else
    select * into a from articles where id = p_id for update;
    if a.id is null then perform fail('not_found'); end if;
    if not (public.has_permission('articles.editAll')
            or (a.author_id = me.id and a.status in ('draft', 'changes_requested'))) then
      perform fail('forbidden');
    end if;
    v_id := a.id;
  end if;

  update articles set
    slug = case when a.status = 'published' then a.slug else v_slug end,
    category = p ->> 'category',
    tags = coalesce((select array_agg(left(trim(t), 40)) from jsonb_array_elements_text(coalesce(p -> 'tags', '[]')) t where trim(t) <> ''), '{}'),
    is_breaking = case when v_publisher then coalesce((p -> 'flags' ->> 'breaking')::boolean, false) else a.is_breaking end,
    is_exclusive = case when v_publisher then coalesce((p -> 'flags' ->> 'exclusive')::boolean, false) else a.is_exclusive end,
    updated_at = now()
  where id = v_id;

  -- translations
  insert into article_translations (article_id, lang, title, subtitle, excerpt, body_html)
  values (v_id, 'hi', v_title, coalesce(p -> 'hi' ->> 'subtitle', ''), coalesce(p -> 'hi' ->> 'excerpt', ''), coalesce(p -> 'hi' ->> 'bodyHtml', ''))
  on conflict (article_id, lang) do update set title = excluded.title, subtitle = excluded.subtitle,
    excerpt = excluded.excerpt, body_html = excluded.body_html;
  if jsonb_typeof(p -> 'en') = 'object' and trim(coalesce(p -> 'en' ->> 'title', '')) <> '' then
    insert into article_translations (article_id, lang, title, subtitle, excerpt, body_html)
    values (v_id, 'en', trim(p -> 'en' ->> 'title'), coalesce(p -> 'en' ->> 'subtitle', ''), coalesce(p -> 'en' ->> 'excerpt', ''), coalesce(p -> 'en' ->> 'bodyHtml', ''))
    on conflict (article_id, lang) do update set title = excluded.title, subtitle = excluded.subtitle,
      excerpt = excluded.excerpt, body_html = excluded.body_html;
  else
    delete from article_translations where article_id = v_id and lang = 'en';
  end if;

  -- media (replace the set, keep order)
  delete from article_media where article_id = v_id;
  for m in select * from jsonb_array_elements(coalesce(p -> 'media', '[]')) loop
    insert into article_media (id, article_id, type, source, url, thumbnail, caption, alt, credit, position)
    values ((m ->> 'id')::uuid, v_id, (m ->> 'type')::media_type, (m ->> 'source')::media_source, m ->> 'url',
            nullif(m ->> 'thumbnail', ''), nullif(m ->> 'caption', ''), nullif(m ->> 'alt', ''), nullif(m ->> 'credit', ''), i);
    i := i + 1;
  end loop;
  update articles set cover_media_id =
    (select id from article_media where article_id = v_id and id = nullif(p ->> 'coverMediaId', '')::uuid)
  where id = v_id;

  perform log_activity(case when p_id is null then 'article.create' else 'article.save' end, 'article', v_id::text,
    jsonb_build_object('title', v_title));
  return v_id;
end
$$;

-- Reporter → editors. Needs a valid (paid) reporter card.
create or replace function public.submit_article(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare a articles;
begin
  select * into a from articles where id = p_id for update;
  if a.id is null or a.author_id <> auth.uid() then perform fail('forbidden'); end if;
  if a.status not in ('draft', 'changes_requested') then perform fail('wrong_status'); end if;
  if not public.has_permission('articles.publish') and not public.card_valid(auth.uid()) then
    perform fail('card_required');
  end if;
  if length(regexp_replace(coalesce((select body_html from article_translations where article_id = p_id and lang = 'hi'), ''), '<[^>]*>', '', 'g')) < 40 then
    perform fail('body_too_short');
  end if;
  update articles set status = 'pending', submitted_at = now() where id = p_id;
  perform log_activity('article.submit', 'article', p_id::text,
    jsonb_build_object('title', (select title from article_translations where article_id = p_id and lang = 'hi')));
end
$$;

create or replace function public.review_article(p_id uuid, p_decision text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare a articles; v_title text;
begin
  if not public.has_permission('articles.publish') then perform fail('forbidden'); end if;
  select * into a from articles where id = p_id for update;
  if a.id is null then perform fail('not_found'); end if;
  select title into v_title from article_translations where article_id = p_id and lang = 'hi';

  if p_decision = 'publish' then
    if length(regexp_replace(coalesce((select body_html from article_translations where article_id = p_id and lang = 'hi'), ''), '<[^>]*>', '', 'g')) < 40 then
      perform fail('body_too_short');
    end if;
    update articles set status = 'published', published_at = coalesce(published_at, now()), updated_at = now(),
      reviewed_by = auth.uid(), review_note = null where id = p_id;
  elsif p_decision in ('changes', 'reject') then
    if length(trim(coalesce(p_note, ''))) < 5 then perform fail('note_required'); end if;
    update articles set status = case p_decision when 'changes' then 'changes_requested'::article_status else 'rejected'::article_status end,
      reviewed_by = auth.uid(), review_note = trim(p_note) where id = p_id;
  elsif p_decision = 'archive' then
    if a.status <> 'published' then perform fail('wrong_status'); end if;
    update articles set status = 'archived', updated_at = now() where id = p_id;
  else
    perform fail('invalid_input');
  end if;
  perform log_activity('article.' || p_decision, 'article', p_id::text, jsonb_build_object('title', v_title));
end
$$;

create or replace function public.delete_article(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare a articles; v_title text;
begin
  select * into a from articles where id = p_id for update;
  if a.id is null then perform fail('not_found'); end if;
  if not (public.has_permission('articles.delete') or (a.author_id = auth.uid() and a.status = 'draft')) then
    perform fail('forbidden');
  end if;
  select title into v_title from article_translations where article_id = p_id and lang = 'hi';
  delete from articles where id = p_id;
  perform log_activity('article.delete', 'article', p_id::text, jsonb_build_object('title', v_title));
end
$$;

-- Can `actor` manage `target`? Never yourself; Super Admin anyone else; others only lower roles.
create or replace function public.can_manage(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles a, profiles t
    where a.id = auth.uid() and t.id = target and a.id <> t.id and a.status = 'active'
      and (a.role = 'super_admin' or public.role_rank(a.role) > public.role_rank(t.role))
  )
$$;

create or replace function public.review_verification(p_user uuid, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare t profiles;
begin
  if not public.has_permission('users.verify') or not public.can_manage(p_user) then perform fail('forbidden'); end if;
  select * into t from profiles where id = p_user for update;
  if not p_approve and length(trim(coalesce(p_note, ''))) < 5 then perform fail('note_required'); end if;
  update verifications set status = case when p_approve then 'approved'::verification_status else 'rejected'::verification_status end,
    reviewed_by = auth.uid(), reviewed_at = now(), note = nullif(trim(coalesce(p_note, '')), '')
  where user_id = p_user;
  if p_approve and t.status <> 'suspended' then
    update profiles set status = 'active' where id = p_user;
  elsif not p_approve and t.status = 'pending' then
    update profiles set status = 'rejected' where id = p_user;
  end if;
  perform log_activity(case when p_approve then 'verification.approve' else 'verification.reject' end,
    'user', p_user::text, jsonb_build_object('name', t.name));
end
$$;

create or replace function public.set_user_status(p_user uuid, p_status public.user_status)
returns void language plpgsql security definer set search_path = public as $$
declare t profiles;
begin
  if not public.has_permission('users.suspend') or not public.can_manage(p_user) then perform fail('forbidden'); end if;
  if p_status not in ('active', 'suspended') then perform fail('invalid_input'); end if;
  select * into t from profiles where id = p_user;
  if p_status = 'active' and not exists (select 1 from verifications where user_id = p_user and status = 'approved') then
    perform fail('verify_first');
  end if;
  update profiles set status = p_status where id = p_user;
  perform log_activity(case when p_status = 'suspended' then 'user.suspend' else 'user.activate' end,
    'user', p_user::text, jsonb_build_object('name', t.name));
end
$$;

create or replace function public.set_user_role(p_user uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = public as $$
declare t profiles;
begin
  if not public.has_permission('users.roles') or p_user = auth.uid() then perform fail('forbidden'); end if;
  select * into t from profiles where id = p_user for update;
  if t.id is null then perform fail('not_found'); end if;
  if p_role <> 'reporter' and not exists (select 1 from verifications where user_id = p_user and status = 'approved') then
    perform fail('verify_first');
  end if;
  update profiles set role = p_role where id = p_user;
  perform log_activity('user.role', 'user', p_user::text, jsonb_build_object('name', t.name, 'role', p_role));
end
$$;

-- Record a subscription payment received by UPI/cash (Razorpay is added at the end of the project).
-- GST is added on top of the price only when a GSTIN is configured in settings.
create or replace function public.record_payment(p_user uuid, p_method public.payment_method, p_reference text)
returns void language plpgsql security definer set search_path = public as $$
declare
  t profiles;
  s subscriptions;
  b jsonb := coalesce((select value from settings where key = 'billing'), '{}');
  v_price numeric := coalesce((b ->> 'price')::numeric, 99);
  v_days int := coalesce((b ->> 'periodDays')::int, 30);
  v_rate numeric := case when coalesce(b ->> 'gstin', '') <> '' then coalesce((b ->> 'gstRate')::numeric, 18) else 0 end;
  v_gst numeric;
  v_start timestamptz;
  v_end timestamptz;
  v_ref text := nullif(trim(coalesce(p_reference, '')), '');
begin
  if not public.has_permission('payments.manage') then perform fail('forbidden'); end if;
  if p_method = 'razorpay' then perform fail('invalid_input'); end if;
  if p_method = 'manual_upi' and (v_ref is null or v_ref !~ '^[0-9]{12}$') then perform fail('invalid_utr'); end if;
  select * into t from profiles where id = p_user for update;
  if t.id is null or t.role <> 'reporter' then perform fail('invalid_input'); end if;
  if not exists (select 1 from verifications where user_id = p_user and status = 'approved') then perform fail('verify_first'); end if;
  if v_ref is not null and exists (select 1 from payments where reference = v_ref) then perform fail('duplicate_reference'); end if;

  select * into s from subscriptions where user_id = p_user for update;
  v_start := greatest(now(), coalesce(s.valid_till, now()));
  v_end := v_start + make_interval(days => v_days);
  v_gst := round(v_price * v_rate / 100, 2);

  insert into payments (user_id, base_amount, gst_rate, gst_amount, total, method, reference, period_start, period_end, recorded_by)
  values (p_user, v_price, v_rate, v_gst, v_price + v_gst, p_method, v_ref, v_start, v_end, auth.uid());
  update subscriptions set status = 'active', valid_till = v_end where user_id = p_user;
  -- The digital card is issued with the first successful payment.
  if t.card_no is null then
    update profiles set card_no = 'AST-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('card_no_seq')::text, 4, '0')
    where id = p_user;
  end if;
  perform log_activity('payment.record', 'payment', p_user::text,
    jsonb_build_object('name', t.name, 'total', v_price + v_gst));
end
$$;

create or replace function public.update_category(p_slug text, p_name_hi text, p_name_en text, p_visible boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('categories.manage') then perform fail('forbidden'); end if;
  update categories set name_hi = coalesce(nullif(trim(p_name_hi), ''), name_hi),
    name_en = coalesce(nullif(trim(p_name_en), ''), name_en), visible = coalesce(p_visible, visible)
  where slug = p_slug;
  if not found then perform fail('not_found'); end if;
  perform log_activity('category.update', 'category', p_slug,
    jsonb_build_object('name', (select name_hi from categories where slug = p_slug)));
end
$$;

create or replace function public.move_category(p_slug text, p_direction int)
returns void language plpgsql security definer set search_path = public as $$
declare cur categories; other categories;
begin
  if not public.has_permission('categories.manage') then perform fail('forbidden'); end if;
  select * into cur from categories where slug = p_slug;
  if cur.slug is null then perform fail('not_found'); end if;
  if p_direction < 0 then
    select * into other from categories where (position, slug) < (cur.position, cur.slug) order by position desc, slug desc limit 1;
  else
    select * into other from categories where (position, slug) > (cur.position, cur.slug) order by position, slug limit 1;
  end if;
  if other.slug is null then return; end if;
  update categories set position = other.position where slug = cur.slug;
  update categories set position = cur.position where slug = other.slug;
  if cur.position = other.position then
    update categories set position = position + sign(p_direction) where slug = cur.slug;
  end if;
  perform log_activity('category.reorder', 'category', p_slug, '{}');
end
$$;

create or replace function public.update_billing(p_price numeric, p_gst_rate numeric, p_gstin text, p_upi_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('settings.manage') then perform fail('forbidden'); end if;
  if p_price is null or p_price <= 0 or p_price > 100000 or p_gst_rate < 0 or p_gst_rate > 28 then perform fail('invalid_input'); end if;
  if coalesce(p_gstin, '') <> '' and upper(p_gstin) !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$' then perform fail('invalid_gstin'); end if;
  if coalesce(p_upi_id, '') <> '' and p_upi_id !~ '^[A-Za-z0-9._-]{2,255}@[A-Za-z]{2,64}$' then perform fail('invalid_upi'); end if;
  insert into settings (key, value) values ('billing', jsonb_build_object(
    'price', p_price, 'periodDays', 30, 'gstRate', p_gst_rate,
    'gstin', nullif(upper(trim(coalesce(p_gstin, ''))), ''), 'upiId', nullif(trim(coalesce(p_upi_id, '')), '')))
  on conflict (key) do update set value = excluded.value;
  perform log_activity('settings.billing', 'system', 'billing', '{}');
end
$$;

-- Media library writes go through policies; log them with a trigger.
create or replace function public.log_library_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform log_activity('media.add', 'media', new.id::text, jsonb_build_object('title', new.title));
    return new;
  end if;
  perform log_activity('media.remove', 'media', old.id::text, jsonb_build_object('title', old.title));
  return old;
end
$$;
create trigger media_library_log after insert or delete on public.media_library
  for each row execute function public.log_library_change();

-- One-time setup: make an existing account the first Super Admin.
-- Run in the Supabase SQL editor (as the database owner), never from the app.
create or replace function public.bootstrap_super_admin(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from profiles where lower(email) = lower(p_email);
  if v_id is null then raise exception 'No account with email %. Sign in once first.', p_email; end if;
  update profiles set role = 'super_admin', status = 'active',
    name = case when name = '' then split_part(p_email, '@', 1) else name end where id = v_id;
  update verifications set status = 'approved', reviewed_at = now() where user_id = v_id;
end
$$;

-- ---------------------------------------------------------------------------
-- Grants: clients may call workflow functions; helper/setup functions stay private.
-- ---------------------------------------------------------------------------
-- Supabase grants EXECUTE on new functions to anon and authenticated by default: take it all back,
-- then allow only the workflow functions. (Internal helpers like log_activity must not be callable.)
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.has_permission(text), public.card_valid(uuid), public.can_manage(uuid),
  public.complete_registration(text, text, text, text, text, public.id_doc_type, text, text, text),
  public.save_article(uuid, jsonb), public.submit_article(uuid), public.review_article(uuid, text, text),
  public.delete_article(uuid), public.review_verification(uuid, boolean, text),
  public.set_user_status(uuid, public.user_status), public.set_user_role(uuid, public.app_role),
  public.record_payment(uuid, public.payment_method, text),
  public.update_category(text, text, text, boolean), public.move_category(text, int),
  public.update_billing(numeric, numeric, text, text)
to authenticated;
-- Policies call these helpers on behalf of anonymous readers too.
grant execute on function public.has_permission(text), public.role_permissions(public.app_role) to anon;

-- ---------------------------------------------------------------------------
-- Required data
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name_hi, name_en, position) values
  ('madhya-pradesh', 'मध्य प्रदेश', 'Madhya Pradesh', 1),
  ('india', 'देश', 'India', 2),
  ('local', 'स्थानीय', 'Local', 3),
  ('politics', 'राजनीति', 'Politics', 4),
  ('business', 'व्यापार', 'Business', 5),
  ('sports', 'खेल', 'Sports', 6),
  ('entertainment', 'मनोरंजन', 'Entertainment', 7),
  ('technology', 'टेक्नोलॉजी', 'Technology', 8),
  ('education', 'शिक्षा', 'Education', 9),
  ('health', 'स्वास्थ्य', 'Health', 10),
  ('international', 'दुनिया', 'International', 11);

insert into public.settings (key, value) values
  ('billing', '{"price": 99, "periodDays": 30, "gstRate": 18, "gstin": null, "upiId": null}');
