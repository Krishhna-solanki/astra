import type { Metadata } from "next";
import { MediaScreen } from "@/components/admin/screens/MediaScreen";

export const metadata: Metadata = { title: "मीडिया लाइब्रेरी · Media library" };

export default function MediaPage() {
  return <MediaScreen />;
}
