"use client";

import { usePathname } from "next/navigation";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { localeFromPath, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default function NotFound() {
  const locale = localeFromPath(usePathname());
  const t = getDictionary(locale);

  return (
    <Container className="flex flex-col items-center gap-5 py-24 text-center">
      <p className="brand-text-gradient font-english text-7xl font-extrabold">404</p>
      <h1 className="font-headline text-3xl text-navy-900">{t.notFound.title}</h1>
      <p className="max-w-md text-silver-600">{t.notFound.body}</p>
      <Button href={localizePath(locale, "/")} variant="primary" size="lg">
        <Home aria-hidden="true" />
        {t.notFound.home}
      </Button>
    </Container>
  );
}
