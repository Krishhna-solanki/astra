import type { Metadata } from "next";
import { LoginScreen } from "@/components/admin/screens/LoginScreen";

export const metadata: Metadata = { title: "लॉगिन · Login" };

export default function LoginPage() {
  return <LoginScreen />;
}
