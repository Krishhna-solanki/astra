import type { Metadata } from "next";
import { ArticlesScreen } from "@/components/admin/screens/ArticlesScreen";

export const metadata: Metadata = { title: "खबरें · Stories" };

export default function ArticlesPage() {
  return <ArticlesScreen />;
}
