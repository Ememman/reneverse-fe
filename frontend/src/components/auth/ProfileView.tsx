"use client";

import { ArrowRightFromSquare, Calendar, Person, Shield } from "@gravity-ui/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ReaderStatsCard } from "@/components/auth/ReaderStatsCard";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { FadeIn } from "@/components/Motion";
import { Spinner } from "@/components/ui";
import { formatDate } from "@/lib/format";

export function ProfileView() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function onLogout() {
    setSigningOut(true);
    await logout();
    router.push("/");
  }

  return (
    <RequireAuth feature="your profile">
      {user ? (
        <FadeIn className="mx-auto max-w-2xl space-y-6">
          <div className="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:text-left">
            <span className="inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 text-3xl font-black uppercase text-white shadow-lg shadow-violet-900/40">
              {user.username.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-black">{user.username}</h1>
              <p className="truncate text-sm text-zinc-400">{user.email}</p>
              <span
                className={`mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold uppercase ring-1 ${
                  user.role === "admin"
                    ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                    : "bg-violet-500/15 text-violet-300 ring-violet-500/30"
                }`}
              >
                <Shield className="h-3 w-3" />
                {user.role}
              </span>
            </div>
          </div>

          <ReaderStatsCard />

          <dl className="card divide-y divide-line text-sm">
            <Row icon={<Person className="h-4 w-4" />} label="User ID" value={`#${user.id}`} />
            <Row icon={<Calendar className="h-4 w-4" />} label="Member since" value={formatDate(user.createdAt)} />
            <Row icon={<Calendar className="h-4 w-4" />} label="Last updated" value={formatDate(user.updatedAt)} />
          </dl>

          <div className="card space-y-3 p-5">
            <h2 className="font-semibold">Sign out everywhere</h2>
            <p className="text-sm text-zinc-400">
              Signing out revokes <strong>every</strong> active session for your account — on all devices — by rotating
              your token version on the server.
            </p>
            <button
              type="button"
              onClick={onLogout}
              disabled={signingOut}
              className="btn cursor-pointer border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
            >
              {signingOut ? <Spinner className="h-4 w-4" /> : <ArrowRightFromSquare className="h-4 w-4" />}
              Sign out
            </button>
          </div>
        </FadeIn>
      ) : null}
    </RequireAuth>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5">
      <dt className="flex items-center gap-2 text-zinc-400">
        <span className="text-zinc-500">{icon}</span>
        {label}
      </dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
