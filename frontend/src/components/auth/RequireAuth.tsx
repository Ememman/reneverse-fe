"use client";

import { Lock } from "@gravity-ui/icons";
import Link from "next/link";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmptyState } from "@/components/ui";

/** Client-side gate for pages that need a JWT (library, profile). */
export function RequireAuth({ children, feature = "this page" }: { children: React.ReactNode; feature?: string }) {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton width={200} height={34} />
          <Skeleton width={320} height={18} />
        </div>
        <Skeleton height={44} borderRadius={12} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={240} borderRadius={14} />
          ))}
        </div>
      </div>
    );
  }

  if (status === "anonymous") {
    const nextPath = typeof window !== "undefined" ? window.location.pathname : "/";
    return (
      <EmptyState
        icon={<Lock className="h-6 w-6" />}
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
