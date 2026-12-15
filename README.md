# ASTRA NEWS NETWORK (अस्त्र)

Bilingual (Hindi-first) digital news platform. Built step by step — see the roadmap in the project brief.

**Status:** Step 1 — Design system ✅ · Step 2 — Homepage ✅ · Step 3 — News pages ✅ · Step 4 — Admin & reporter panel ✅ · Step 5 — Database + login (Supabase) ✅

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

Tests: `npm run test:db` checks the database migration (roles, RLS, workflow rules) in an in-memory Postgres.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Lucide · TipTap 3 (editor).
Supabase (Postgres + Auth, free tier). Coming later: Cloudinary (Step 6), Razorpay (last step), Vercel (Step 10).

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
Videos and ID files are never stored in Postgres (Cloudinary / private storage in Steps 6 and 6A).

All writes go through database functions that check roles; tables are protected by RLS, so the browser key cannot bypass the rules.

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
      design-system/        Step 1 component showcase (noindex)
      not-found.tsx         branded 404
      [...rest]/            sends unbuilt URLs to the 404
    admin/                  newsroom panel — own root layout, Hindi, noindex, no language prefix
      login/, register/     demo login · reporter registration (ID: masked Aadhaar optional)
      (panel)/              dashboard, articles (+editor), approvals, media, categories,
                            users (+verification), payments, activity log, reporter card
  components/
    brand/Logo.tsx          transparent logo — header, footer, menus
    brand/CinematicLogo.tsx cinematic logo artwork — video/shorts, newsletter, house ads, poster fallback
    home/                   BreakingTicker, NewsletterSignup
    media/                  VideoCard, ShortCard, GalleryCard
    ads/AdSlot.tsx          fixed-size ad placements (house ad until ads are booked)
    layout/                 Header, MainNav, MobileMenu, LanguageSwitch, Footer, TodayDate
    ui/                     Button, Badge, Container, SectionHeading
    news/                   NewsCard, Breadcrumbs, Pagination, ListingHeader, ArticleListing, NewsSidebar
    article/                ArticleBody, ArticleMedia, PhotoGallery (+viewer), VideoPlayer, ShareButtons
    admin/                  AdminShell, ui kit, editor/ (TipTap, media manager, preview), screens/
  lib/
    i18n/                   locales, URL helpers, interface dictionaries (hi, en)
    navigation.ts           site sections
    site.ts                 site settings (social links etc. → DB in Step 7)
    format.ts               IST date formatting
    data/home.ts            homepage data access (demo now → Supabase in Step 7)
    data/news.ts            articles, lists, related, trending (demo now → Supabase in Step 7)
    routes.ts               known sections/categories (proxy returns real 404 for others)
    video.ts                YouTube link helpers
    admin/                  permissions, i18n (hi/en panel text), backend interface, demo + Supabase backends, demo seed
    supabase/client.ts      browser Supabase client (reads .env.local)
    mock/                   demo content for the public site (replaced by the database in Step 7)
  types/                    article model (media items + body blocks), card shapes
supabase/                   migrations/ (database schema), tests/db.test.mjs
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
