import type { Metadata } from "next";
import { ActivityScreen } from "@/components/admin/screens/ActivityScreen";

export const metadata: Metadata = { title: "गतिविधि लॉग · Activity log" };

export default function ActivityPage() {
  return <ActivityScreen />;
}
