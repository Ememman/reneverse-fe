"use client";

import { ArrowLeft, ArrowRight, BookOpen, Lock } from "@gravity-ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { SelectDropdown, type DropdownOption } from "@/components/SelectDropdown";
import { ApiNotice, EmptyState } from "@/components/ui";
import { isApiError, resolveImageUrl } from "@/lib/api/client";
import { mangaApi, progressApi } from "@/lib/api/endpoints";
import { chapterLabel } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { Chapter } from "@/types/api";

interface NavChapter {
  id: string;
  chapterNumber: string;
  title: string | null;
}

interface Props {
  manga: { id: string; title: string };
  chapter: Chapter;
  chapters: NavChapter[]; // ascending
  prev: NavChapter | null;
  next: NavChapter | null;
}

const SAVE_DEBOUNCE_MS = 1200;

function chapterHref(mangaId: string, c: Pick<NavChapter, "id">) {
  return `/manga/${encodeURIComponent(mangaId)}/chapter/${encodeURIComponent(c.id)}`;
}

/**
 * Vertical (webtoon-style) reader.
 * - Fetches protected page URLs from `GET /api/chapters/:id/pages` (requires JWT).
 * - Tracks the page in view and upserts `PUT /api/progress` (which also updates `reading_history`).
 * - Restores `?page=N` from Continue Reading links.
 */
export function ChapterReader({ manga, chapter, chapters, prev, next }: Props) {
  const router = useRouter();
  const { token, status, clearSession } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [completed, setCompleted] = useState(false);
  const [showBars, setShowBars] = useState(true);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSaved = useRef<number>(0);

  const pagesQuery = useAuthedQuery(`chapter-pages:${chapter.id}`, (authToken) =>
    mangaApi.chapterPages(chapter.id, authToken),
  );

  const pages = Array.isArray(pagesQuery.data?.pages) ? pagesQuery.data.pages : [];
  const total = pages.length || chapter.pageCount;

  const chapterOptions = useMemo<DropdownOption[]>(
    () =>
      [...chapters].reverse().map((c) => ({
        value: c.id,
        label: chapterLabel(c.chapterNumber),
        sublabel: c.title ?? undefined,
      })),
    [chapters],
  );

  /* ---------- restore ?page=N once pages are rendered ---------- */
  useEffect(() => {
    if (!pages.length) return;
    const target = Number(new URLSearchParams(window.location.search).get("page"));
    if (Number.isInteger(target) && target > 1) {
      requestAnimationFrame(() => pageRefs.current[target - 1]?.scrollIntoView({ block: "start" }));
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [chapter.id, pages.length]);

  /* ---------- track page in view ---------- */
  useEffect(() => {
    if (!pages.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.page);
            if (idx) setCurrentPage(idx);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    pageRefs.current.forEach((el) => el && observer.observe(el));

    const endObserver = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setCompleted(true);
    });
    if (endRef.current) endObserver.observe(endRef.current);

    return () => {
      observer.disconnect();
      endObserver.disconnect();
    };
  }, [pages.length, chapter.id]);

  /* ---------- sync error helper ---------- */
  const handleSyncError = useEffectEvent((error: unknown) => {
    if (!isApiError(error)) return;
    if (error.kind === "unauthorized") clearSession();
    else if (error.kind === "network") setSyncNote("Offline — progress not saved.");
  });

  /* ---------- progress + history: debounced PUT /api/progress ---------- */
  useEffect(() => {
    if (!token || !pages.length) return;
    if (!completed && currentPage === lastSaved.current) return;
    const clampedPage = Math.max(1, Math.min(currentPage, total || currentPage));
    const timer = window.setTimeout(() => {
      progressApi
        .save(token, { chapterId: chapter.id, currentPage: clampedPage, isCompleted: completed || undefined })
        .then(() => {
          lastSaved.current = clampedPage;
        })
        .catch(handleSyncError);
    }, completed ? 200 : SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [token, currentPage, completed, chapter.id, pages.length, total]);

  /* ---------- keyboard shortcuts ---------- */
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
    if (e.key === "ArrowLeft" && prev) router.push(chapterHref(manga.id, prev));
    if (e.key === "ArrowRight" && next) router.push(chapterHref(manga.id, next));
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const progressPct = total ? Math.round((currentPage / total) * 100) : 0;

  const navBar = (position: "top" | "bottom") => (
    <div className="flex items-center justify-between gap-2">
      {prev ? (
        <Link href={chapterHref(manga.id, prev)} className="btn btn-ghost !px-3 !py-2" aria-label="Previous chapter">
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Prev</span>
        </Link>
      ) : (
        <span className="btn btn-ghost pointer-events-none !px-3 !py-2 opacity-40">
          <ArrowLeft className="h-4 w-4" />
        </span>
      )}

      <SelectDropdown
        ariaLabel={`Select chapter (${position})`}
        value={chapter.id}
        options={chapterOptions}
        icon={<BookOpen className="h-4 w-4" />}
        onChange={(nextChapterId) => router.push(chapterHref(manga.id, { id: nextChapterId }))}
        className="w-full max-w-xs"
      />

      {next ? (
        <Link href={chapterHref(manga.id, next)} className="btn btn-primary !px-3 !py-2" aria-label="Next chapter">
          <span className="hidden sm:inline">Next</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className="btn btn-ghost pointer-events-none !px-3 !py-2 opacity-40">
          <ArrowRight className="h-4 w-4" />
        </span>
      )}
    </div>
  );

  return (
    <div className="-mx-4 sm:-mx-6">
      {/* Sticky reader header */}
      <div
        className={`sticky top-16 z-20 border-b border-line bg-background/90 backdrop-blur-xl transition-transform duration-300 ${
          showBars ? "translate-y-0" : "-translate-y-[200%]"
        }`}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <Link href={`/manga/${encodeURIComponent(manga.id)}`} className="inline-flex min-w-0 items-center gap-1.5 font-semibold hover:text-violet-300">
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="truncate">{manga.title}</span>
            </Link>
            <span className="shrink-0 text-xs text-zinc-400">
              {chapterLabel(chapter.chapterNumber)} · {currentPage}/{total}
            </span>
          </div>
          {navBar("top")}
        </div>
        <div className="h-0.5 bg-white/5">
          <div className="h-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {chapter.title ? (
        <h1 className="mx-auto max-w-3xl px-4 pb-2 pt-6 text-center text-lg font-bold text-zinc-300">{chapter.title}</h1>
      ) : null}

      {syncNote ? (
        <p className="mx-auto mt-4 max-w-3xl px-4 text-center text-xs text-zinc-500">{syncNote}</p>
      ) : null}

      {/* Pages */}
      <div className="mx-auto mt-4 flex max-w-3xl flex-col px-4 sm:px-0">
        {status === "anonymous" ? (
          <EmptyState
            icon={<Lock className="h-6 w-6" />}
            title="Sign in to read this chapter"
            description="Create a free account or sign in to view chapter pages and sync your reading progress."
            action={
              <div className="mt-2 flex gap-2">
                <Link
                  href={`/login?next=${encodeURIComponent(chapterHref(manga.id, chapter))}`}
                  className="btn btn-primary"
                >
                  Sign in
                </Link>
                <Link
                  href={`/register?next=${encodeURIComponent(chapterHref(manga.id, chapter))}`}
                  className="btn btn-ghost"
                >
                  Create account
                </Link>
              </div>
            }
          />
        ) : pagesQuery.loading && !pagesQuery.data ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={440} borderRadius={12} />
            ))}
          </div>
        ) : pagesQuery.error ? (
          <ApiNotice kind={pagesQuery.error.kind} message={pagesQuery.error.message} feature="Chapter pages" />
        ) : pages.length === 0 ? (
          <p className="card px-6 py-16 text-center text-sm text-zinc-400">This chapter has no pages yet.</p>
        ) : (
          <div className="flex flex-col" onClick={() => setShowBars((v) => !v)}>
            {pages.map((src, i) => (
              <div
                key={`${chapter.id}-${i}`}
                data-page={i + 1}
                ref={(el) => {
                  pageRefs.current[i] = el;
                }}
                className="relative min-h-[40vh] bg-surface"
              >
                {/* Webtoon strips have unknown dimensions, so a plain <img> is the right tool here. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveImageUrl(src) ?? src}
                  alt={`${chapterLabel(chapter.chapterNumber)} page ${i + 1}`}
                  loading={i < 3 ? "eager" : "lazy"}
                  decoding="async"
                  className="block w-full select-none"
                  draggable={false}
                />
              </div>
            ))}
            <div ref={endRef} className="h-px" />
          </div>
        )}
      </div>

      {/* End of chapter */}
      <div className="mx-auto mt-8 max-w-3xl space-y-4 px-4">
        <div className="card p-5 text-center">
          <p className="text-sm text-zinc-400">You&apos;ve reached the end of</p>
          <p className="text-lg font-bold">{chapterLabel(chapter.chapterNumber)}</p>
          {next ? (
            <Link href={chapterHref(manga.id, next)} className="btn btn-primary mt-4 !px-6 !py-3">
              Read {chapterLabel(next.chapterNumber)} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link href={`/manga/${encodeURIComponent(manga.id)}`} className="btn btn-ghost mt-4">
              You&apos;re all caught up — back to series
            </Link>
          )}
        </div>
        {navBar("bottom")}
        <p className="text-center text-xs text-zinc-600">
          Tip: use ← / → keys to switch chapters. Tap pages to hide the toolbar.
        </p>
      </div>
    </div>
  );
}
