"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmptyState, Spinner } from "@/components/ui";

/** Client-side gate for pages that need a JWT (library, profile). */
export function RequireAuth({ children, feature = "this page" }: { children: React.ReactNode; feature?: string }) {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (status === "anonymous") {
    const nextPath = typeof window !== "undefined" ? window.location.pathname : "/";
    return (
      <EmptyState
        icon="🔒"
        title="Sign in required"
        description={`Sign in to view ${feature}.`}
        action={
          <div className="mt-2 flex gap-2">
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="btn btn-primary">
              Sign in
            </Link>
            <Link href={`/register?next=${encodeURIComponent(nextPath)}`} className="btn btn-ghost">
              Create account
            </Link>
          </div>
        }
      />
    );
  }

  return <>{children}</>;
}
