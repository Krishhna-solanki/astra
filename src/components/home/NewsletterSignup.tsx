"use client";

import { useId, useState, type FormEvent } from "react";
import { Info, Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter sign-up form.
 *
 * The subscriber list needs the database (Step 5), so for now the form
 * validates the address and then tells the reader plainly that nothing was
 * saved yet — no fake "subscribed!" message.
 */
export function NewsletterSignup({ t }: { t: Dictionary["home"] }) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!EMAIL_RE.test(email)) {
      setNotice(false);
      setError(t.emailInvalid);
      return;
    }
    setError(null);
    setNotice(true);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-3">
      <label htmlFor={`${id}-email`} className="sr-only">
        {t.emailLabel}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-silver-400" aria-hidden="true" />
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={t.emailPlaceholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : notice ? `${id}-notice` : undefined}
            className="h-12 w-full rounded-md border border-white/15 bg-white pr-4 pl-11 text-ink placeholder:text-silver-400 focus:border-electric-500 focus:outline-none"
          />
        </div>
        <Button type="submit" variant="brand" size="lg">
          {t.subscribe}
        </Button>
      </div>
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} className="text-sm font-semibold text-flame-400">
            {error}
          </p>
        )}
        {notice && (
          <p id={`${id}-notice`} className="flex items-start gap-2 rounded-md bg-white/10 p-3 text-sm text-white/85">
            <Info className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden="true" />
            {t.newsletterPending}
          </p>
        )}
      </div>
    </form>
  );
}
