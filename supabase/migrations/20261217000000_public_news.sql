-- Step 7: the public website reads published news through these functions.
--
-- Visitors are anonymous, and RLS keeps profiles private, so bylines cannot be
-- read from the tables directly. These SECURITY DEFINER functions return only
-- what a reader may see: published stories, their media, the author's name and
-- the category list. Nothing about drafts, emails, phones or IDs leaves here.

-- Plain text length of stored editor HTML (tags removed).
create or replace function public.html_text_length(p_html text)
returns int language sql immutable set search_path = public as $$
  select length(btrim(regexp_replace(coalesce(p_html, ''), '<[^>]*>', '', 'g')))
$$;

-- Card summary of one published story (used by lists).
create or replace function public.news_card(a public.articles)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', a.slug,
    'category', a.category,
    'publishedAt', a.published_at,
    'updatedAt', a.updated_at,
    'breaking', a.is_breaking,
    'exclusive', a.is_exclusive,
    'author', (select p.name from profiles p where p.id = a.author_id),
    'hi', (select jsonb_build_object('title', t.title, 'excerpt', t.excerpt, 'chars', html_text_length(t.body_html))
           from article_translations t where t.article_id = a.id and t.lang = 'hi'),
    -- English counts only when the story's text was written in English too.
    'en', (select jsonb_build_object('title', t.title, 'excerpt', t.excerpt, 'chars', html_text_length(t.body_html))
           from article_translations t where t.article_id = a.id and t.lang = 'en' and html_text_length(t.body_html) > 0),
    'cover', (select jsonb_build_object('type', m.type, 'source', m.source, 'url', m.url, 'thumbnail', m.thumbnail, 'alt', m.alt)
              from article_media m where m.id = a.cover_media_id and m.article_id = a.id),
    'images', (select count(*) from article_media m where m.article_id = a.id and m.type = 'image'),
    'videos', (select count(*) from article_media m where m.article_id = a.id and m.type = 'video')
  )
$$;

-- Newest published stories, optionally one category; with the total for paging.
create or replace function public.news_cards(p_category text default null, p_limit int default 12, p_offset int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with list as (
    select a from articles a
    where a.status = 'published' and (p_category is null or a.category = p_category)
  )
  select jsonb_build_object(
    'total', (select count(*) from list),
    'items', coalesce((
      select jsonb_agg(news_card(x.a) order by (x.a).published_at desc, (x.a).id)
      from (select a from list order by (a).published_at desc, (a).id
            limit least(greatest(coalesce(p_limit, 12), 1), 100) offset greatest(coalesce(p_offset, 0), 0)) x
    ), '[]'::jsonb)
  )
$$;

-- One published story with its text and media; null when not published.
create or replace function public.news_article(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', a.slug,
    'category', a.category,
    'publishedAt', a.published_at,
    'updatedAt', a.updated_at,
    'breaking', a.is_breaking,
    'exclusive', a.is_exclusive,
    'tags', to_jsonb(a.tags),
    'author', jsonb_build_object('key', left(md5(a.author_id::text), 12), 'name', p.name, 'district', p.district),
    'hi', (select jsonb_build_object('title', t.title, 'subtitle', t.subtitle, 'excerpt', t.excerpt, 'bodyHtml', t.body_html)
           from article_translations t where t.article_id = a.id and t.lang = 'hi'),
    'en', (select jsonb_build_object('title', t.title, 'subtitle', t.subtitle, 'excerpt', t.excerpt, 'bodyHtml', t.body_html)
           from article_translations t where t.article_id = a.id and t.lang = 'en' and html_text_length(t.body_html) > 0),
    'coverMediaId', a.cover_media_id,
    'media', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'type', m.type, 'source', m.source, 'url', m.url, 'thumbnail', m.thumbnail,
                                          'caption', m.caption, 'alt', m.alt, 'credit', m.credit) order by m.position)
      from article_media m where m.article_id = a.id
    ), '[]'::jsonb)
  )
  from articles a
  join profiles p on p.id = a.author_id
  where a.slug = lower(p_slug) and a.status = 'published'
$$;

-- Categories for the site menu, in the order set in the admin panel.
create or replace function public.news_categories()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'hi', name_hi, 'en', name_en, 'visible', visible) order by position, slug), '[]'::jsonb)
  from categories
$$;

-- Supabase grants EXECUTE to everyone by default: close all, then open the readers.
revoke all on function public.html_text_length(text), public.news_card(public.articles),
  public.news_cards(text, int, int), public.news_article(text), public.news_categories() from public, anon, authenticated;
grant execute on function public.news_cards(text, int, int), public.news_article(text), public.news_categories() to anon, authenticated;
