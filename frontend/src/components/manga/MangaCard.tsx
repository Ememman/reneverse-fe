"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Skeleton from "react-loading-skeleton";
import { Cover } from "@/components/manga/Cover";
import { StaggerContainer, StaggerItem } from "@/components/Motion";
import { STATUS_LABELS, STATUS_STYLES, TYPE_LABELS, chapterLabel } from "@/lib/format";
import type { Manga } from "@/types/api";

export function MangaCard({ manga, priority = false }: { manga: Manga; priority?: boolean }) {
  const latest = manga.chapters?.length
    ? [...manga.chapters].sort((a, b) => Number(b.sortOrder) - Number(a.sortOrder))[0]
    : undefined;

  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 360, damping: 24 }}>
      <Link href={`/manga/${manga.id}`} className="group flex flex-col gap-2">
        <div className="relative">
          <Cover
            src={manga.coverImage}
            title={manga.title}
            priority={priority}
            className="aspect-[3/4] rounded-xl ring-1 ring-white/5 transition duration-300 group-hover:shadow-xl group-hover:shadow-violet-900/40 group-hover:ring-violet-500/50"
          />
          <span className="absolute left-2 top-2 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
            {TYPE_LABELS[manga.type] ?? manga.type}
          </span>
          <span
            className={`absolute bottom-2 left-2 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 backdrop-blur ${
              STATUS_STYLES[manga.status] ?? ""
            }`}
          >
            {STATUS_LABELS[manga.status] ?? manga.status}
          </span>
        </div>
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug transition-colors group-hover:text-violet-300">
            {manga.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {latest ? chapterLabel(latest.chapterNumber) : manga.author ?? "Unknown author"}
          </p>
          {(manga.tags ?? manga.genres)?.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(manga.tags ?? manga.genres ?? []).slice(0, 2).map((tag) => (
                <span
                  key={tag.id}
                  className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 ring-1 ring-white/8"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </Link>
    </motion.div>
  );
}

export function MangaGrid({ items }: { items: Manga[] }) {
  return (
    <StaggerContainer className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((manga, i) => (
        <StaggerItem key={manga.id}>
          <MangaCard manga={manga} priority={i < 6} />
        </StaggerItem>
      ))}
    </StaggerContainer>
  );
}

export function MangaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="aspect-[3/4] overflow-hidden rounded-xl">
            <Skeleton height="100%" borderRadius={12} />
          </div>
          <Skeleton width="82%" height={14} />
          <Skeleton width="52%" height={11} />
        </div>
      ))}
    </div>
  );
}
