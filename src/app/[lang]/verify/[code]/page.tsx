import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VerifyResult } from "@/components/verify/VerifyResult";
import { Container } from "@/components/ui/Container";
import { hasLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

// Every card code is different and unknown at build time, so this page renders per request
// (the shared header reads the URL). It is tiny, so blocking is fine.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/verify/[code]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  // Card pages carry personal details: keep them out of search engines.
  return { title: getDictionary(lang).verify.title, robots: { index: false, follow: false } };
}

/** Public check page that a reporter card's QR code opens. */
export default function VerifyPage({ params }: PageProps<"/[lang]/verify/[code]">) {
  return (
    <Container className="py-10 lg:py-14">
      <div className="mx-auto max-w-2xl">
        <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-silver-100" aria-hidden="true" />}>
          {params.then(({ lang, code }) => {
            if (!hasLocale(lang)) notFound();
            return <VerifyResult code={code.toLowerCase()} locale={lang} t={getDictionary(lang).verify} />;
          })}
        </Suspense>
      </div>
    </Container>
  );
}
