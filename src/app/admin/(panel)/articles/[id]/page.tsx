import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/admin/session";
import { ArticleEditorScreen } from "@/components/admin/editor/ArticleEditorScreen";

export const metadata: Metadata = { title: "खबर संपादित करें · Edit story" };

/* The id is only known at request time and the data lives in the browser (Step 4 demo), so the editor renders client-side. */
export default function EditArticlePage({ params }: PageProps<"/admin/articles/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      {params.then(({ id }) => (
        <ArticleEditorScreen id={id} />
      ))}
    </Suspense>
  );
}
