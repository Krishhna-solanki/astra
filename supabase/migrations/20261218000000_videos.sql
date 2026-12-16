-- Step 8: Videos and Astra Shorts.
--
-- One table for both: a "video" is a landscape clip with its own page
-- (/videos/<slug>), a "short" is a vertical clip of up to 3 minutes shown in
-- the Shorts feed (/shorts). The file itself lives on Cloudinary or YouTube;
-- only its link is stored here (never video data in Postgres).
--
-- Managed by staff with media.manage (editor, admin, super admin) through
-- the functions below. Readers see published items through news_videos /
-- news_video.

create type public.video_format as enum ('video', 'short');
create type public.video_status as enum ('draft', 'published', 'archived');

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  format public.video_format not null,
  status public.video_status not null default 'draft',
  category text not null references public.categories (slug) on update cascade,
  source public.media_source not null,
  url text not null check (url ~ '^https://' and length(url) <= 1000),
  poster text check (poster ~ '^https://' and length(poster) <= 1000),
  duration_sec int check (duration_sec between 1 and 36000),
  title_hi text not null check (length(title_hi) between 1 and 150),
  title_en text not null default '' check (length(title_en) <= 150),
  description_hi text not null default '' check (length(description_hi) <= 2000),
  description_en text not null default '' check (length(description_en) <= 2000),
  author_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index videos_public_idx on public.videos (format, status, published_at desc);
create index videos_category_idx on public.videos (category, format, published_at desc);

alter table public.videos enable row level security;
create policy "video managers read" on public.videos for select using (public.has_permission('media.manage'));

-- Create or update. p: {slug, format, category, source, url, poster, durationSec, hi:{title,description}, en:{title,description}}
create or replace function public.save_video(p_id uuid, p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v videos;
  v_id uuid;
  v_slug text := lower(trim(p ->> 'slug'));
  v_title text := trim(coalesce(p -> 'hi' ->> 'title', ''));
  v_format text := p ->> 'format';
  v_source text := p ->> 'source';
  v_url text := trim(coalesce(p ->> 'url', ''));
  v_poster text := nullif(trim(coalesce(p ->> 'poster', '')), '');
  v_duration int;
begin
  if not public.has_permission('media.manage') then perform fail('forbidden'); end if;
  if v_title = '' then perform fail('title_required'); end if;
  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 100 then perform fail('invalid_slug'); end if;
  if exists (select 1 from videos where slug = v_slug and id is distinct from p_id) then perform fail('slug_taken'); end if;
  if v_format not in ('video', 'short') or v_source not in ('upload', 'youtube') then perform fail('invalid_input'); end if;
  if not exists (select 1 from categories where slug = p ->> 'category') then perform fail('invalid_input'); end if;
  if v_url !~ '^https://' or length(v_url) > 1000 then perform fail('invalid_url'); end if;
  if v_source = 'youtube' and v_url !~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)/' then perform fail('invalid_url'); end if;
  if v_poster is not null and (v_poster !~ '^https://' or length(v_poster) > 1000) then perform fail('invalid_url'); end if;
  begin
    v_duration := nullif(p ->> 'durationSec', '')::int;
  exception when others then
    perform fail('invalid_input');
  end;
  if v_duration is not null and (v_duration < 1 or v_duration > 36000) then perform fail('invalid_input'); end if;
  if v_format = 'short' and v_duration > 180 then perform fail('short_too_long'); end if;

  if p_id is null then
    insert into videos (slug, format, category, source, url, poster, duration_sec, title_hi, title_en, description_hi, description_en, author_id)
    values (v_slug, v_format::video_format, p ->> 'category', v_source::media_source, v_url, v_poster, v_duration, v_title,
            left(trim(coalesce(p -> 'en' ->> 'title', '')), 150), left(trim(coalesce(p -> 'hi' ->> 'description', '')), 2000),
            left(trim(coalesce(p -> 'en' ->> 'description', '')), 2000), auth.uid())
    returning id into v_id;
  else
    select * into v from videos where id = p_id for update;
    if v.id is null then perform fail('not_found'); end if;
    v_id := v.id;
    update videos set
      -- the address of a published item stays the same (links already shared)
      slug = case when v.published_at is not null then v.slug else v_slug end,
      format = v_format::video_format, category = p ->> 'category', source = v_source::media_source, url = v_url,
      poster = v_poster, duration_sec = v_duration, title_hi = v_title,
      title_en = left(trim(coalesce(p -> 'en' ->> 'title', '')), 150),
      description_hi = left(trim(coalesce(p -> 'hi' ->> 'description', '')), 2000),
      description_en = left(trim(coalesce(p -> 'en' ->> 'description', '')), 2000),
      updated_at = now()
    where id = v_id;
  end if;
  perform log_activity(case when p_id is null then 'video.create' else 'video.save' end, 'video', v_id::text, jsonb_build_object('title', v_title));
  return v_id;
end
$$;

-- publish / archive / back to draft
create or replace function public.set_video_status(p_id uuid, p_status public.video_status)
returns void language plpgsql security definer set search_path = public as $$
declare v videos;
begin
  if not public.has_permission('media.manage') then perform fail('forbidden'); end if;
  select * into v from videos where id = p_id for update;
  if v.id is null then perform fail('not_found'); end if;
  if v.status = p_status then return; end if;
  update videos set status = p_status, updated_at = now(),
    published_at = case when p_status = 'published' then coalesce(v.published_at, now()) else v.published_at end
  where id = p_id;
  perform log_activity('video.' || case p_status when 'published' then 'publish' when 'archived' then 'archive' else 'unpublish' end,
    'video', p_id::text, jsonb_build_object('title', v.title_hi));
end
$$;

-- Drafts can be deleted by any video manager; once published, only by those who may delete stories.
create or replace function public.delete_video(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v videos;
begin
  if not public.has_permission('media.manage') then perform fail('forbidden'); end if;
  select * into v from videos where id = p_id for update;
  if v.id is null then perform fail('not_found'); end if;
  if v.published_at is not null and not public.has_permission('articles.delete') then perform fail('forbidden'); end if;
  delete from videos where id = p_id;
  perform log_activity('video.delete', 'video', p_id::text, jsonb_build_object('title', v.title_hi));
end
$$;

-- ---------------------------------------------------------------------------
-- Public reads (published only)
-- ---------------------------------------------------------------------------
create or replace function public.news_video_json(v public.videos)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', v.slug,
    'format', v.format,
    'category', v.category,
    'source', v.source,
    'url', v.url,
    'poster', v.poster,
    'durationSec', v.duration_sec,
    'publishedAt', v.published_at,
    'hi', jsonb_build_object('title', v.title_hi, 'description', v.description_hi),
    'en', case when v.title_en <> '' then jsonb_build_object('title', v.title_en, 'description', v.description_en) end,
    'author', (select p.name from profiles p where p.id = v.author_id)
  )
$$;

create or replace function public.news_videos(p_format text default 'video', p_category text default null, p_limit int default 12, p_offset int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with list as (
    select v from videos v
    where v.status = 'published' and v.format::text = p_format and (p_category is null or v.category = p_category)
  )
  select jsonb_build_object(
    'total', (select count(*) from list),
    'items', coalesce((
      select jsonb_agg(news_video_json(x.v) order by (x.v).published_at desc, (x.v).id)
      from (select v from list order by (v).published_at desc, (v).id
            limit least(greatest(coalesce(p_limit, 12), 1), 100) offset greatest(coalesce(p_offset, 0), 0)) x
    ), '[]'::jsonb)
  )
$$;

create or replace function public.news_video(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select news_video_json(v) from videos v where v.slug = lower(p_slug) and v.status = 'published'
$$;

revoke all on function public.save_video(uuid, jsonb), public.set_video_status(uuid, public.video_status), public.delete_video(uuid),
  public.news_video_json(public.videos), public.news_videos(text, text, int, int), public.news_video(text) from public, anon, authenticated;
grant execute on function public.save_video(uuid, jsonb), public.set_video_status(uuid, public.video_status), public.delete_video(uuid) to authenticated;
grant execute on function public.news_videos(text, text, int, int), public.news_video(text) to anon, authenticated;
