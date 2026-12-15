import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import { AdminLangSync } from "@/components/admin/i18n";
import "../globals.css";

/* Separate root layout: the admin panel has no public header/footer and no language prefix. */

export const metadata: Metadata = {
  title: {
    default: "अस्त्र एडमिन · Astra Admin",
    template: "%s | Astra Admin",
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#090f24",
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="hi" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full bg-silver-50">
        <AdminLangSync />
        {children}
      </body>
    </html>
  );
}
