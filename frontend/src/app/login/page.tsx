import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="py-6 sm:py-12">
      <AuthForm mode="login" />
    </div>
  );
}
