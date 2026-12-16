import type { Metadata } from "next";
import { EpaperScreen } from "@/components/admin/screens/EpaperScreen";

export const metadata: Metadata = { title: "ई-पेपर · E-paper" };

export default function EpaperPage() {
  return <EpaperScreen />;
}
