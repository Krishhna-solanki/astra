# ASTRA NEWS NETWORK (अस्त्र)

Bilingual (Hindi-first) digital news platform. Built step by step — see the roadmap in the project brief.

**Status:** Step 1 — Design system ✅ · Step 2 — Homepage ✅ · Step 3 — News pages ✅ · Step 4 — Admin & reporter panel ✅ · Step 5 — Database + login (Supabase) ✅ · Step 6 — Media uploads (Cloudinary) ✅

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production build
```

Preview pages: `/` (temporary home), `/design-system` (all components), `/en/...` (English UI).

Newsroom panel: `/admin/login`, `/admin/register` (reporter sign-up). Hindi / English switcher in the top bar (saved per browser).

- **No `.env.local`** → demo mode: pick a demo account, data stays in this browser; "डेमो डेटा रीसेट" restores it.
- **With Supabase keys** → real database and email-code login (setup below).

Tests: `npm run test:db` checks the database migration (roles, RLS, workflow rules) in an in-memory Postgres;
`npm run test:media` checks the Cloudinary upload signature and image/video URL helpers.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Lucide · TipTap 3 (editor).
Supabase (Postgres + Auth, free tier) · Cloudinary (photo/video files, free tier). Coming later: Razorpay (last step), hosting on Cloudflare (Step 10).

## Supabase setup (Step 5)

1. Create a free project at supabase.com (region: Mumbai `ap-south-1`).
2. SQL Editor → paste and run `supabase/migrations/20261215000000_init.sql` (tables, Row Level Security, workflow functions, 11 categories).
3. Copy `.env.local.example` to `.env.local` and fill in the project URL and **publishable (anon) key**.
   Never put the `service_role` / secret key in the app.
4. Authentication → Email: keep email sign-in on. Edit the **Magic Link** and **Confirm signup** templates so they include the code: `{{ .Token }}`.
5. Authentication → SMTP: add your own SMTP (e.g. Gmail app password or Brevo free). Supabase's built-in mailer only sends
   to project team members and a few emails per hour — reporters would not receive codes without custom SMTP.
6. Authentication → URL configuration: site URL `http://localhost:3000` now, the real domain later; add `<site>/admin` to redirect URLs.
7. Start the app and create your account at `/admin/register` (email code). Then make yourself super admin
   in the SQL Editor: `select bootstrap_super_admin('you@example.com');` (works only from the SQL Editor). Other staff:
   they register, then you change their role on their user page.
8. Optional Google login: enable Google under Authentication → Providers, then set `NEXT_PUBLIC_AUTH_GOOGLE=true`.

Free-tier limits: 500 MB database, 50,000 monthly users, project **pauses after 7 days without activity** (open the dashboard to resume).
Videos and ID files are never stored in Postgres (Cloudinary / private Supabase Storage).

All writes go through database functions that check roles; tables are protected by RLS, so the browser key cannot bypass the rules.

## Cloudinary setup (Step 6 — photo and video uploads)

1. Create a free account at cloudinary.com.
2. Settings → API Keys: copy the cloud name, API key and API secret into `.env.local` (see `.env.local.example`).
   They are read on the server only; restart `npm run dev` after adding them.
3. That's it — the "Upload" buttons in the story editor and the media library switch on for active accounts.

How it works: the browser asks `/api/media/sign` for a one-time signature (only signed-in, active accounts get one),
then sends the file **straight to Cloudinary**. The database stores only the https link — never the file.
Thumbnails and posters are made by Cloudinary from that link (`f_auto,q_auto`, resized), so pages load small files.

Limits enforced before upload: photos JPG/PNG/WEBP/GIF up to 10 MB, videos MP4/WEBM/MOV up to 100 MB.
Free plan: about 25 credits a month (1 credit ≈ 1 GB storage **or** 1 GB delivered **or** 1,000 resizes) — video uses this up fast,
so put long videos on YouTube and add the link. Files removed from the library stay in Cloudinary (stories may still use them);
clean them up from the Cloudinary console if space runs low.

Without keys the upload buttons stay disabled with a message, and media can still be added by link.
For a local test without Supabase, `MEDIA_DEMO_UPLOADS=true` allows uploads in demo mode — never set it on the live site.

## Reporter ID files, card PDF and QR check (Step 6A)

1. SQL Editor → run `supabase/migrations/20261216000000_id_files_card_verify.sql` **after** the first migration.
   It adds the card's secret check code, the public `verify_card` function and the **private** storage bucket `id-docs`
   with its access rules (no manual bucket setup needed).
2. Once the domain is live, set `NEXT_PUBLIC_SITE_URL=https://your-domain` (in `.env.local` and on the host) and rebuild.
   The QR on each card points to `<site>/verify/<code>`; until then it uses the current address (localhost will not open on a phone).

- **ID document and selfie**: uploaded by the reporter into `id-docs/<user id>/…`. Only the reporter and staff with the
  "verify users" permission can open them, through links that expire in 5 minutes. After approving or rejecting, an admin
  can delete them from the user page ("Remove ID files"); the decision and last 4 digits stay on record.
- **Card PDF / PNG**: drawn in the browser on the "My reporter card" page (85.6 × 54 mm, with the QR). Available once the
  card is issued by the first payment.
- **Check page** `/verify/<code>` (also `/en/verify/<code>`): anyone can see name, district, card number and whether the card
  is valid, expired or suspended. The 20-character code is random, so card pages cannot be guessed; pages are `noindex`.
  Nothing else (phone, email, ID) is shown.

Free plan: 1 GB file storage in Supabase — about 2,000 reporters at 2 small files each; deleting files after review keeps it low.

## Website reads the database (Step 7)

1. SQL Editor → run `supabase/migrations/20261217000000_public_news.sql` (after the first two migrations).
2. That's it: with the Supabase keys in `.env.local` (and on the host), the website shows **published** stories from the
   database. Without them it shows the demo stories.

- Visitors read through database functions `news_cards`, `news_article`, `news_categories`: published stories only,
  bylines as names only (no email, phone or user id). Drafts, pending and archived stories never reach the site.
- English pages show a story in English only when its English text was written; otherwise the Hindi version.
- The menu, footer and homepage blocks follow **Categories** in the admin panel (names, order, hidden).
- Story text is the editor's HTML, turned into safe page elements by a strict whitelist parser (`src/lib/data/html.ts`,
  `npm run test:html`): bold, italic, underline, strike, links, headings, lists and quotes. Anything else (scripts, iframes…)
  is dropped.
- Caching: database reads are cached by Next.js. Publishing, archiving, editing a live story or changing categories calls
  `/api/revalidate` from the panel, so the site updates within seconds (a page pre-rendered at build may be served once more
  while it rebuilds). If that call is missed, pages still refresh every 5 minutes.
- Photos: Cloudinary uploads are resized by Cloudinary; photos linked from other sites are shown as they are.
- Photo galleries on the homepage are still demo-only (no gallery table yet).

## Videos and Astra Shorts (Step 8)

1. SQL Editor → run `supabase/migrations/20261218000000_videos.sql` (after the Step 7 migration).
2. Admin panel → **Videos & Shorts** (super admin, admin, editor): add a video or Short by uploading a file
   (Cloudinary) or pasting a YouTube link, then publish.

- Only the link is stored in the database (`videos` table); files stay on Cloudinary or YouTube.
- **Video**: landscape, own page at `/videos/<slug>`, listed at `/videos` and on the homepage.
- **Short**: vertical, up to 3:00 (checked in the panel and in the database), shown in the `/shorts` feed: one Short per
  screen, scroll or swipe for the next, plays muted by itself, tap for sound or pause. The link (`/shorts?v=<slug>`)
  follows the Short on screen, so sharing it opens the same Short. YouTube loads only when the reader presses play.
- Address (slug) is fixed once published. A published item can be deleted only by admins with delete rights; editors
  can unpublish or remove it from the site.
- Posters: your own image, else Cloudinary's frame from the video, else the YouTube thumbnail.
- Publishing, unpublishing, editing or deleting refreshes the site within seconds (same `/api/revalidate` as stories).
- Without Supabase keys the site shows demo videos and Shorts.

## E-paper, About, Contact and search (Step 9)

1. SQL Editor → run `supabase/migrations/20261219000000_epaper_seo.sql` (after the Step 8 migration).
2. Cloudinary → Settings → Security → turn on **Allow delivery of PDF and ZIP files**. Free accounts block PDFs
   until this is on; without it the e-paper pages and the download button show nothing.
3. Admin panel → **E-paper** (super admin, admin, editor): pick the date, upload the day's PDF, publish.

- One edition per date. Dates up to tomorrow are allowed; the date is fixed once published.
- The PDF stays on Cloudinary (free plan: up to **10 MB** per PDF). Only its link and page count are stored.
- `/epaper` shows the latest edition and past editions; `/epaper/<date>` shows every page as an image
  (Cloudinary turns each PDF page into a picture), with download and open-PDF buttons.
- Demo PDF (no database): `public/demo/epaper-sample.pdf`, rebuilt with `node scripts/make-demo-epaper.mjs`.
- **About** (`/about`) and **Contact** (`/contact`) use placeholder text. Put the real email, phone, WhatsApp and
  address in `contact` in `src/lib/site.ts`; Contact shows only the details that are filled in.

**Search engines (SEO)**

- Every page has a title, description, canonical link, Hindi/English alternates (`hreflang`) and share previews
  (Open Graph). Stories add `NewsArticle` data, videos add `VideoObject` data, the homepage adds the publisher.
- `/sitemap.xml`, `/news-sitemap.xml` (Google News: stories from the last 2 days) and `/robots.txt` are generated
  from the database.
- Unknown addresses return a real 404. The site remembers a missing page for 15 seconds, so a story opened just
  before publishing can show 404 for up to 15 seconds. On a freshly started server, the first missing page per
  language can answer 200 once; that page is still the not-found page and is marked `noindex`.
- Two settings on the host (not needed locally):

  | Variable | Value | When |
  |---|---|---|
  | `NEXT_PUBLIC_SITE_URL` | `https://your-domain` | as soon as the domain is bought |
  | `SEARCH_INDEXING` | `on` | only on the real live domain |

  Until `SEARCH_INDEXING=on` is set, every page is `noindex` and `robots.txt` blocks all crawlers, so test or preview
  copies never show up in Google. After going live: add the site to Google Search Console, submit both sitemaps,
  then apply to Google News (Publisher Center).

## Structure

```
src/
  proxy.ts                  language routing: /page = Hindi, /en/page = English
  app/
    globals.css             design tokens (colours, fonts, brand utilities)
    icon.png, apple-icon.png
    [lang]/
      layout.tsx            root layout: fonts, header, footer
      page.tsx              homepage (Step 2)
      latest/               all news, newest first, ?page=N
      [category]/           category pages (/politics, /en/sports …)
      news/[slug]/          article page: text + any number of photos/videos
      videos/, videos/[slug]/  video listing (?page=N) and video page
      shorts/               Astra Shorts vertical feed (?v=<slug>)
      epaper/, epaper/[date]/  e-paper editions (latest + archive) and one edition's pages
      about/, contact/      About Us and Contact pages (details in lib/site.ts)
      verify/[code]/        public reporter-card check (QR target, noindex)
      design-system/        Step 1 component showcase (noindex)
      not-found.tsx         branded 404
      [...rest]/            sends unbuilt URLs to the 404
    sitemap.ts, robots.ts, news-sitemap.xml/  search engine files
    admin/                  newsroom panel — own root layout, Hindi, noindex, no language prefix
      login/, register/     demo login · reporter registration (ID: masked Aadhaar optional)
      (panel)/              dashboard, articles (+editor), approvals, media, e-paper, categories,
                            users (+verification), payments, activity log, reporter card
  components/
    brand/Logo.tsx          transparent logo — header, footer, menus
    brand/CinematicLogo.tsx cinematic logo artwork — video/shorts, newsletter, house ads, poster fallback
    home/                   BreakingTicker, NewsletterSignup
    media/                  VideoCard, ShortCard, GalleryCard
    video/ShortsFeed.tsx    Shorts player feed (autoplay in view, sound, share)
    epaper/EditionCover.tsx edition cover (page 1, or a masthead placeholder)
    seo/JsonLd.tsx          structured data for search engines
    ads/AdSlot.tsx          fixed-size ad placements (house ad until ads are booked)
    layout/                 Header, MainNav, MobileMenu, LanguageSwitch, Footer, TodayDate
    ui/                     Button, Badge, Container, SectionHeading
    news/                   NewsCard, Breadcrumbs, Pagination, ListingHeader, ArticleListing, NewsSidebar
    verify/VerifyResult.tsx card check result (valid / expired / suspended / not found)
    article/                ArticleBody, ArticleMedia, PhotoGallery (+viewer), VideoPlayer, ShareButtons
    admin/                  AdminShell, ui kit, editor/ (TipTap, media manager, preview), screens/
  lib/
    i18n/                   locales, URL helpers, interface dictionaries (hi, en)
    navigation.ts           site sections
    site.ts                 site settings: social links, contact details
    format.ts               IST date formatting
    data/home.ts            homepage data (stories from data/news.ts)
    data/news.ts            articles, lists, related, trending, categories (database or demo)
    data/videos.ts          videos and Shorts (database or demo)
    data/epaper.ts          e-paper editions (database or demo)
    data/sitemap.ts         sitemap entries (database or demo)
    seo.ts                  page metadata: canonical, hreflang, Open Graph, indexing switch
    page-check.ts           does a story/video/edition exist? (proxy uses it for real 404s)
    routes.ts               known sections/categories (proxy returns real 404 for others)
    video.ts                YouTube link helpers
    admin/                  permissions, i18n (hi/en panel text), backend interface, demo + Supabase backends, demo seed
    supabase/client.ts      browser Supabase client (reads .env.local)
    media/                  Cloudinary helpers (signature, optimised URLs, posters) and the browser upload
    data/source.ts          news source interface: db-source.ts (Supabase, cached) or mock-source.ts (demo)
    data/html.ts            editor HTML → safe article blocks
    card/render.ts          reporter card as PNG/PDF with QR (drawn in the browser)
    mock/                   demo content for the public site (replaced by the database in Step 7)
  types/                    article model (media items + body blocks), card shapes
supabase/                   migrations/ (database schema), tests/db.test.mjs
scripts/                    make-demo-epaper.mjs (demo PDF)
public/demo/                demo e-paper PDF
public/brand/               astra-logo.png (trimmed), astra-logo-original.png, astra-logo-cinematic.jpg
```

## Design rules

- **Colours** come from the logo: navy `#142B58`, red `#D72909`, orange `#F06411`, gold `#EAA240`, silver `#D9DBD8`, electric blue for focus/links.
- White editorial pages; cinematic navy only for header, hero, video and footer.
- Orange/gold are never used for body text on white (low contrast) — accents only.
- Hindi: **Mukta**, line-height 1.7. English: **Inter** body + **Source Serif 4** headlines.
  Fonts follow the nearest `lang` attribute, so set `lang` on content blocks.
- Logo: use `<Logo />` only; prefer dark backgrounds.

## Newsroom roles

| Role | Can do |
|---|---|
| Super Admin | everything: users, roles, verification, payments, card fee / GST / UPI settings, all news, activity log |
| Admin | all news, approvals, media, categories, verify/suspend reporters, activity log |
| Editor | all news, approve / publish / send back, media |
| Reporter | write own stories and **submit for review** (never publish directly); own card |

Reporter rules:
- The account becomes active after the ID is approved; then the reporter can write drafts.
- The digital card is **issued only after the first payment** (₹99/month + GST). Without a valid card a reporter cannot send stories.
- GST is added only after a GSTIN is entered in Settings (charging GST without one is not allowed); until then the fee is ₹99.
- Payments are recorded manually (UPI UTR / cash) until Razorpay is added at the end.
