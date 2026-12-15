"use client";

import { BadgeCheck, CircleAlert, Clock, Loader2, ShieldX } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type CardStatus = "valid" | "expired" | "suspended";

interface FoundCard {
  name: string;
  place: string;
  cardNo: string;
  status: CardStatus;
  validTill: string | null;
}

type Result =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "missing"; checkedAt: string }
  | { kind: "found"; card: FoundCard; checkedAt: string };

const CODE_RE = /^[a-f0-9]{20}$/;

async function lookup(code: string): Promise<FoundCard | null> {
  if (!CODE_RE.test(code)) return null;
  if (isSupabaseConfigured) {
    const { supabase } = await import("@/lib/supabase/client");
    const { data, error } = await supabase().rpc("verify_card", { p_code: code });
    if (error) throw error;
    const row = (data as { name: string; district: string | null; city: string | null; card_no: string; status: CardStatus; valid_till: string | null }[])[0];
    if (!row) return null;
    return { name: row.name, place: row.district ?? row.city ?? "", cardNo: row.card_no, status: row.status, validTill: row.valid_till };
  }
  // Demo mode: the panel's sample data lives in this browser only.
  const [{ demoBackend }, { cardValid }] = await Promise.all([import("@/lib/admin/demo-backend"), import("@/lib/admin/permissions")]);
  const user = demoBackend.getSnapshot()?.users.find((u) => u.cardCode === code && u.cardNo && u.role === "reporter");
  if (!user?.cardNo) return null;
  return {
    name: user.name,
    place: user.district ?? user.city ?? "",
    cardNo: user.cardNo,
    status: user.status === "suspended" ? "suspended" : cardValid(user) ? "valid" : "expired",
    validTill: user.subscription.validTill ?? null,
  };
}

const stamp = () => new Date().toISOString();

export function VerifyResult({ code, locale, t }: { code: string; locale: Locale; t: Dictionary["verify"] }) {
  const [result, setResult] = useState<Result>({ kind: "loading" });

  const check = useCallback(
    () =>
      lookup(code).then(
        (card) => setResult(card ? { kind: "found", card, checkedAt: stamp() } : { kind: "missing", checkedAt: stamp() }),
        () => setResult({ kind: "error" }),
      ),
    [code],
  );

  useEffect(() => {
    void check();
  }, [check]);

  const view =
    result.kind === "found"
      ? {
          valid: { icon: BadgeCheck, title: t.valid, body: t.validBody, tone: "bg-emerald-50 text-emerald-800 ring-emerald-200", icn: "text-emerald-600" },
          expired: { icon: Clock, title: t.expired, body: t.expiredBody, tone: "bg-amber-50 text-amber-900 ring-amber-200", icn: "text-amber-600" },
          suspended: { icon: ShieldX, title: t.suspended, body: t.suspendedBody, tone: "bg-flame-50 text-flame-800 ring-flame-100", icn: "text-flame-600" },
        }[result.card.status]
      : result.kind === "missing"
        ? { icon: ShieldX, title: t.notFound, body: t.notFoundBody, tone: "bg-flame-50 text-flame-800 ring-flame-100", icn: "text-flame-600" }
        : result.kind === "error"
          ? { icon: CircleAlert, title: t.error, body: t.errorBody, tone: "bg-silver-50 text-silver-800 ring-silver-200", icn: "text-silver-600" }
          : null;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-headline text-3xl text-navy-950 sm:text-4xl">{t.title}</h1>
        <p className="mt-2 text-silver-700">{t.intro}</p>
      </header>

      <section aria-live="polite" className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-silver-200">
        <div className="brand-stripe h-1.5" aria-hidden="true" />
        {!view ? (
          <p className="flex items-center gap-3 p-6 text-silver-700">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            {t.checking}
          </p>
        ) : (
          <>
            <div className={cn("flex items-start gap-4 p-6 ring-1 ring-inset", view.tone)} data-testid="verify-status">
              <view.icon className={cn("size-10 shrink-0", view.icn)} aria-hidden="true" />
              <div>
                <h2 className="text-2xl font-bold">{view.title}</h2>
                <p className="mt-1">{view.body}</p>
              </div>
            </div>
            {result.kind === "found" && (
              <dl className="grid gap-x-6 gap-y-4 p-6 sm:grid-cols-2">
                <Row label={t.name}>
                  <span className="text-lg font-bold text-navy-950">{result.card.name}</span>
                  <span className="block text-sm text-silver-600">{t.role}</span>
                </Row>
                <Row label={t.place}>{result.card.place || "—"}</Row>
                <Row label={t.cardNo}>
                  <span className="font-english tracking-wider" lang="en">
                    {result.card.cardNo}
                  </span>
                </Row>
                <Row label={t.validTill}>{result.card.validTill ? formatDate(result.card.validTill, locale) : "—"}</Row>
              </dl>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-silver-200 px-6 py-4 text-sm text-silver-600">
              <span>{"checkedAt" in result && `${t.checkedAt}: ${formatDateTime(result.checkedAt, locale)}`}</span>
              <Button size="sm" variant="outline" onClick={() => void check()}>
                {t.retry}
              </Button>
            </div>
          </>
        )}
      </section>

      {!isSupabaseConfigured && <p className="rounded-md bg-gold-200/40 p-4 text-sm text-navy-900">{t.demo}</p>}
      <p className="text-sm text-silver-600">{t.help}</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-silver-600">{label}</dt>
      <dd className="mt-0.5 text-navy-900">{children}</dd>
    </div>
  );
}
