import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <div className="py-6 sm:py-12">
      <AuthForm mode="register" />
    </div>
  );
}
