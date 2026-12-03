import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { HealthBadge } from "@/components/HealthBadge";
import { ReneverseLogo } from "@/components/ReneverseLogo";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-line/80">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <ReneverseLogo variant="glyph" className="h-6 w-6 shrink-0" />
          <p>© Reneverse — a manhwa, manga &amp; manhua reader. Built with Next.js + NestJS.</p>
        </div>
        <Suspense fallback={<Skeleton width={136} height={26} borderRadius={999} />}>
          <HealthBadge />
        </Suspense>
      </div>
    </footer>
  );
}
