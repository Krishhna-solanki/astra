import type { Metadata } from "next";
import { ApprovalsScreen } from "@/components/admin/screens/ApprovalsScreen";

export const metadata: Metadata = { title: "समीक्षा · Review" };

export default function ApprovalsPage() {
  return <ApprovalsScreen />;
}
