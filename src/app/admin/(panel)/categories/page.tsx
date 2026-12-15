import type { Metadata } from "next";
import { CategoriesScreen } from "@/components/admin/screens/CategoriesScreen";

export const metadata: Metadata = { title: "श्रेणियाँ · Categories" };

export default function CategoriesPage() {
  return <CategoriesScreen />;
}
