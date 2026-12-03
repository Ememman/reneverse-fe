"use client";

import { ArrowLeft, ArrowRight, BookOpen } from "@gravity-ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { SelectDropdown, type DropdownOption } from "@/components/SelectDropdown";
import { isApiError } from "@/lib/api/client";
import { historyApi, progressApi } from "@/lib/api/endpoints";
import { chapterLabel } from "@/lib/format";
import type { Chapter } from "@/types/api";

interface NavChapter {
  id: number;
  chapterNumber: string;
  title: string | null;
}

interface Props {
  manga: { id: number; slug: string; title: string };
  chapter: Chapter;
  pages: string[];
  chapters: NavChapter[]; // ascending
  prev: NavChapter | null;
  next: NavChapter | null;
}

const SAVE_DEBOUNCE_MS = 1200;

function chapterHref(slug: string, c: NavChapter) {
  return `/manga/${slug}/chapter/${encodeURIComponent(c.chapterNumber)}`;
}

/**
 * Vertical (webtoon-style) reader.
 * - Tracks the page in view and upserts `reading_progress` (debounced).
 * - Records `reading_history` on open, and marks it completed at the last page.
 * - Restores `?page=N` from Continue Reading links.
 */
export function ChapterReader({ manga, chapter, pages, chapters, prev, next }: Props) {
  const router = useRouter();
  const { token, status, clearSession } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [completed, setCompleted] = useState(false);
  const [showBars, setShowBars] = useState(true);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSaved = useRef<number>(0);
  const total = pages.length || chapter.pageCount;

  const chapterOptions = useMemo<DropdownOption[]>(
    () =>
      [...chapters].reverse().map((c) => ({
        value: c.chapterNumber,
        label: chapterLabel(c.chapterNumber),
        sublabel: c.title ?? undefined,
      })),
    [chapters],
  );

  /* ---------- restore ?page=N once on mount ---------- */
  useEffect(() => {
    const target = Number(new URLSearchParams(window.location.search).get("page"));
    if (Number.isInteger(target) && target > 1) {
      requestAnimationFrame(() => pageRefs.current[target - 1]?.scrollIntoView({ block: "start" }));
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [chapter.id]);

  /* ---------- track page in view ---------- */
  useEffect(() => {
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

  /* ---------- sync helpers ---------- */
  const handleSyncError = useEffectEvent((error: unknown) => {
    if (!isApiError(error)) return;
    if (error.kind === "unauthorized") clearSession();
    else if (error.kind === "not-implemented") setSyncNote("Progress sync is coming soon.");
    else if (error.kind === "network") setSyncNote("Offline — progress not saved.");
  });

  /* ---------- history: mark chapter as opened (don't downgrade completed) ---------- */
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    historyApi
      .list(token, manga.id)
      .then((rows) => {
        const existing = rows.find((r) => r.chapterId === chapter.id);
        if (cancelled || existing?.isCompleted) return;
        return historyApi.record(token, { mangaId: manga.id, chapterId: chapter.id, isCompleted: false });
      })
      .catch(handleSyncError);
    return () => {
      cancelled = true;
    };
  }, [token, manga.id, chapter.id]);

  /* ---------- history: completed when the end sentinel is reached ---------- */
  useEffect(() => {
    if (!token || !completed) return;
    historyApi.record(token, { mangaId: manga.id, chapterId: chapter.id, isCompleted: true }).catch(handleSyncError);
  }, [token, completed, manga.id, chapter.id]);

  /* ---------- progress: debounced upsert of current page ---------- */
  useEffect(() => {
    if (!token || currentPage === lastSaved.current) return;
    const timer = window.setTimeout(() => {
      progressApi
        .save(token, { mangaId: manga.id, chapterId: chapter.id, currentPage })
        .then(() => {
          lastSaved.current = currentPage;
        })
        .catch(handleSyncError);
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [token, currentPage, manga.id, chapter.id]);

  /* ---------- keyboard shortcuts ---------- */
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
    if (e.key === "ArrowLeft" && prev) router.push(chapterHref(manga.slug, prev));
    if (e.key === "ArrowRight" && next) router.push(chapterHref(manga.slug, next));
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
        <Link href={chapterHref(manga.slug, prev)} className="btn btn-ghost !px-3 !py-2" aria-label="Previous chapter">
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
        value={chapter.chapterNumber}
        options={chapterOptions}
        icon={<BookOpen className="h-4 w-4" />}
        onChange={(num) => router.push(`/manga/${manga.slug}/chapter/${encodeURIComponent(num)}`)}
        className="w-full max-w-xs"
      />

      {next ? (
        <Link href={chapterHref(manga.slug, next)} className="btn btn-primary !px-3 !py-2" aria-label="Next chapter">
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
            <Link href={`/manga/${manga.slug}`} className="inline-flex min-w-0 items-center gap-1.5 font-semibold hover:text-violet-300">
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

      {status === "anonymous" ? (
        <p className="mx-auto mt-4 max-w-3xl px-4 text-center text-xs text-zinc-500">
          <Link href={`/login?next=${encodeURIComponent(chapterHref(manga.slug, chapter))}`} className="text-violet-300 hover:underline">
            Sign in
          </Link>{" "}
          to save your reading progress.
        </p>
      ) : syncNote ? (
        <p className="mx-auto mt-4 max-w-3xl px-4 text-center text-xs text-zinc-500">{syncNote}</p>
      ) : null}

      {/* Pages */}
      <div className="mx-auto mt-4 flex max-w-3xl flex-col" onClick={() => setShowBars((v) => !v)}>
        {pages.length === 0 ? (
          <p className="card mx-4 px-6 py-16 text-center text-sm text-zinc-400">This chapter has no pages yet.</p>
        ) : (
          pages.map((src, i) => (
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
                src={src}
                alt={`${chapterLabel(chapter.chapterNumber)} page ${i + 1}`}
                loading={i < 3 ? "eager" : "lazy"}
                decoding="async"
                className="block w-full select-none"
                draggable={false}
              />
            </div>
          ))
        )}
        <div ref={endRef} className="h-px" />
      </div>

      {/* End of chapter */}
      <div className="mx-auto mt-8 max-w-3xl space-y-4 px-4">
        <div className="card p-5 text-center">
          <p className="text-sm text-zinc-400">You&apos;ve reached the end of</p>
          <p className="text-lg font-bold">{chapterLabel(chapter.chapterNumber)}</p>
          {next ? (
            <Link href={chapterHref(manga.slug, next)} className="btn btn-primary mt-4 !px-6 !py-3">
              Read {chapterLabel(next.chapterNumber)} <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link href={`/manga/${manga.slug}`} className="btn btn-ghost mt-4">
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
