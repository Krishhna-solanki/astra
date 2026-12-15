import type { Metadata } from "next";
import { ArticleEditorScreen } from "@/components/admin/editor/ArticleEditorScreen";

export const metadata: Metadata = { title: "नई खबर · New story" };

export default function NewArticlePage() {
  return <ArticleEditorScreen />;
}
