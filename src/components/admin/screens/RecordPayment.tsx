"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { priceBreakdown } from "@/lib/admin/backend";
import { subscriptionActive } from "@/lib/admin/permissions";
import { backend } from "@/lib/admin/store";
import type { AdminUser, BillingSettings } from "@/types/admin";
import { useT } from "../i18n";
import { useNow } from "../session";
import { Field, Input, Modal, Notice, Select, run } from "../ui";

/** Record a card payment received by UPI/cash. Online payments (Razorpay) come at the end of the project. */
export function RecordPaymentModal({
  user,
  settings,
  open,
  onClose,
}: {
  user: AdminUser | null;
  settings: BillingSettings;
  open: boolean;
  onClose: () => void;
}) {
  const uid = useId();
  const { t, fmtDate, priceText } = useT();
  const P = t.payments;
  const now = useNow();
  const [method, setMethod] = useState<"manual_upi" | "cash">("manual_upi");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) return null;
  const from = subscriptionActive(user, now) && user.subscription.validTill ? Date.parse(user.subscription.validTill) : now;
  const to = new Date(from + settings.periodDays * 86_400_000).toISOString();
  const price = priceBreakdown(settings);

  const submit = async () => {
    const ref = reference.trim();
    if (method === "manual_upi" && !/^\d{12}$/.test(ref)) {
      setError(t.errors.invalid_utr);
      return;
    }
    setBusy(true);
    const ok = await run(() => backend.recordPayment(user.id, method, ref), P.recordedToast(fmtDate(to)));
    setBusy(false);
    if (ok) {
      setReference("");
      setError("");
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={P.modalTitle(user.name)}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="rounded-md bg-silver-50 p-3 text-sm">
          <p>
            {P.amountLine}: <strong>{priceText(settings)}</strong> · {P.periodLabel}: <strong>{P.period(settings.periodDays)}</strong>
          </p>
          <p className="text-silver-600">{P.validRange(fmtDate(new Date(from).toISOString()), fmtDate(to))}</p>
          {!price.rate && <p className="mt-1 text-xs text-silver-500">{t.price.gstPending}</p>}
        </div>
        <Field label={P.method} htmlFor={`${uid}-m`} required>
          <Select
            id={`${uid}-m`}
            value={method}
            onChange={(e) => {
              setMethod(e.target.value as typeof method);
              setError("");
            }}
          >
            <option value="manual_upi">{P.upiOption}</option>
            <option value="cash">{P.cashOption}</option>
          </Select>
        </Field>
        <Field
          label={method === "manual_upi" ? P.utr : P.receipt}
          htmlFor={`${uid}-r`}
          required={method === "manual_upi"}
          error={error}
          hint={method === "manual_upi" ? P.utrHint : P.optional}
        >
          <Input
            id={`${uid}-r`}
            lang="en"
            inputMode={method === "manual_upi" ? "numeric" : "text"}
            value={reference}
            onChange={(e) => {
              setReference(e.target.value);
              if (error) setError("");
            }}
            aria-invalid={!!error}
            autoComplete="off"
          />
        </Field>
        <Notice>{P.razorpayLater}</Notice>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={busy}>
            {t.users.recordPayment}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
