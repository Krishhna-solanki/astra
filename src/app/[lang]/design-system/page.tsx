import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Bell, Clapperboard, Download, Share2 } from "lucide-react";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { Logo } from "@/components/brand/Logo";
import { NewsCard } from "@/components/news/NewsCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { hasLocale } from "@/lib/i18n/config";
import { demoArticles } from "@/lib/mock/demo-articles";

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false, follow: false },
};

/* ---------------------------------------------------------------- data */

const palette = [
  {
    group: "Midnight Navy",
    usage: "Header, dark sections, headings",
    swatches: [
      ["navy-950", "#090f24"],
      ["navy-900", "#0f1a3a"],
      ["navy-800", "#142b58"],
      ["navy-600", "#213a6c"],
      ["navy-100", "#d6deee"],
    ],
  },
  {
    group: "Fiery Red",
    usage: "Primary actions, breaking news, categories",
    swatches: [
      ["flame-800", "#8c0a05"],
      ["flame-700", "#b30903"],
      ["flame-600", "#d72909"],
      ["flame-500", "#e2361a"],
      ["flame-50", "#fff1ee"],
    ],
  },
  {
    group: "Orange & Gold",
    usage: "Highlights, gradients, accents on dark",
    swatches: [
      ["blaze-600", "#c94f0a"],
      ["blaze-500", "#f06411"],
      ["blaze-400", "#ff8a3d"],
      ["gold-400", "#eaa240"],
      ["gold-200", "#fce282"],
    ],
  },
  {
    group: "Electric Blue",
    usage: "Focus rings, links, info states",
    swatches: [
      ["electric-700", "#1842b0"],
      ["electric-600", "#1f55e0"],
      ["electric-500", "#2f6bff"],
      ["electric-400", "#5b8dff"],
      ["electric-300", "#8fb4ff"],
    ],
  },
  {
    group: "Metallic Silver & Ink",
    usage: "Text, borders, surfaces",
    swatches: [
      ["ink", "#0a0b14"],
      ["silver-600", "#4c5f78"],
      ["silver-400", "#8f9bb0"],
      ["silver-200", "#d9dbd8"],
      ["silver-50", "#f6f7f9"],
    ],
  },
] as const;

const typeScale = [
  { name: "Display", cls: "text-4xl sm:text-5xl", px: "48 / 36px", hi: "अस्त्र — सच की धार", en: "Astra — The sharp edge" },
  { name: "H1 · Article", cls: "text-3xl sm:text-4xl", px: "36 / 30px", hi: "प्रदेश में नई औद्योगिक नीति लागू", en: "New industrial policy comes into force" },
  { name: "H2 · Section", cls: "text-2xl", px: "24px", hi: "मध्य प्रदेश की बड़ी खबरें", en: "Top stories from Madhya Pradesh" },
  { name: "H3 · Card", cls: "text-lg", px: "18px", hi: "किसानों को मिलेगा बढ़ा हुआ समर्थन मूल्य", en: "Farmers to get higher support price" },
] as const;

const breakpoints = [
  ["base", "0–639px", "Phones · single column, 16px gutter"],
  ["sm", "≥ 640px", "Large phones · 2-column card grids"],
  ["md", "≥ 768px", "Tablets · 2–3 columns"],
  ["lg", "≥ 1024px", "Laptops · main + sidebar, desktop nav"],
  ["xl", "≥ 1280px", "Desktop · max content width 1280px"],
] as const;

/* ---------------------------------------------------------------- page */

export default async function DesignSystemPage({ params }: PageProps<"/[lang]/design-system">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const [lead, second, third, english, textOnly, sixth] = demoArticles;

  return (
    <>
      {/* Intro */}
      <section className="surface-cinematic text-white">
        <Container className="flex flex-col items-start gap-4 py-12 sm:py-16">
          <Badge tone="category-solid">Step 1</Badge>
          <h1 lang="en" className="font-headline text-4xl sm:text-5xl">
            Design System
          </h1>
          <p lang="hi" className="max-w-2xl text-lg text-white/75">
            अस्त्र न्यूज़ नेटवर्क की दृश्य पहचान — रंग, टाइपोग्राफी, बटन, बैज और न्यूज़ कार्ड। पूरी वेबसाइट इन्हीं
            घटकों से बनेगी।
          </p>
          <p lang="en" className="max-w-2xl text-white/60">
            Colours, typography and components for ASTRA NEWS NETWORK. Every page will be built from these
            pieces. Cards below use demo content and placeholder photos.
          </p>
        </Container>
      </section>

      <Container className="flex flex-col gap-16 py-12 sm:py-16">
        {/* Logo */}
        <Section
          title="Logo"
          note="Two official versions, both used exactly as supplied. Transparent logo: header, footer, menus. Cinematic logo (with its own artwork background): video & shorts sections, newsletter, house ads, and as the thumbnail for media without a poster."
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <LogoTile label="Cinematic logo (artwork)" className="overflow-hidden bg-ink">
              <CinematicLogo className="h-48 w-full" shape="wide" sizes="320px" />
            </LogoTile>
            <LogoTile label="On cinematic navy (preferred)" className="surface-cinematic">
              <Logo className="h-32" sizes="240px" />
            </LogoTile>
            <LogoTile label="On ink" className="bg-ink">
              <Logo className="h-32" sizes="240px" />
            </LogoTile>
            <LogoTile label="On white (acceptable)" className="border border-silver-200 bg-white">
              <Logo className="h-32" sizes="240px" />
            </LogoTile>
          </div>
        </Section>

        {/* Colours */}
        <Section title="Colours" note="Sampled from the logo. White editorial pages with cinematic navy sections for contrast.">
          <div className="flex flex-col gap-6">
            {palette.map((p) => (
              <div key={p.group} className="grid gap-3 md:grid-cols-[14rem_1fr] md:items-center">
                <div>
                  <p className="font-bold text-navy-900">{p.group}</p>
                  <p className="text-sm text-silver-600">{p.usage}</p>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {p.swatches.map(([name, hex]) => (
                    <div key={name} className="overflow-hidden rounded-md border border-silver-200">
                      <div className="h-14" style={{ backgroundColor: hex }} />
                      <div className="px-2 py-1.5 font-english text-[0.7rem] leading-tight">
                        <p className="font-semibold text-navy-900">{name}</p>
                        <p className="text-silver-600 uppercase">{hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="grid gap-3 md:grid-cols-[14rem_1fr] md:items-center">
              <div>
                <p className="font-bold text-navy-900">Brand stripe</p>
                <p className="text-sm text-silver-600">From the logo swoosh · under the nav &amp; footer</p>
              </div>
              <div className="brand-stripe h-4 rounded-full" />
            </div>
          </div>
        </Section>

        {/* Typography */}
        <Section
          title="Typography"
          note="Hindi: Mukta (UI, body and headlines). English: Inter (UI, body) + Source Serif 4 (headlines). The font switches automatically with the content's language."
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <TypeColumn lang="hi" label="हिंदी · Mukta" />
            <TypeColumn lang="en" label="English · Source Serif 4 / Inter" />
          </div>
          <div className="mt-8 grid gap-6 rounded-lg bg-paper-warm p-6 lg:grid-cols-2">
            <p lang="hi" className="text-[1.0625rem] text-silver-700">
              <span className="mb-1 block text-xs font-bold tracking-wide text-flame-600 uppercase">Body · 17px · line-height 1.7</span>
              मध्य प्रदेश सरकार ने आज नई औद्योगिक नीति की घोषणा की, जिसके तहत छोटे और मध्यम उद्योगों को विशेष
              प्रोत्साहन दिया जाएगा। अधिकारियों का कहना है कि इससे प्रदेश में रोज़गार के नए अवसर पैदा होंगे।
            </p>
            <p lang="en" className="text-[1.0625rem] text-silver-700">
              <span className="mb-1 block text-xs font-bold tracking-wide text-flame-600 uppercase">Body · 17px · line-height 1.6</span>
              The Madhya Pradesh government today announced a new industrial policy offering special incentives
              to small and medium enterprises. Officials say it will create new employment opportunities.
            </p>
          </div>
        </Section>

        {/* Buttons */}
        <Section title="Buttons" note="Red is the main action. The gradient 'brand' button is used once per screen (e.g. Astra Shorts).">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">
                पूरी खबर पढ़ें <ArrowRight aria-hidden="true" />
              </Button>
              <Button variant="secondary">सब्सक्राइब करें</Button>
              <Button variant="brand">
                <Clapperboard aria-hidden="true" /> अस्त्र शॉर्ट्स
              </Button>
              <Button variant="outline">
                <Share2 aria-hidden="true" /> शेयर करें
              </Button>
              <Button variant="ghost">
                <Download aria-hidden="true" /> ई-पेपर
              </Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" variant="outline" aria-label="Notifications">
                <Bell aria-hidden="true" />
              </Button>
            </div>
            <div className="surface-cinematic flex flex-wrap items-center gap-3 rounded-lg p-6">
              <Button variant="inverse">On dark: inverse</Button>
              <Button variant="outline-inverse">Outline inverse</Button>
              <Button variant="brand">Brand</Button>
            </div>
          </div>
        </Section>

        {/* Badges */}
        <Section title="Badges & labels">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="breaking" pulse>
              ब्रेकिंग न्यूज़
            </Badge>
            <Badge tone="live" pulse>
              लाइव
            </Badge>
            <Badge tone="exclusive">एक्सक्लूसिव</Badge>
            <Badge tone="category">मध्य प्रदेश</Badge>
            <Badge tone="category-solid">राजनीति</Badge>
            <Badge tone="navy">विशेष रिपोर्ट</Badge>
            <Badge tone="muted">Sponsored</Badge>
          </div>
        </Section>

        {/* Section heading */}
        <Section title="Section heading">
          <div className="flex flex-col gap-8">
            <SectionHeading title="मध्य प्रदेश" href="#" linkLabel="सभी देखें" />
            <div className="surface-cinematic rounded-lg p-6">
              <SectionHeading title="वीडियो न्यूज़" href="#" linkLabel="सभी देखें" inverse />
            </div>
          </div>
        </Section>

        {/* News cards */}
        <Section
          title="News cards"
          note="One component, four layouts. Chips show when an article carries several photos and/or videos. Articles without a photo switch to the text-only layout automatically."
        >
          <div className="flex flex-col gap-12">
            <SubSection label="Featured — lead story (with 4 photos + 2 videos attached)">
              <NewsCard article={lead} variant="featured" preload />
            </SubSection>

            <SubSection label="Standard — grid card (Hindi and English side by side, plus text-only fallback)">
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                <NewsCard article={second} showExcerpt />
                <NewsCard article={third} />
                <NewsCard article={english} showExcerpt />
                <NewsCard article={textOnly} />
              </div>
            </SubSection>

            <div className="grid gap-12 lg:grid-cols-2">
              <SubSection label="Horizontal — lists & sidebars">
                <div className="flex flex-col divide-y divide-silver-200">
                  {[second, third, sixth].map((a) => (
                    <NewsCard key={a.slug} article={a} variant="horizontal" className="py-4 first:pt-0" />
                  ))}
                </div>
              </SubSection>
              <SubSection label="Compact — trending / most read">
                <div className="flex flex-col divide-y divide-silver-200">
                  {[lead, second, third, textOnly, sixth].map((a, i) => (
                    <NewsCard key={a.slug} article={a} variant="compact" rank={i + 1} />
                  ))}
                </div>
              </SubSection>
            </div>
          </div>
        </Section>

        {/* Responsive */}
        <Section title="Responsive foundations" note="Mobile-first. Content width is capped at 1280px; side padding grows 16 → 24 → 32px.">
          <div className="overflow-x-auto rounded-lg border border-silver-200">
            <table lang="en" className="w-full min-w-[32rem] text-left text-sm">
              <thead className="bg-navy-900 text-white">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Breakpoint</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Width</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Layout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silver-200">
                {breakpoints.map(([bp, width, layout]) => (
                  <tr key={bp} className="even:bg-silver-50">
                    <td className="px-4 py-3 font-mono font-semibold text-flame-700">{bp}</td>
                    <td className="px-4 py-3">{width}</td>
                    <td className="px-4 py-3 text-silver-600">{layout}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </Container>
    </>
  );
}

/* ---------------------------------------------------------------- helpers */

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section lang="en" className="flex flex-col gap-6">
      <div>
        <SectionHeading title={title} />
        {note && <p className="mt-2 max-w-3xl text-sm text-silver-600">{note}</p>}
      </div>
      <div lang="hi">{children}</div>
    </section>
  );
}

function SubSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <p lang="en" className="font-english text-xs font-bold tracking-wider text-silver-500 uppercase">
        {label}
      </p>
      {children}
    </div>
  );
}

function LogoTile({ label, className, children }: { label: string; className: string; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className={`grid h-48 place-items-center rounded-lg ${className}`}>{children}</div>
      <figcaption lang="en" className="text-sm text-silver-600">
        {label}
      </figcaption>
    </figure>
  );
}

function TypeColumn({ lang, label }: { lang: "hi" | "en"; label: string }) {
  return (
    <div lang={lang} className="flex flex-col gap-5">
      <p className="text-xs font-bold tracking-wider text-flame-600 uppercase">{label}</p>
      {typeScale.map((s) => (
        <div key={s.name} className="border-b border-silver-200 pb-4">
          <p lang="en" className="mb-1 font-english text-xs text-silver-500">
            {s.name} · {s.px}
          </p>
          <p className={`font-headline text-navy-900 ${s.cls}`}>{lang === "hi" ? s.hi : s.en}</p>
        </div>
      ))}
    </div>
  );
}
