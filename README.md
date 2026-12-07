# ASTRA NEWS NETWORK (अस्त्र)

Bilingual (Hindi-first) digital news platform. Built step by step — see the roadmap in the project brief.

**Status:** Step 1 — Design system ✅ · Step 2 — Homepage ✅ · Step 3 — News pages ✅

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production build
```

Preview pages: `/` (temporary home), `/design-system` (all components), `/en/...` (English UI).

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Lucide.
Coming later: Supabase (Step 5), Cloudinary (Step 6), TipTap (Step 4), Vercel (Step 10).
No API keys are needed yet.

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
  lib/
    i18n/                   locales, URL helpers, interface dictionaries (hi, en)
    navigation.ts           site sections
    site.ts                 site settings (social links etc. → DB in Step 5)
    format.ts               IST date formatting
    data/home.ts            homepage data access (demo now → Supabase in Step 5)
    data/news.ts            articles, lists, related, trending (demo now → Supabase in Step 5)
    routes.ts               known sections/categories (proxy returns real 404 for others)
    video.ts                YouTube link helpers
    mock/                   demo content for previews only (removed in Step 5)
  types/                    article model (media items + body blocks), card shapes
public/brand/               astra-logo.png (trimmed), astra-logo-original.png, astra-logo-cinematic.jpg
```

## Design rules

- **Colours** come from the logo: navy `#142B58`, red `#D72909`, orange `#F06411`, gold `#EAA240`, silver `#D9DBD8`, electric blue for focus/links.
- White editorial pages; cinematic navy only for header, hero, video and footer.
- Orange/gold are never used for body text on white (low contrast) — accents only.
- Hindi: **Mukta**, line-height 1.7. English: **Inter** body + **Source Serif 4** headlines.
  Fonts follow the nearest `lang` attribute, so set `lang` on content blocks.
- Logo: use `<Logo />` only; prefer dark backgrounds.
