"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Spinner } from "@/components/ui";
import { isApiError } from "@/lib/api/client";
import {
  mapServerErrors,
  normalizeLogin,
  normalizeRegister,
  validateLogin,
  validateRegister,
  type FieldErrors,
} from "@/lib/validation";
import type { RegisterPayload } from "@/types/api";

type Mode = "login" | "register";

/** Only allow same-origin relative redirects. */
function safeNext(): string {
  if (typeof window === "undefined") return "/";
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { login, register, status } = useAuth();
  const [values, setValues] = useState<RegisterPayload>({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors<RegisterPayload>>({});
  const [general, setGeneral] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Already signed in? Bounce to destination.
  useEffect(() => {
    if (status === "authenticated" && !submitting) router.replace(safeNext());
  }, [status, submitting, router]);

  const isRegister = mode === "register";

  function update(field: keyof RegisterPayload) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [field]: e.target.value }));
      setErrors((err) => ({ ...err, [field]: undefined }));
    };
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGeneral([]);

    const clientErrors = isRegister ? validateRegister(values) : validateLogin(values);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) await register(normalizeRegister(values));
      else await login(normalizeLogin(values));
      router.replace(safeNext());
      router.refresh();
    } catch (error) {
      if (isApiError(error)) {
        if (error.kind === "conflict") {
          // "Email is already registered" | "Username is already taken"
          const field: keyof RegisterPayload = /email/i.test(error.message) ? "email" : "username";
          setErrors({ [field]: error.message });
        } else if (error.kind === "validation") {
          const mapped = mapServerErrors<RegisterPayload>(error.messages, ["username", "email", "password"]);
          setErrors(mapped.fieldErrors);
          setGeneral(mapped.general);
        } else {
          // 401 "Invalid email or password", network, etc.
          setGeneral([error.message]);
        }
      } else {
        setGeneral(["Something went wrong. Please try again."]);
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="card p-6 shadow-2xl shadow-violet-950/30 sm:p-8">
        <div className="mb-6 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 text-xl font-black text-white">
            R
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {isRegister
              ? "Bookmark series and sync your reading progress."
              : "Sign in to continue where you left off."}
          </p>
        </div>

        {general.length ? (
          <div role="alert" className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {general.map((m) => (
              <p key={m}>{m}</p>
            ))}
          </div>
        ) : null}

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {isRegister ? (
            <Field label="Username" error={errors.username} hint="3–50 chars: letters, numbers, _ . -">
              <input
                className="input"
                name="username"
                autoComplete="username"
                value={values.username}
                onChange={update("username")}
                maxLength={50}
                aria-invalid={!!errors.username}
              />
            </Field>
          ) : null}

          <Field label="Email" error={errors.email}>
            <input
              className="input"
              type="email"
              name="email"
              autoComplete="email"
              value={values.email}
              onChange={update("email")}
              maxLength={255}
              aria-invalid={!!errors.email}
            />
          </Field>

          <Field label="Password" error={errors.password} hint={isRegister ? "8–72 characters" : undefined}>
            <div className="relative">
              <input
                className="input pr-16"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={values.password}
                onChange={update("password")}
                maxLength={72}
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-2 my-auto h-7 rounded-md px-2 text-xs text-zinc-400 hover:text-white"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </Field>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full !py-3">
            {submitting ? <Spinner className="h-4 w-4" /> : null}
            {isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          {isRegister ? "Already have an account? " : "New to Reneverse? "}
          <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-violet-300 hover:underline">
            {isRegister ? "Sign in" : "Create one"}
          </Link>
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-rose-300">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-zinc-500">{hint}</span>
      ) : null}
    </label>
  );
}
