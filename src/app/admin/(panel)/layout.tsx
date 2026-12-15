import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { LoadingBlock } from "@/components/admin/session";

/**
 * Signed-in area: sidebar, top bar and the login check.
 * The panel reads the URL and browser storage, so it renders on the client
 * inside Suspense (a static loading shell is prerendered).
 */
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <LoadingBlock />
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
