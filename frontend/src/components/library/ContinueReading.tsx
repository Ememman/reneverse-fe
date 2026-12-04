"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { Cover } from "@/components/manga/Cover";
import { ApiNotice, SectionHeading } from "@/components/ui";
import { progressApi } from "@/lib/api/endpoints";
import { chapterLabel, timeAgo } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";

/** "Continue Reading" rail powered by `reading_progress` (one row per user + manga). */
export function ContinueReading({ variant = "rail" }: { variant?: "rail" | "list" }) {
  const { status } = useAuth();
  const { data, error, loading } = useAuthedQuery("progress:list", progressApi.list);

  if (status !== "authenticated") return null;

  const items = [...(data ?? [])].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  return (
    <section>
      {variant === "rail" ? (
        <SectionHeading title="Continue Reading" subtitle="Pick up right where you left off." />
      ) : null}

      {loading && !data ? (
        <div className={variant === "rail" ? "flex gap-4 overflow-hidden" : "grid gap-3 sm:grid-cols-2"}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`card flex gap-3 p-3 ${variant === "rail" ? "w-80 shrink-0" : ""}`}
            >
              <Skeleton width={72} height={96} borderRadius={8} />
              <div className="flex flex-1 flex-col justify-between py-1">
                <div className="space-y-1.5">
                  <Skeleton width="80%" height={16} />
                  <Skeleton width="55%" height={12} />
                </div>
                <div className="space-y-1.5">
                  <Skeleton height={6} borderRadius={999} />
                  <Skeleton width={60} height={10} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ApiNotice compact kind={error.kind} message={error.message} feature="Continue Reading" />
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-zinc-400">
          Nothing in progress yet — open any chapter and we&apos;ll remember your spot.
        </p>
      ) : (
        <div className={variant === "rail" ? "flex snap-x gap-4 overflow-x-auto pb-2" : "grid gap-3 sm:grid-cols-2"}>
          {items.map((p) => {
            const manga = p.manga;
            const chapter = p.chapter;
            const mangaId = manga?.id ?? p.mangaId;
            const chapterId = chapter?.id ?? p.chapterId;
            const href =
              mangaId && chapterId
                ? `/manga/${encodeURIComponent(mangaId)}/chapter/${encodeURIComponent(chapterId)}?page=${p.currentPage}`
                : mangaId
                  ? `/manga/${encodeURIComponent(mangaId)}`
                  : "#";
            const pct = chapter?.pageCount ? Math.min(100, Math.round((p.currentPage / chapter.pageCount) * 100)) : 0;

            return (
              <motion.div
                key={p.id}
                whileHover={{ y: -3 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className={variant === "rail" ? "w-80 shrink-0 snap-start" : ""}
              >
                <Link
                  href={href}
                  className="card group flex gap-3 p-3 transition hover:border-violet-500/50"
                >
                  <Cover
                    src={manga?.coverImage}
                    title={manga?.title ?? "Untitled"}
                    resolution={256}
                    className="h-24 w-[4.5rem] shrink-0 rounded-lg"
                    sizes="72px"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="truncate font-semibold transition-colors group-hover:text-violet-300">
                      {manga?.title ?? `Manga #${p.mangaId}`}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {chapter ? chapterLabel(chapter.chapterNumber) : `Chapter #${p.chapterId}`} · Page {p.currentPage}
                      {chapter?.pageCount ? ` / ${chapter.pageCount}` : ""}
                    </p>
                    <div className="mt-auto">
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-500">{timeAgo(p.updatedAt)}</p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}
