"use client";

import { Check, ChevronLeft, ChevronRight, FileCheck2, ShieldCheck, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { demoBackend, isDemo, supabaseBackend, type RegistrationInput } from "@/lib/admin/store";
import { cn } from "@/lib/utils";
import type { IdDocType } from "@/types/admin";
import { LanguageToggle, useT } from "../i18n";
import { useSession } from "../session";
import { Field, Input, Notice, Textarea, Toaster, run } from "../ui";

const DOC_TYPES: IdDocType[] = ["voter_id", "pan", "driving_licence", "aadhaar_masked"];
const MAX_BYTES = 5 * 1024 * 1024;
const DOC_MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const IMG_MIME = ["image/jpeg", "image/png", "image/webp"];

interface PickedFile {
  file: File;
  name: string;
  type: string;
  size: number;
  previewUrl?: string;
}

/** File chooser that validates type/size and shows a local preview. Nothing is uploaded. */
function FilePick({
  id,
  label,
  accept,
  hint,
  error,
  value,
  onChange,
  capture,
}: {
  id: string;
  label: string;
  accept: string[];
  hint: string;
  error?: string;
  value: PickedFile | null;
  onChange: (f: PickedFile | null, error?: string) => void;
  capture?: "user";
}) {
  const { t } = useT();
  const replace = (f: PickedFile | null, error?: string) => {
    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    onChange(f, error);
  };

  return (
    <Field label={label} htmlFor={id} required hint={hint} error={error}>
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-center gap-4 rounded-lg border-2 border-dashed px-4 py-4 transition-colors hover:border-navy-700",
          error ? "border-flame-400" : value ? "border-emerald-400 bg-emerald-50/50" : "border-silver-300",
        )}
      >
        {value?.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable
          <img src={value.previewUrl} alt="" className="size-16 rounded object-cover" />
        ) : (
          <span className="flex size-16 items-center justify-center rounded bg-silver-100 text-silver-500">
            {value ? <FileCheck2 className="size-7" /> : <Upload className="size-7" />}
          </span>
        )}
        <span className="min-w-0 text-sm">
          <span className="block font-semibold text-navy-900">{value ? value.name : t.register.chooseFile}</span>
          <span className="block text-silver-600">
            {value
              ? `${(value.size / 1024).toFixed(0)} KB · ${t.register.replaceFile}`
              : t.register.fileTypes + (accept.includes("application/pdf") ? t.register.orPdf : "") + t.register.maxSize}
          </span>
        </span>
      </label>
      <input
        id={id}
        type="file"
        className="sr-only"
        accept={accept.join(",")}
        capture={capture}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (!accept.includes(file.type)) return replace(null, t.register.errFileType);
          if (file.size > MAX_BYTES) return replace(null, t.register.errFileSize);
          replace({
            file,
            name: file.name,
            type: file.type,
            size: file.size,
            previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
          });
        }}
      />
    </Field>
  );
}

type Errors = Partial<Record<string, string>>;

export function RegisterScreen() {
  const router = useRouter();
  const uid = useId();
  const { t } = useT();
  const { state, user } = useSession();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    district: "",
    city: "",
    bio: "",
    docType: "voter_id" as IdDocType,
    docLast4: "",
  });
  const [doc, setDoc] = useState<PickedFile | null>(null);
  const [selfie, setSelfie] = useState<PickedFile | null>(null);
  const [consent, setConsent] = useState({ truth: false, editorial: false, privacy: false });
  const [busy, setBusy] = useState(false);
  // Real database: email confirmed with a one-time code before the form is saved.
  const [otpFor, setOtpFor] = useState<string | null>(null);
  const [code, setCode] = useState("");

  // Signed in with an account that still needs its documents (e.g. signed up, then left).
  const finishing = !isDemo && !!user && user.role === "reporter" && user.verification.status === "not_submitted";

  // Already registered (or staff): nothing to do here.
  useEffect(() => {
    if (user && !finishing && !busy) router.replace("/admin");
  }, [user, finishing, busy, router]);

  // Pre-fill the confirmed email when finishing a started registration.
  const [prefilled, setPrefilled] = useState(false);
  if (finishing && !prefilled) {
    setPrefilled(true);
    setForm((f) => ({ ...f, email: user.email, name: f.name || user.name }));
  }

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const isAadhaar = form.docType === "aadhaar_masked";

  function validate(s: number): Errors {
    const e: Errors = {};
    const r = t.register;
    if (s === 0) {
      if (form.name.trim().length < 3) e.name = r.errName;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = r.errEmail;
      if (form.phone && !/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, "").slice(-10))) e.phone = r.errPhone;
      if (!form.district.trim()) e.district = r.errDistrict;
      if (!form.city.trim()) e.city = r.errCity;
    }
    if (s === 1) {
      const last4 = form.docLast4.trim();
      if (isAadhaar ? !/^\d{4}$/.test(last4) : !/^[A-Za-z0-9]{4}$/.test(last4)) {
        e.docLast4 = isAadhaar ? r.errLast4Aadhaar : r.errLast4Other;
      }
      if (!doc) e.doc = errors.doc ?? r.errDoc;
      if (!selfie) e.selfie = errors.selfie ?? r.errSelfie;
    }
    if (s === 2) {
      if (!consent.truth || !consent.editorial || !consent.privacy) e.consent = r.consentRequired;
    }
    return e;
  }

  const input = (): RegistrationInput => ({
    ...form,
    name: form.name.trim(),
    email: form.email.trim().toLowerCase(),
    docLast4: form.docLast4.trim().toUpperCase(),
    docFileName: doc!.name,
    selfieFileName: selfie!.name,
  });

  /** Database mode: ID files go to private storage first, then the form is saved with their paths. */
  async function saveWithFiles() {
    const paths = await supabaseBackend.uploadIdFiles(doc!.file, selfie!.file);
    await supabaseBackend.completeRegistration({ ...input(), docFileName: paths.doc, selfieFileName: paths.selfie });
  }

  async function finish(save: () => Promise<void>) {
    setBusy(true);
    const ok = await run(save, t.register.done);
    setBusy(false);
    if (ok) router.push("/admin");
  }

  async function next(e?: FormEvent) {
    e?.preventDefault();
    const found = validate(step);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`${uid}-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    if (step < 2) return setStep(step + 1);

    if (isDemo) return finish(() => demoBackend.registerReporter(input()));
    if (finishing) return finish(saveWithFiles);
    // New account: send the email code first.
    setBusy(true);
    const ok = await run(() => supabaseBackend.sendOtp(form.email, { create: true, name: form.name.trim() }));
    setBusy(false);
    if (ok) setOtpFor(form.email.trim().toLowerCase());
  }

  async function confirmCode(e: FormEvent) {
    e.preventDefault();
    if (!otpFor) return;
    setBusy(true);
    const signedIn = await run(() => supabaseBackend.verifyOtp(otpFor, code));
    if (!signedIn) return setBusy(false);
    await finish(saveWithFiles);
  }

  const fid = (k: string) => `${uid}-${k}`;
  const price = state ? (state.settings.gstin ? t.price.plusGst(`₹${state.settings.price}`) : `₹${state.settings.price}`) : "₹99";

  return (
    <div className="min-h-screen bg-silver-50">
      <header className="surface-cinematic">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Logo href="/" className="h-12" sizes="85px" />
          <div className="flex items-center gap-3">
            <Link href="/admin/login" className="hidden text-sm font-medium text-white/80 hover:text-white sm:inline">
              {t.register.haveAccount}
            </Link>
            <LanguageToggle tone="dark" />
          </div>
        </div>
        <div className="brand-stripe h-1" aria-hidden="true" />
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <h1 className="font-headline text-3xl text-navy-950">{t.register.title}</h1>
        <p className="mt-1 text-silver-600">{t.register.intro}</p>
        <p className="mt-2 text-sm sm:hidden">
          <Link href="/admin/login" className="font-medium text-navy-700 underline underline-offset-2">
            {t.register.haveAccount}
          </Link>
        </p>

        {otpFor ? (
          <form onSubmit={confirmCode} noValidate className="mt-6 flex flex-col gap-4 rounded-lg border border-silver-200 bg-white p-5 shadow-xs sm:p-7">
            <h2 className="text-xl font-bold text-navy-950">{t.register.verifyEmailTitle}</h2>
            <p className="text-silver-700">{t.register.verifyEmailBody(otpFor)}</p>
            <Field label={t.login.code} htmlFor={fid("otp")}>
              <Input
                id={fid("otp")}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="max-w-56 text-lg tracking-[0.3em]"
                lang="en"
              />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => setOtpFor(null)} disabled={busy}>
                <ChevronLeft aria-hidden="true" /> {t.common.back}
              </Button>
              <Button type="submit" disabled={busy || code.length < 6}>
                {busy ? t.login.verifying : t.register.submit}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <ol className="mt-6 flex gap-2" aria-label={t.register.stepsLabel}>
              {t.register.steps.map((label, i) => (
                <li
                  key={label}
                  aria-current={i === step ? "step" : undefined}
                  className={cn(
                    "flex flex-1 items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold",
                    i === step ? "border-navy-800 bg-white text-navy-950" : i < step ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-silver-200 text-silver-500",
                  )}
                >
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs", i < step ? "bg-emerald-600 text-white" : i === step ? "bg-navy-800 text-white" : "bg-silver-200")}>
                    {i < step ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <span className="truncate">{label}</span>
                </li>
              ))}
            </ol>

            <form onSubmit={next} noValidate className="mt-6 rounded-lg border border-silver-200 bg-white p-5 shadow-xs sm:p-7">
              {step === 0 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t.register.name} htmlFor={fid("name")} required error={errors.name} className="sm:col-span-2">
                    <Input id={fid("name")} value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
                  </Field>
                  <Field label={t.register.email} htmlFor={fid("email")} required error={errors.email} hint={t.register.emailHint}>
                    <Input id={fid("email")} type="email" lang="en" value={form.email} onChange={set("email")} autoComplete="email" readOnly={finishing} aria-invalid={!!errors.email} />
                  </Field>
                  <Field label={t.register.phone} htmlFor={fid("phone")} error={errors.phone} hint={t.register.phoneHint}>
                    <Input id={fid("phone")} type="tel" inputMode="numeric" value={form.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={!!errors.phone} />
                  </Field>
                  <Field label={t.register.district} htmlFor={fid("district")} required error={errors.district}>
                    <Input id={fid("district")} value={form.district} onChange={set("district")} aria-invalid={!!errors.district} />
                  </Field>
                  <Field label={t.register.city} htmlFor={fid("city")} required error={errors.city}>
                    <Input id={fid("city")} value={form.city} onChange={set("city")} autoComplete="address-level2" aria-invalid={!!errors.city} />
                  </Field>
                  <Field label={t.register.bio} htmlFor={fid("bio")} hint={t.register.bioHint} className="sm:col-span-2">
                    <Textarea id={fid("bio")} value={form.bio} onChange={set("bio")} maxLength={500} />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-col gap-5">
                  <Notice>{t.register.idNotice}</Notice>

                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-navy-900">
                      {t.register.docType} <span className="text-flame-600" aria-hidden="true">*</span>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {DOC_TYPES.map((d) => (
                        <label
                          key={d}
                          className={cn(
                            "flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm",
                            form.docType === d ? "border-navy-800 bg-navy-50 font-semibold" : "border-silver-300",
                          )}
                        >
                          <input
                            type="radio"
                            name="docType"
                            value={d}
                            checked={form.docType === d}
                            onChange={() => setForm((f) => ({ ...f, docType: d, docLast4: "" }))}
                            className="accent-navy-800"
                          />
                          {t.docType[d]}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <Field
                    label={isAadhaar ? t.register.last4Aadhaar : t.register.last4Other}
                    htmlFor={fid("docLast4")}
                    required
                    error={errors.docLast4}
                    hint={t.register.last4Hint}
                  >
                    <Input
                      id={fid("docLast4")}
                      value={form.docLast4}
                      onChange={set("docLast4")}
                      maxLength={4}
                      inputMode={isAadhaar ? "numeric" : "text"}
                      className="max-w-40 font-english tracking-[0.3em] uppercase"
                      lang="en"
                      autoComplete="off"
                      aria-invalid={!!errors.docLast4}
                    />
                  </Field>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FilePick
                      id={fid("doc")}
                      label={t.register.docFile}
                      accept={DOC_MIME}
                      hint={t.register.docFileHint}
                      error={errors.doc}
                      value={doc}
                      onChange={(f, err) => {
                        setDoc(f);
                        setErrors((e) => ({ ...e, doc: err }));
                      }}
                    />
                    <FilePick
                      id={fid("selfie")}
                      label={t.register.selfie}
                      accept={IMG_MIME}
                      hint={t.register.selfieHint}
                      error={errors.selfie}
                      value={selfie}
                      capture="user"
                      onChange={(f, err) => {
                        setSelfie(f);
                        setErrors((e) => ({ ...e, selfie: err }));
                      }}
                    />
                  </div>

                  <Notice tone={isDemo ? "warn" : "info"}>{isDemo ? t.register.filesDemo : t.register.filesNotice}</Notice>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-5">
                  <dl className="grid gap-x-6 gap-y-3 rounded-md bg-silver-50 p-4 text-sm sm:grid-cols-2">
                    {[
                      [t.register.summary.name, form.name],
                      [t.register.summary.email, form.email],
                      [t.register.summary.phone, form.phone || "—"],
                      [t.register.summary.area, `${form.city}, ${form.district}`],
                      [t.register.summary.id, `${t.docType[form.docType]} · ••••${form.docLast4.toUpperCase()}`],
                      [t.register.summary.files, `${doc?.name ?? ""}, ${selfie?.name ?? ""}`],
                    ].map(([k, v]) => (
                      <div key={k} className="min-w-0">
                        <dt className="text-silver-600">{k}</dt>
                        <dd className="truncate font-semibold text-navy-950">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <fieldset className="flex flex-col gap-3" aria-describedby={errors.consent ? fid("consent-err") : undefined}>
                    <legend className="mb-1 text-sm font-semibold text-navy-900">{t.register.consent}</legend>
                    {(
                      [
                        ["truth", t.register.consentTruth],
                        ["editorial", t.register.consentEditorial],
                        ["privacy", t.register.consentPrivacy],
                      ] as const
                    ).map(([key, text], i) => (
                      <label key={key} className="flex cursor-pointer items-start gap-3 text-sm">
                        <input
                          id={i === 0 ? fid("consent") : undefined}
                          type="checkbox"
                          checked={consent[key]}
                          onChange={(e) => {
                            setConsent((c) => ({ ...c, [key]: e.target.checked }));
                            if (errors.consent) setErrors((er) => ({ ...er, consent: undefined }));
                          }}
                          className="mt-1 size-4 accent-navy-800"
                        />
                        <span>{text}</span>
                      </label>
                    ))}
                    {errors.consent && (
                      <p id={fid("consent-err")} className="text-xs font-semibold text-flame-700" role="alert">
                        {errors.consent}
                      </p>
                    )}
                  </fieldset>

                  <div className="flex gap-3 rounded-md border border-silver-200 p-4 text-sm">
                    <ShieldCheck className="size-5 shrink-0 text-navy-700" aria-hidden="true" />
                    <p>{t.register.cardInfo(price)}</p>
                  </div>
                </div>
              )}

              <div className="mt-7 flex items-center justify-between gap-3 border-t border-silver-100 pt-5">
                {step > 0 ? (
                  <Button variant="outline" onClick={() => setStep(step - 1)}>
                    <ChevronLeft aria-hidden="true" /> {t.common.back}
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit" variant={step === 2 ? "primary" : "secondary"} disabled={busy}>
                  {step === 2 ? t.register.submit : t.common.next} {step < 2 && <ChevronRight aria-hidden="true" />}
                </Button>
              </div>
            </form>
          </>
        )}
      </main>
      <Toaster />
    </div>
  );
}
