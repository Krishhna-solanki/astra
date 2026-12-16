import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { hasLocale, locales } from "@/lib/i18n/config";
import { getCategories } from "@/lib/data/news";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { categoryNav } from "@/lib/navigation";
import { fontVariables } from "@/lib/fonts";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    title: {
      default: `${t.brand.full} — ${t.brand.tagline}`,
      template: `%s | ${t.brand.full}`,
    },
    description: t.brand.about,
    applicationName: "Astra News Network",
  };
}

export const viewport: Viewport = {
  themeColor: "#090f24",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const nav = categoryNav((await getCategories()).filter((c) => c.visible).map((c) => ({ slug: c.slug, name: c[lang] })));

  return (
    <html
      lang={lang}
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Header locale={lang} t={t} nav={nav} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer locale={lang} t={t} nav={nav} />
      </body>
    </html>
  );
}
