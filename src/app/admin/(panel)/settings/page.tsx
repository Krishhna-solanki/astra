import type { Metadata } from "next";
import { SettingsScreen } from "@/components/admin/screens/SettingsScreen";

export const metadata: Metadata = { title: "सेटिंग्स · Settings" };

export default function SettingsPage() {
  return <SettingsScreen />;
}
