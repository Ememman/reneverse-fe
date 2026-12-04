"use client";

import { House, TriangleExclamation } from "@gravity-ui/icons";
import Link from "next/link";
import { ReneverseLogo } from "@/components/ReneverseLogo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <div className="h-20 w-20">
        <ReneverseLogo animated />
      </div>
      <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
        <TriangleExclamation className="h-3.5 w-3.5" />
        Unexpected error
      </div>
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-sm text-zinc-400">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={reset} className="btn btn-primary cursor-pointer">
          Try again
        </button>
        <Link href="/" className="btn btn-ghost">
          <House className="h-4 w-4" /> Go home
        </Link>
      </div>
    </div>
  );
}
