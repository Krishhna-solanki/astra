import type { Metadata } from "next";
import { VideosScreen } from "@/components/admin/screens/VideosScreen";

export const metadata: Metadata = { title: "वीडियो और शॉर्ट्स · Videos & Shorts" };

export default function VideosPage() {
  return <VideosScreen />;
}
