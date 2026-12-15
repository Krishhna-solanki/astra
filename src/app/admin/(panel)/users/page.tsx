import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/admin/session";
import { UsersScreen } from "@/components/admin/screens/UsersScreen";

export const metadata: Metadata = { title: "यूज़र और रिपोर्टर · Users" };

export default function UsersPage() {
  // UsersScreen reads ?filter= from the URL, which is request-time data.
  return (
    <Suspense fallback={<LoadingBlock />}>
      <UsersScreen />
    </Suspense>
  );
}
