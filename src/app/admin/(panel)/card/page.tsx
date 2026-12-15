import type { Metadata } from "next";
import { CardScreen } from "@/components/admin/screens/CardScreen";

export const metadata: Metadata = { title: "मेरा रिपोर्टर कार्ड · My reporter card" };

export default function CardPage() {
  return <CardScreen />;
}
