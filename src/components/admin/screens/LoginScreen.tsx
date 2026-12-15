"use client";

import { ArrowRight, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { demoBackend, isDemo, supabaseBackend } from "@/lib/admin/store";
import { googleLoginEnabled } from "@/lib/supabase/client";
import { LanguageToggle, useT } from "../i18n";
import { LoadingBlock, useSession } from "../session";
import { Avatar, Field, Input, Notice, StatusPill, Toaster, run } from "../ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function OtpLogin() {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError(t.login.invalidEmail);
    setBusy(true);
    const ok = await run(() => supabaseBackend.sendOtp(email, { create: false }));
    setBusy(false);
    if (ok) setSentTo(email.trim().toLowerCase());
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!sentTo) return;
    setBusy(true);
    // On success the session listener loads the profile and the page redirects.
    await run(() => supabaseBackend.verifyOtp(sentTo, code));
    setBusy(false);
  };

  if (sentTo) {
    return (
      <form onSubmit={verify} className="mt-6 flex flex-col gap-4" noValidate>
        <Notice tone="info">{t.login.codeSent(sentTo)}</Notice>
        <Field label={t.login.code} htmlFor="otp">
          <Input
              id="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="text-lg tracking-[0.3em]"
              lang="en"
            />
        </Field>
        <Button type="submit" disabled={busy || code.length < 6}>
          {busy ? t.login.verifying : t.login.verify}
        </Button>
        <div className="flex justify-between text-sm">
          <button type="button" className="text-navy-700 underline-offset-2 hover:underline" onClick={() => setSentTo(null)}>
            {t.login.changeEmail}
          </button>
          <button type="button" className="text-navy-700 underline-offset-2 hover:underline" disabled={busy} onClick={() => void send()}>
            {t.login.resend}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mt-6">
      <form onSubmit={send} className="flex flex-col gap-4" noValidate>
        <Field label={t.login.email} htmlFor="login-email" error={error}>
          <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              lang="en"
              onChange={(e) => {
                setEmail(e.target.value);
                setError(undefined);
              }}
              aria-invalid={!!error}
            />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? t.login.sending : t.login.sendCode}
        </Button>
      </form>
      {googleLoginEnabled && (
        <>
          <p className="my-4 text-center text-sm text-silver-500">{t.login.or}</p>
          <Button variant="outline" className="w-full" onClick={() => void run(() => supabaseBackend.signInWithGoogle())}>
            {t.login.google}
          </Button>
        </>
      )}
    </div>
  );
}

function DemoAccounts() {
  const { state } = useSession();
  const { t } = useT();
  if (!state) return <LoadingBlock />;
  return (
    <>
      <Notice className="mt-5" tone="warn">
        {t.login.demoNotice}
      </Notice>
      <h2 className="mt-7 mb-3 text-sm font-bold tracking-wide text-silver-600 uppercase">{t.login.demoAccounts}</h2>
      <ul className="flex flex-col gap-2">
        {state.users.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              onClick={() => void run(() => demoBackend.demoLogin(u.id))}
              className="group flex w-full items-center gap-3 rounded-lg border border-silver-200 bg-white px-3.5 py-3 text-left transition-colors hover:border-navy-800 focus-visible:border-electric-500"
            >
              <Avatar name={u.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-navy-950">{u.name}</span>
                <span className="block truncate text-xs text-silver-600" lang="en">
                  {u.email}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <StatusPill tone={u.role === "reporter" ? "neutral" : "info"}>{t.role[u.role]}</StatusPill>
                {u.status !== "active" && <StatusPill tone={u.status === "pending" ? "warn" : "bad"}>{t.userStatus[u.status]}</StatusPill>}
              </span>
              <ArrowRight className="size-4 text-silver-400 group-hover:text-navy-800" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function LoginScreen() {
  const { user } = useSession();
  const { t } = useT();
  const router = useRouter();

  // Signed in (demo pick, OTP or the emailed link): go to the panel.
  useEffect(() => {
    if (user) router.replace("/admin");
  }, [user, router]);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="surface-cinematic relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <Logo href="/" className="h-20 self-start" sizes="140px" preload />
        <div className="relative mx-auto w-full max-w-sm">
          <CinematicLogo shape="square" className="rounded-xl shadow-2xl ring-1 ring-white/10" sizes="384px" decorative />
        </div>
        <p className="text-white/60">{t.login.footer}</p>
      </div>

      <div className="flex flex-col justify-center px-4 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="surface-cinematic inline-flex rounded-lg px-4 py-2 lg:invisible">
              <Logo href="/" className="h-14" sizes="100px" />
            </div>
            <LanguageToggle />
          </div>
          <h1 className="font-headline text-3xl text-navy-950">{t.login.title}</h1>

          {isDemo ? <DemoAccounts /> : <OtpLogin />}

          <div className="mt-8 rounded-lg border border-silver-200 bg-white p-5">
            <p className="font-semibold text-navy-950">{t.login.joinTitle}</p>
            <p className="mt-1 text-sm text-silver-600">{t.login.joinBody}</p>
            <Button href="/admin/register" variant="secondary" className="mt-4">
              <UserPlus aria-hidden="true" /> {t.login.joinCta}
            </Button>
          </div>
          <p className="mt-6 text-center text-sm">
            <Link href="/" className="text-navy-700 underline-offset-2 hover:underline">
              {t.login.backToSite}
            </Link>
          </p>
        </div>
      </div>
      <Toaster />
    </div>
  );
}
