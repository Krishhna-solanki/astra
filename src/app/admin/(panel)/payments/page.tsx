import type { Metadata } from "next";
import { PaymentsScreen } from "@/components/admin/screens/PaymentsScreen";

export const metadata: Metadata = { title: "सब्सक्रिप्शन और भुगतान · Payments" };

export default function PaymentsPage() {
  return <PaymentsScreen />;
}
