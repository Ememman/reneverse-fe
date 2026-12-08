"use client";

import { ArrowDown, ArrowUp, Check, Heart, HeartFill, Magnifier, Play } from "@gravity-ui/icons";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ChapterFavoriteButton } from "@/components/reader/ChapterFavoriteButton";
import { ApiError } from "@/lib/api/client";
import { chapterFavoritesApi, historyApi, progressApi } from "@/lib/api/endpoints";
import { chapterLabel, formatDate, sortChapters } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { Chapter } from "@/types/api";

function chapterHref(mangaId: string, chapter: Pick<Chapter, "id">, page?: number) {
  const base = `/manga/${encodeURIComponent(mangaId)}/chapter/${encodeURIComponent(chapter.id)}`;
  return page && page > 1 ? `${base}?page=${page}` : base;
}

/** "Start reading" / "Continue Ch. X" driven by `reading_progress`. */
export function ReadActions({ mangaId, chapters }: { mangaId: string; chapters: Chapter[] }) {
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
        <Link href={chapterHref(mangaId, resumeChapter, progress.currentPage)} className="btn btn-primary !px-5 !py-3">
          <Play className="h-4 w-4" /> Continue {chapterLabel(resumeChapter.chapterNumber)}
        </Link>
      ) : (
        <Link href={chapterHref(mangaId, firstChapter)} className="btn btn-primary !px-5 !py-3">
          <Play className="h-4 w-4" /> Read first chapter
        </Link>
      )}
      {latestChapter && latestChapter.id !== firstChapter.id ? (
        <Link href={chapterHref(mangaId, latestChapter)} className="btn btn-ghost !px-5 !py-3">
          Latest: {chapterLabel(latestChapter.chapterNumber)}
        </Link>
      ) : null}
    </>
  );
}

/** Chapter list with read / completed markers and favorite chapter toggles. */
export function ChapterList({
  mangaId,
  mangaTitle = "",
  mangaCover = null,
  chapters,
}: {
  mangaId: string;
  mangaTitle?: string;
  mangaCover?: string | null;
  chapters: Chapter[];
}) {
  const { status } = useAuth();
  const [order, setOrder] = useState<"desc" | "asc">("desc");
  const [filter, setFilter] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const { data: history } = useAuthedQuery(`history:${mangaId}`, (token) => historyApi.list(token, mangaId));
  const { data: favorites, reload: reloadFavorites } = useAuthedQuery(
    `chapter-favorites:${mangaId}`,
    (token) => chapterFavoritesApi.list(token, mangaId),
  );

  const readMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const h of history ?? []) if (h.mangaId === mangaId) map.set(h.chapterId, h.isCompleted);
    return map;
  }, [history, mangaId]);

  const favoriteIds = useMemo(() => {
    const set = new Set<string>();
    for (const f of favorites ?? []) set.add(f.chapterId);
    return set;
  }, [favorites]);

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const sorted = sortChapters(chapters, order);
    return sorted.filter((c) => {
      if (favoritesOnly && !favoriteIds.has(c.id)) return false;
      if (!q) return true;
      return c.chapterNumber.toLowerCase().includes(q) || (c.title ?? "").toLowerCase().includes(q);
    });
  }, [chapters, order, filter, favoritesOnly, favoriteIds]);

  const readCount = [...readMap.values()].filter(Boolean).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Chapters</h2>
          <p className="text-sm text-zinc-400">
            {chapters.length} chapter{chapters.length === 1 ? "" : "s"}
            {status === "authenticated" && history ? ` · ${readCount} completed` : ""}
            {status === "authenticated" && favoriteIds.size > 0 ? ` · ${favoriteIds.size} favorited` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
          {status === "authenticated" ? (
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`btn cursor-pointer !py-2 ${
                favoritesOnly
                  ? "border border-pink-500/50 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25"
                  : "btn-ghost"
              }`}
            >
              {favoritesOnly ? <HeartFill className="h-3.5 w-3.5 text-pink-400" /> : <Heart className="h-3.5 w-3.5" />}
              Favorites
            </button>
          ) : null}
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
        <p className="card px-5 py-8 text-center text-sm text-zinc-400">
          {favoritesOnly ? "No favorite chapters in this series yet." : "No chapters found."}
        </p>
      ) : (
        <ul className="card max-h-[640px] divide-y divide-line overflow-y-auto">
          {visible.map((chapter) => {
            const completed = readMap.get(chapter.id);
            const started = completed !== undefined;
            return (
              <li key={chapter.id} className="flex items-center gap-2 pr-3 transition hover:bg-surface-2">
                <Link
                  href={chapterHref(mangaId, chapter)}
                  className={`flex min-w-0 flex-1 items-center justify-between gap-4 px-5 py-3.5 text-sm ${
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
                <ChapterFavoriteButton
                  chapterId={chapter.id}
                  mangaId={mangaId}
                  mangaTitle={mangaTitle}
                  mangaCover={mangaCover}
                  chapterNumber={chapter.chapterNumber}
                  chapterTitle={chapter.title}
                  variant="icon"
                  externalFavorited={favoriteIds.has(chapter.id)}
                  onChanged={() => reloadFavorites()}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
