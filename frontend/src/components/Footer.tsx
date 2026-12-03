import { Suspense } from "react";
import { HealthBadge } from "@/components/HealthBadge";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-line/80">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
        <p>
          © Reneverse — a manhwa, manga &amp; manhua reader. Built with Next.js + NestJS.
        </p>
        <Suspense fallback={<span className="h-6 w-28 animate-pulse rounded-full bg-surface-2" />}>
          <HealthBadge />
        </Suspense>
      </div>
    </footer>
  );
}
