import type { Metadata } from "next";
import { RegisterScreen } from "@/components/admin/screens/RegisterScreen";

export const metadata: Metadata = { title: "रिपोर्टर रजिस्ट्रेशन · Reporter registration" };

export default function RegisterPage() {
  return <RegisterScreen />;
}
