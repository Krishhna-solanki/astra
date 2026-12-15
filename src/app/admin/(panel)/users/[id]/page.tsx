import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/admin/session";
import { UserDetailScreen } from "@/components/admin/screens/UserDetailScreen";

export const metadata: Metadata = { title: "यूज़र · User" };

export default function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      {params.then(({ id }) => (
        <UserDetailScreen id={id} />
      ))}
    </Suspense>
  );
}
