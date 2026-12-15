"use client";

import { Info, X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { ActionError } from "@/lib/admin/backend";
import { currentDict, useT } from "./i18n";
import { statusTone, type StatusTone } from "@/lib/admin/labels";
import { cn } from "@/lib/utils";

/* Small building blocks shared by the admin screens. */

export function StatusPill({ tone, children, className }: { tone: StatusTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", statusTone[tone], className)}>
      {children}
    </span>
  );
}

export function Panel({ title, action, className, children }: { title?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-lg border border-silver-200 bg-white shadow-xs", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-silver-100 px-4 py-3 sm:px-5">
          {title && <h2 className="text-base font-bold text-navy-900">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-headline text-2xl text-navy-950 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-silver-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Honest "this part arrives in a later step" note. */
export function Notice({ children, tone = "info", className }: { children: ReactNode; tone?: "info" | "warn"; className?: string }) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-md border px-3.5 py-3 text-sm",
        tone === "info" ? "border-electric-500/25 bg-electric-500/5 text-navy-800" : "border-gold-400/50 bg-gold-200/30 text-[#6b4200]",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-silver-300 bg-white px-6 py-12 text-center">
      <p className="font-semibold text-navy-900">{title}</p>
      {children && <div className="mt-2 text-sm text-silver-600">{children}</div>}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-white", className)}
    >
      {initials}
    </span>
  );
}

export const inputClasses =
  "w-full rounded-md border border-silver-300 bg-white px-3 py-2 text-[0.95rem] text-ink placeholder:text-silver-400 focus:border-electric-500 focus:ring-2 focus:ring-electric-500/20 focus:outline-none disabled:bg-silver-50 disabled:text-silver-500 aria-invalid:border-flame-500";

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-navy-900">
        {label}
        {required && (
          <span className="text-flame-600" aria-hidden="true">
            {" "}*
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-silver-600">{hint}</p>}
      {error && (
        <p className="text-xs font-semibold text-flame-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={cn(inputClasses, props.className)} />;
}

export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...props} className={cn(inputClasses, "min-h-24", props.className)} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={cn(inputClasses, "pr-8", props.className)} />;
}

/** Native <dialog> modal: focus trap, Esc and backdrop handled by the browser. */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useT();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-lg bg-white p-0 shadow-2xl backdrop:bg-ink/60",
        wide ? "max-w-4xl" : "max-w-lg",
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-silver-100 px-5 py-3.5">
            <h2 className="text-lg font-bold text-navy-950">{title}</h2>
            <button type="button" onClick={onClose} className="rounded-md p-1.5 text-silver-600 hover:bg-silver-100" aria-label={t.common.close}>
              <X className="size-5" />
            </button>
          </header>
          <div className="overflow-y-auto p-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

/* ---------------- Toasts ---------------- */

interface Toast {
  id: number;
  text: string;
  tone: "good" | "bad";
}
let toasts: Toast[] = [];
let toastSeq = 0;
const toastListeners = new Set<() => void>();
const emitToasts = () => toastListeners.forEach((l) => l());

export function toast(text: string, tone: Toast["tone"] = "good") {
  const id = ++toastSeq;
  toasts = [...toasts, { id, text, tone }];
  emitToasts();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emitToasts();
  }, 4500);
}

const emptyToasts: Toast[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      toastListeners.add(l);
      return () => toastListeners.delete(l);
    },
    () => toasts,
    () => emptyToasts,
  );
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      {list.map((t) => (
        <div
          key={t.id}
          role={t.tone === "bad" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto max-w-md rounded-md px-4 py-2.5 text-sm font-semibold text-white shadow-lg",
            t.tone === "good" ? "bg-navy-900" : "bg-flame-700",
          )}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** Run a backend action; show its success message, or the (translated) error it raised. */
export async function run(action: () => unknown, success?: string): Promise<boolean> {
  try {
    await action();
    if (success) toast(success);
    return true;
  } catch (err) {
    const t = currentDict();
    if (err instanceof ActionError) toast(t.errors[err.code], "bad");
    else {
      console.error(err);
      toast(t.errors.generic, "bad");
    }
    return false;
  }
}
