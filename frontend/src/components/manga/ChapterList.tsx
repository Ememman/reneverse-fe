"use client";

import { ArrowDown, ArrowUp, Check, Magnifier, Play } from "@gravity-ui/icons";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError } from "@/lib/api/client";
import { historyApi, progressApi } from "@/lib/api/endpoints";
import { chapterLabel, formatDate, sortChapters } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { Chapter } from "@/types/api";

function chapterHref(slug: string, chapter: Pick<Chapter, "chapterNumber">, page?: number) {
  const base = `/manga/${slug}/chapter/${encodeURIComponent(chapter.chapterNumber)}`;
  return page && page > 1 ? `${base}?page=${page}` : base;
}

/** "Start reading" / "Continue Ch. X" driven by `reading_progress`. */
export function ReadActions({ slug, mangaId, chapters }: { slug: string; mangaId: number; chapters: Chapter[] }) {
  const { data: progress } = useAuthedQuery(`progress:${mangaId}`, (token) =>
    progressApi.get(token, mangaId).catch((e: unknown) => {
      if (e instanceof ApiError && e.kind === "not-found") return null;
      throw e;
    }),
  );

  const ordered = useMemo(() => sortChapters(chapters, "asc"), [chapters]);
  const firstChapter = ordered[0];
  const latestChapter = ordered[ordered.length - 1];
  const resumeChapter = progress ? (chapters.find((c) => c.id === progress.chapterId) ?? progress.chapter) : undefined;

  if (!firstChapter) {
    return <span className="btn btn-ghost !px-5 !py-3 opacity-60">No chapters yet</span>;
  }

  return (
    <>
      {resumeChapter && progress ? (
        <Link href={chapterHref(slug, resumeChapter, progress.currentPage)} className="btn btn-primary !px-5 !py-3">
          <Play className="h-4 w-4" /> Continue {chapterLabel(resumeChapter.chapterNumber)}
        </Link>
      ) : (
        <Link href={chapterHref(slug, firstChapter)} className="btn btn-primary !px-5 !py-3">
          <Play className="h-4 w-4" /> Read first chapter
        </Link>
      )}
      {latestChapter && latestChapter.id !== firstChapter.id ? (
        <Link href={chapterHref(slug, latestChapter)} className="btn btn-ghost !px-5 !py-3">
          Latest: {chapterLabel(latestChapter.chapterNumber)}
        </Link>
      ) : null}
    </>
  );
}

/** Chapter list with read / completed markers from `reading_history`. */
export function ChapterList({ slug, mangaId, chapters }: { slug: string; mangaId: number; chapters: Chapter[] }) {
  const { status } = useAuth();
  const [order, setOrder] = useState<"desc" | "asc">("desc");
  const [filter, setFilter] = useState("");
  const { data: history } = useAuthedQuery(`history:${mangaId}`, (token) => historyApi.list(token, mangaId));

  const readMap = useMemo(() => {
    const map = new Map<number, boolean>();
    for (const h of history ?? []) if (h.mangaId === mangaId) map.set(h.chapterId, h.isCompleted);
    return map;
  }, [history, mangaId]);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const sorted = sortChapters(chapters, order);
    return q
      ? sorted.filter((c) => c.chapterNumber.toLowerCase().includes(q) || (c.title ?? "").toLowerCase().includes(q))
      : sorted;
  }, [chapters, order, filter]);

  const readCount = [...readMap.values()].filter(Boolean).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Chapters</h2>
          <p className="text-sm text-zinc-400">
            {chapters.length} chapter{chapters.length === 1 ? "" : "s"}
            {status === "authenticated" && history ? ` · ${readCount} completed` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Magnifier className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Find chapter…"
              className="input !w-44 !py-2 !pl-8"
              aria-label="Filter chapters"
            />
          </div>
          <button
            type="button"
            onClick={() => setOrder((o) => (o === "desc" ? "asc" : "desc"))}
            className="btn btn-ghost cursor-pointer !py-2"
          >
            {order === "desc" ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
            {order === "desc" ? "Newest" : "Oldest"}
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="card px-5 py-8 text-center text-sm text-zinc-400">No chapters found.</p>
      ) : (
        <ul className="card max-h-[640px] divide-y divide-line overflow-y-auto">
          {visible.map((chapter) => {
            const completed = readMap.get(chapter.id);
            const started = completed !== undefined;
            return (
              <li key={chapter.id}>
                <Link
                  href={chapterHref(slug, chapter)}
                  className={`flex items-center justify-between gap-4 px-5 py-3.5 text-sm transition hover:bg-surface-2 ${
                    completed ? "text-zinc-500" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        completed ? "bg-zinc-600" : started ? "bg-amber-400" : "bg-violet-400"
                      }`}
                      title={completed ? "Completed" : started ? "In progress" : "Unread"}
                    />
                    <span className="font-semibold">{chapterLabel(chapter.chapterNumber)}</span>
                    {chapter.title ? <span className="truncate text-zinc-400">{chapter.title}</span> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500">
                    {completed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <Check className="h-3.5 w-3.5" /> Read
                      </span>
                    ) : null}
                    <span className="hidden sm:inline">{chapter.pageCount} pages</span>
                    <time>{formatDate(chapter.publishedAt ?? chapter.createdAt)}</time>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
