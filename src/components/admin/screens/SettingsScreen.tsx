"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { GSTIN_RE, UPI_RE, priceBreakdown } from "@/lib/admin/backend";
import { backend } from "@/lib/admin/store";
import type { BillingSettings } from "@/types/admin";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { Field, Input, Notice, PageHeader, Panel, run } from "../ui";

export function SettingsScreen() {
  return (
    <RequirePermission permission="settings.manage">
      {({ state }) => <BillingForm key={JSON.stringify(state.settings)} settings={state.settings} />}
    </RequirePermission>
  );
}

type Errors = Partial<Record<"price" | "gstRate" | "gstin" | "upiId", string>>;

function BillingForm({ settings }: { settings: BillingSettings }) {
  const uid = useId();
  const { t, priceText } = useT();
  const S = t.settings;
  const [form, setForm] = useState({
    price: String(settings.price),
    gstRate: String(settings.gstRate),
    gstin: settings.gstin ?? "",
    upiId: settings.upiId ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const parsed = {
    price: Number(form.price),
    gstRate: Number(form.gstRate),
    gstin: form.gstin.trim().toUpperCase() || null,
    upiId: form.upiId.trim() || null,
  };
  const valid = Number.isFinite(parsed.price) && parsed.price >= 1 && parsed.price <= 100000 && Number.isFinite(parsed.gstRate) && parsed.gstRate >= 0 && parsed.gstRate <= 28;

  const save = async () => {
    const e: Errors = {};
    if (!Number.isFinite(parsed.price) || parsed.price < 1 || parsed.price > 100000) e.price = t.errors.invalid_input;
    if (!Number.isFinite(parsed.gstRate) || parsed.gstRate < 0 || parsed.gstRate > 28) e.gstRate = t.errors.invalid_input;
    if (parsed.gstin && !GSTIN_RE.test(parsed.gstin)) e.gstin = t.errors.invalid_gstin;
    if (parsed.upiId && !UPI_RE.test(parsed.upiId)) e.upiId = t.errors.invalid_upi;
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    await run(() => backend.updateBilling(parsed), S.saved);
    setBusy(false);
  };

  const preview = valid ? { ...settings, ...parsed } : settings;
  const p = priceBreakdown(preview);

  return (
    <>
      <PageHeader title={S.title} description={S.intro} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel title={S.billing}>
          <form
            className="flex flex-col gap-5"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={S.price} htmlFor={`${uid}-price`} required error={errors.price}>
                <Input id={`${uid}-price`} type="number" inputMode="decimal" min={1} step="0.01" value={form.price} onChange={set("price")} aria-invalid={!!errors.price} lang="en" />
              </Field>
              <Field label={S.gstRate} htmlFor={`${uid}-gst`} required error={errors.gstRate}>
                <Input id={`${uid}-gst`} type="number" inputMode="decimal" min={0} max={28} step="0.01" value={form.gstRate} onChange={set("gstRate")} aria-invalid={!!errors.gstRate} lang="en" />
              </Field>
            </div>
            <Field label={S.gstin} htmlFor={`${uid}-gstin`} error={errors.gstin} hint={S.gstinHint}>
              <Input
                id={`${uid}-gstin`}
                value={form.gstin}
                onChange={set("gstin")}
                maxLength={15}
                placeholder="23ABCDE1234F1Z5"
                className="uppercase"
                autoComplete="off"
                aria-invalid={!!errors.gstin}
                lang="en"
              />
            </Field>
            <Field label={S.upi} htmlFor={`${uid}-upi`} error={errors.upiId} hint={S.upiHint}>
              <Input id={`${uid}-upi`} value={form.upiId} onChange={set("upiId")} placeholder="astra@okaxis" autoComplete="off" aria-invalid={!!errors.upiId} lang="en" />
            </Field>
            <div>
              <Button type="submit" disabled={busy}>
                {t.common.save}
              </Button>
            </div>
          </form>
        </Panel>

        <div className="flex flex-col gap-5">
          <Panel title={S.preview}>
            <p className="text-2xl font-bold text-navy-950 tabular-nums">{priceText(preview)}</p>
            <p className="mt-1 text-sm text-silver-600">
              {t.payments.periodLabel}: {t.payments.period(settings.periodDays)}
            </p>
            {!p.rate && <p className="mt-3 text-sm text-silver-600">{t.price.gstPending}</p>}
          </Panel>
          <Notice>{t.payments.razorpayLater}</Notice>
        </div>
      </div>
    </>
  );
}
