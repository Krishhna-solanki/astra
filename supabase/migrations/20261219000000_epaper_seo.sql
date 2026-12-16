-- Step 9: E-paper editions and search-engine support.
--
-- E-paper: one edition per date, a PDF uploaded to Cloudinary (only its link
-- is stored). Cloudinary also serves every page as a picture, which the
-- website shows as a page-by-page reader. Managed by staff with media.manage.
--
-- SEO: news_sitemap lists published pages for sitemap.xml and the Google News
-- sitemap; public_page_exists lets the website answer a missing story, video
-- or edition with a real 404 before the page starts streaming.

create type public.edition_status as enum ('draft', 'published', 'archived');

create table public.epapers (
  id uuid primary key default gen_random_uuid(),
  edition_date date not null unique,
  status public.edition_status not null default 'draft',
  pdf_url text not null check (pdf_url ~ '^https://res\.cloudinary\.com/[^/]+/image/upload/.+\.pdf$' and length(pdf_url) <= 1000),
  pages int not null check (pages between 1 and 200),
  title_hi text not null default '' check (length(title_hi) <= 150),
  title_en text not null default '' check (length(title_en) <= 150),
  author_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index epapers_public_idx on public.epapers (status, edition_date desc);

alter table public.epapers enable row level security;
create policy "epaper managers read" on public.epapers for select using (public.has_permission('media.manage'));

-- Create or update. p: {date: "YYYY-MM-DD", pdfUrl, pages, hi:{title}, en:{title}}
create or replace function public.save_epaper(p_id uuid, p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  e epapers;
  v_id uuid;
  v_date date;
  v_pages int;
  v_url text := trim(coalesce(p ->> 'pdfUrl', ''));
begin
  if not public.has_permission('media.manage') then perform fail('forbidden'); end if;
  begin
    v_date := (p ->> 'date')::date;
    v_pages := (p ->> 'pages')::int;
  exception when others then
    perform fail('invalid_input');
  end;
  if v_date is null or v_date < date '2000-01-01' or v_date > (now() at time zone 'Asia/Kolkata')::date + 1 then perform fail('invalid_date'); end if;
  if v_pages is null or v_pages < 1 or v_pages > 200 then perform fail('invalid_input'); end if;
  if v_url !~ '^https://res\.cloudinary\.com/[^/]+/image/upload/.+\.pdf$' or length(v_url) > 1000 then perform fail('invalid_url'); end if;
  if exists (select 1 from epapers where edition_date = v_date and id is distinct from p_id) then perform fail('edition_taken'); end if;

  if p_id is null then
    insert into epapers (edition_date, pdf_url, pages, title_hi, title_en, author_id)
    values (v_date, v_url, v_pages, left(trim(coalesce(p -> 'hi' ->> 'title', '')), 150), left(trim(coalesce(p -> 'en' ->> 'title', '')), 150), auth.uid())
    returning id into v_id;
  else
    select * into e from epapers where id = p_id for update;
    if e.id is null then perform fail('not_found'); end if;
    v_id := e.id;
    update epapers set
      -- the date (and so the address) of a published edition stays the same
      edition_date = case when e.published_at is not null then e.edition_date else v_date end,
      pdf_url = v_url, pages = v_pages,
      title_hi = left(trim(coalesce(p -> 'hi' ->> 'title', '')), 150),
      title_en = left(trim(coalesce(p -> 'en' ->> 'title', '')), 150),
      updated_at = now()
    where id = v_id;
  end if;
  perform log_activity(case when p_id is null then 'epaper.create' else 'epaper.save' end, 'epaper', v_id::text, jsonb_build_object('date', v_date));
  return v_id;
end
$$;

create or replace function public.set_epaper_status(p_id uuid, p_status public.edition_status)
returns void language plpgsql security definer set search_path = public as $$
declare e epapers;
begin
  if not public.has_permission('media.manage') then perform fail('forbidden'); end if;
  select * into e from epapers where id = p_id for update;
  if e.id is null then perform fail('not_found'); end if;
  if e.status = p_status then return; end if;
  update epapers set status = p_status, updated_at = now(),
    published_at = case when p_status = 'published' then coalesce(e.published_at, now()) else e.published_at end
  where id = p_id;
  perform log_activity('epaper.' || case p_status when 'published' then 'publish' when 'archived' then 'archive' else 'unpublish' end,
    'epaper', p_id::text, jsonb_build_object('date', e.edition_date));
end
$$;

-- Drafts can be deleted by any media manager; once published, only by those who may delete stories.
create or replace function public.delete_epaper(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare e epapers;
begin
  if not public.has_permission('media.manage') then perform fail('forbidden'); end if;
  select * into e from epapers where id = p_id for update;
  if e.id is null then perform fail('not_found'); end if;
  if e.published_at is not null and not public.has_permission('articles.delete') then perform fail('forbidden'); end if;
  delete from epapers where id = p_id;
  perform log_activity('epaper.delete', 'epaper', p_id::text, jsonb_build_object('date', e.edition_date));
end
$$;

-- ---------------------------------------------------------------------------
-- Public reads (published only)
-- ---------------------------------------------------------------------------

create or replace function public.news_epaper_json(e public.epapers)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'date', to_char(e.edition_date, 'YYYY-MM-DD'),
    'pdfUrl', e.pdf_url,
    'pages', e.pages,
    'titleHi', e.title_hi,
    'titleEn', e.title_en,
    'publishedAt', e.published_at,
    'updatedAt', e.updated_at
  )
$$;

create or replace function public.news_epapers(p_limit int default 12, p_offset int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with list as (select e from epapers e where e.status = 'published')
  select jsonb_build_object(
    'total', (select count(*) from list),
    'items', coalesce((
      select jsonb_agg(news_epaper_json(x.e) order by (x.e).edition_date desc)
      from (select e from list order by (e).edition_date desc
            limit least(greatest(coalesce(p_limit, 12), 1), 100) offset greatest(coalesce(p_offset, 0), 0)) x
    ), '[]'::jsonb)
  )
$$;

create or replace function public.news_epaper(p_date text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_date date;
begin
  if p_date !~ '^\d{4}-\d{2}-\d{2}$' then return null; end if;
  begin
    v_date := p_date::date;
  exception when others then
    return null;
  end;
  return (select news_epaper_json(e) from epapers e where e.edition_date = v_date and e.status = 'published');
end
$$;

-- Everything a sitemap needs, newest first: stories (with titles for Google News), videos, editions.
create or replace function public.news_sitemap(p_limit int default 5000)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'articles', coalesce((
      select jsonb_agg(j order by pub desc) from (
        select a.published_at as pub, jsonb_build_object(
          'slug', a.slug,
          'publishedAt', a.published_at,
          'updatedAt', greatest(a.updated_at, a.published_at),
          'titleHi', hi.title,
          'titleEn', case when html_text_length(en.body_html) > 0 then en.title end
        ) as j
        from articles a
        join article_translations hi on hi.article_id = a.id and hi.lang = 'hi'
        left join article_translations en on en.article_id = a.id and en.lang = 'en'
        where a.status = 'published'
        order by a.published_at desc
        limit least(greatest(coalesce(p_limit, 5000), 1), 20000)
      ) x
    ), '[]'::jsonb),
    'videos', coalesce((
      select jsonb_agg(j order by pub desc) from (
        select v.published_at as pub, jsonb_build_object(
          'slug', v.slug,
          'updatedAt', greatest(v.updated_at, v.published_at),
          'en', v.title_en <> ''
        ) as j
        from videos v where v.status = 'published' and v.format = 'video'
        order by v.published_at desc limit 5000
      ) x
    ), '[]'::jsonb),
    'epapers', coalesce((
      select jsonb_agg(j order by d desc) from (
        select e.edition_date as d, jsonb_build_object('date', to_char(e.edition_date, 'YYYY-MM-DD'), 'updatedAt', e.updated_at) as j
        from epapers e where e.status = 'published'
        order by e.edition_date desc limit 1000
      ) x
    ), '[]'::jsonb)
  )
$$;

-- Does a published page exist? kind: 'news' (story slug), 'video' (video slug), 'epaper' (YYYY-MM-DD).
-- Answers only yes/no, so the website can send a real 404 for anything else.
create or replace function public.public_page_exists(p_kind text, p_key text)
returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if p_key is null or length(p_key) > 100 then return false; end if;
  if p_kind = 'news' then
    return exists (select 1 from articles where slug = lower(p_key) and status = 'published');
  elsif p_kind = 'video' then
    return exists (select 1 from videos where slug = lower(p_key) and status = 'published' and format = 'video');
  elsif p_kind = 'epaper' then
    return public.news_epaper(p_key) is not null;
  end if;
  return false;
end
$$;

revoke all on function public.save_epaper(uuid, jsonb), public.set_epaper_status(uuid, public.edition_status), public.delete_epaper(uuid),
  public.news_epaper_json(public.epapers), public.news_epapers(int, int), public.news_epaper(text),
  public.news_sitemap(int), public.public_page_exists(text, text) from public, anon, authenticated;
grant execute on function public.save_epaper(uuid, jsonb), public.set_epaper_status(uuid, public.edition_status), public.delete_epaper(uuid) to authenticated;
grant execute on function public.news_epapers(int, int), public.news_epaper(text), public.news_sitemap(int), public.public_page_exists(text, text) to anon, authenticated;
