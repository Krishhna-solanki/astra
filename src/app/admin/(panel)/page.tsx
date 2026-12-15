import type { Metadata } from "next";
import { DashboardScreen } from "@/components/admin/screens/DashboardScreen";

export const metadata: Metadata = { title: "डैशबोर्ड · Dashboard" };

export default function AdminHomePage() {
  return <DashboardScreen />;
}
