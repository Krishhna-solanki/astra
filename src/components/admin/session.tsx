"use client";

import { ShieldAlert } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { can, type Permission } from "@/lib/admin/permissions";
import { useAdminState } from "@/lib/admin/store";
import { useT } from "./i18n";
import type { AdminState, AdminUser } from "@/types/admin";

/** Current demo state and signed-in user (both null until the browser store loads). */
export function useSession(): { state: AdminState | null; user: AdminUser | null } {
  const state = useAdminState();
  const user = state?.users.find((u) => u.id === state.sessionUserId) ?? null;
  return { state, user };
}

export function LoadingBlock({ label }: { label?: string }) {
  const { t } = useT();
  return (
    <div className="flex min-h-48 items-center justify-center text-silver-600" role="status">
      <span className="mr-2 size-4 animate-spin rounded-full border-2 border-silver-300 border-t-flame-600" aria-hidden="true" />
      {label ?? t.common.loading}
    </div>
  );
}

export function AccessDenied({ children }: { children?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="mx-auto max-w-lg rounded-lg border border-silver-200 bg-white px-6 py-12 text-center">
      <ShieldAlert className="mx-auto mb-3 size-10 text-flame-600" aria-hidden="true" />
      <h1 className="text-xl font-bold text-navy-950">{t.denied.title}</h1>
      <p className="mt-2 text-silver-600">{children ?? t.denied.body}</p>
    </div>
  );
}

/**
 * Renders children only for users with the permission. In Step 5 the same
 * rule is enforced on the server (RLS), so hiding here is not the only guard.
 */
export function RequirePermission({
  permission,
  children,
}: {
  permission: Permission;
  children: (ctx: { state: AdminState; user: AdminUser }) => ReactNode;
}) {
  const { state, user } = useSession();
  if (!state || !user) return <LoadingBlock />;
  if (!can(user, permission)) return <AccessDenied />;
  return <>{children({ state, user })}</>;
}

/** Any signed-in user. */
export function RequireUser({ children }: { children: (ctx: { state: AdminState; user: AdminUser }) => ReactNode }) {
  const { state, user } = useSession();
  if (!state || !user) return <LoadingBlock />;
  return <>{children({ state, user })}</>;
}

/* A clock that ticks once a minute — for "expires in 7 days" style checks without impure renders. */
const MINUTE = 60_000;
let nowCache = 0;
function readNow() {
  const t = Math.floor(Date.now() / MINUTE) * MINUTE;
  if (t !== nowCache) nowCache = t;
  return nowCache;
}
function subscribeNow(cb: () => void) {
  const timer = setInterval(cb, MINUTE);
  return () => clearInterval(timer);
}

/** Current time (minute precision); 0 during server render. */
export function useNow() {
  return useSyncExternalStore(subscribeNow, readNow, () => 0);
}
