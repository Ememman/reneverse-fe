"use client";

import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, LayoutRows, Moon, Sliders, Square, Sun, TriangleExclamation } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { ChapterComments } from "@/components/reader/ChapterComments";
import { ChapterFavoriteButton } from "@/components/reader/ChapterFavoriteButton";
import { SelectDropdown, type DropdownOption } from "@/components/SelectDropdown";
import { ApiNotice } from "@/components/ui";
import { ApiError, isApiError, resolveImageUrl } from "@/lib/api/client";
import { mangaApi, progressApi, type ChapterPagesResult } from "@/lib/api/endpoints";
import { chapterLabel } from "@/lib/format";
import type { Chapter } from "@/types/api";

interface NavChapter {
  id: string;
  chapterNumber: string;
  title: string | null;
}

interface Props {
  manga: { id: string; title: string; coverImage?: string | null };
  chapter: Chapter;
  chapters: NavChapter[]; // ascending
  prev: NavChapter | null;
  next: NavChapter | null;
}

type ReaderWidth = "compact" | "standard" | "wide";
type ReadingMode = "webtoon" | "paged";
type DimLevel = 100 | 85 | 70;

const DIM_CLASSES: Record<DimLevel, string> = {
  100: "brightness-100",
  85: "brightness-[0.85]",
  70: "brightness-[0.7]",
};

const WIDTH_CLASSES: Record<ReaderWidth, string> = {
  compact: "max-w-xl",
  standard: "max-w-3xl",
  wide: "max-w-5xl",
};

const WIDTH_OPTIONS: DropdownOption[] = [
  { value: "compact", label: "Compact" },
  { value: "standard", label: "Standard" },
  { value: "wide", label: "Wide" },
];

const WIDTH_STORAGE_KEY = "reneverse.reader.width";
const SAVE_DEBOUNCE_MS = 1200;

const widthListeners = new Set<() => void>();
function subscribeWidth(listener: () => void) {
  widthListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === WIDTH_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    widthListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
function getWidthSnapshot(): ReaderWidth {
  try {
    const saved = window.localStorage.getItem(WIDTH_STORAGE_KEY) as ReaderWidth | null;
    if (saved && saved in WIDTH_CLASSES) return saved;
  } catch {
    /* ignore */
  }
  return "standard";
}
function getWidthServerSnapshot(): ReaderWidth {
  return "standard";
}

function chapterHref(mangaId: string, c: Pick<NavChapter, "id">) {
  return `/manga/${encodeURIComponent(mangaId)}/chapter/${encodeURIComponent(c.id)}`;
}

/**
 * Vertical (webtoon-style) reader — open to guests and signed-in readers alike.
 * - Fetches page URLs from `GET /api/chapters/:id/pages` (passing JWT when signed in).
 * - When signed in, tracks the page in view and upserts `PUT /api/progress`.
 * - Supports customizable reading width, image retry, keyboard navigation, and back-to-top.
 */
export function ChapterReader({ manga, chapter, chapters, prev, next }: Props) {
  const router = useRouter();
  const { token, status, clearSession } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [completed, setCompleted] = useState(false);
  const [showBars, setShowBars] = useState(true);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const width = useSyncExternalStore(subscribeWidth, getWidthSnapshot, getWidthServerSnapshot);
  const [mode, setMode] = useState<ReadingMode>("webtoon");
  const [dim, setDim] = useState<DimLevel>(100);
  const [failedPages, setFailedPages] = useState<Record<number, number>>({});
  const [pagesState, setPagesState] = useState<{
    chapterId: string;
    data?: ChapterPagesResult;
    error?: ApiError;
  } | null>(null);

  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSaved = useRef<number>(0);

  function updateWidth(nextWidth: string) {
    if (!(nextWidth in WIDTH_CLASSES)) return;
    try {
      window.localStorage.setItem(WIDTH_STORAGE_KEY, nextWidth);
    } catch {
      /* ignore */
    }
    for (const listener of widthListeners) listener();
  }

  // Fetch chapter pages for everyone (guests + signed-in users)
  useEffect(() => {
    if (status === "loading") return;
    let cancelled = false;
    mangaApi.chapterPages(chapter.id, token).then(
      (data) => {
        if (!cancelled) setPagesState({ chapterId: chapter.id, data });
      },
      (err: unknown) => {
        if (cancelled) return;
        const apiError = isApiError(err) ? err : new ApiError(500, "server", [String(err)]);
        if (apiError.kind === "unauthorized" && token) clearSession();
        setPagesState({ chapterId: chapter.id, error: apiError });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [chapter.id, token, status, clearSession]);

  const settled = pagesState !== null && pagesState.chapterId === chapter.id;
  const pagesLoading = status === "loading" || !settled;
  const pagesError = settled ? pagesState.error : undefined;
  const rawPages = pagesState?.data?.pages ?? chapter.pages;
  const pages = Array.isArray(rawPages) ? rawPages : [];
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

  /* ---------- show floating back-to-top button on scroll ---------- */
  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  /* ---------- progress + history: debounced PUT /api/progress (signed-in users) ---------- */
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
    if (mode === "paged" && pages.length > 0) {
      if (e.key === "ArrowLeft") {
        if (currentPage > 1) setCurrentPage((p) => p - 1);
        else if (prev) router.push(chapterHref(manga.id, prev));
      }
      if (e.key === "ArrowRight") {
        if (currentPage < pages.length) {
          const nextPage = currentPage + 1;
          setCurrentPage(nextPage);
          if (nextPage >= pages.length) setCompleted(true);
        } else if (next) {
          router.push(chapterHref(manga.id, next));
        }
      }
      return;
    }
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

      <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
        <SelectDropdown
          ariaLabel={`Select chapter (${position})`}
          value={chapter.id}
          options={chapterOptions}
          icon={<BookOpen className="h-4 w-4" />}
          onChange={(nextChapterId) => router.push(chapterHref(manga.id, { id: nextChapterId }))}
          className="w-full max-w-xs"
        />
        {position === "top" ? (
          <>
            <SelectDropdown
              ariaLabel="Reader width"
              value={width}
              options={WIDTH_OPTIONS}
              icon={<Sliders className="h-4 w-4" />}
              onChange={updateWidth}
              align="right"
              className="hidden w-36 sm:block"
            />
            <button
              type="button"
              onClick={() => setMode((m) => (m === "webtoon" ? "paged" : "webtoon"))}
              title={mode === "webtoon" ? "Switch to Paged mode" : "Switch to Webtoon scroll"}
              aria-label={mode === "webtoon" ? "Switch to Paged mode" : "Switch to Webtoon scroll"}
              className="btn btn-ghost hidden cursor-pointer !px-2.5 !py-2 sm:inline-flex"
            >
              {mode === "webtoon" ? <LayoutRows className="h-4 w-4" /> : <Square className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setDim((d) => (d === 100 ? 85 : d === 85 ? 70 : 100))}
              title={`Brightness: ${dim}%`}
              aria-label={`Reader brightness ${dim}%`}
              className="btn btn-ghost hidden cursor-pointer !px-2.5 !py-2 sm:inline-flex"
            >
              {dim === 100 ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-violet-300" />}
            </button>
            <ChapterFavoriteButton
              chapterId={chapter.id}
              mangaId={manga.id}
              mangaTitle={manga.title}
              mangaCover={manga.coverImage}
              chapterNumber={chapter.chapterNumber}
              chapterTitle={chapter.title}
              variant="icon"
            />
          </>
        ) : null}
      </div>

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
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <Link
              href={`/manga/${encodeURIComponent(manga.id)}`}
              className="inline-flex min-w-0 items-center gap-1.5 font-semibold hover:text-violet-300"
            >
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
          <motion.div
            className="h-full bg-gradient-to-r from-violet-500 to-pink-500"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          />
        </div>
      </div>

      {chapter.title ? (
        <h1 className="mx-auto max-w-3xl px-4 pb-2 pt-6 text-center text-lg font-bold text-zinc-300">{chapter.title}</h1>
      ) : null}

      {status === "anonymous" ? (
        <p className="mx-auto mt-3 max-w-3xl px-4 text-center text-xs text-zinc-500">
          Reading as guest ·{" "}
          <Link href={`/login?next=${encodeURIComponent(chapterHref(manga.id, chapter))}`} className="text-violet-300 hover:underline">
            Sign in
          </Link>{" "}
          to sync reading progress across devices.
        </p>
      ) : syncNote ? (
        <p className="mx-auto mt-3 max-w-3xl px-4 text-center text-xs text-zinc-500">{syncNote}</p>
      ) : null}

      {/* Pages */}
      <div className={`mx-auto mt-4 flex flex-col px-4 transition-[max-width] duration-300 sm:px-0 ${WIDTH_CLASSES[width]}`}>
        {pagesLoading && pages.length === 0 ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={440} borderRadius={12} />
            ))}
          </div>
        ) : pagesError && pages.length === 0 ? (
          <ApiNotice kind={pagesError.kind} message={pagesError.message} feature="Chapter pages" />
        ) : pages.length === 0 ? (
          <p className="card px-6 py-16 text-center text-sm text-zinc-400">This chapter has no pages yet.</p>
        ) : mode === "paged" ? (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-xl bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveImageUrl(pages[currentPage - 1]) ?? pages[currentPage - 1]}
                alt={`${chapterLabel(chapter.chapterNumber)} page ${currentPage}`}
                className={`mx-auto block max-h-[85vh] w-auto select-none object-contain transition ${DIM_CLASSES[dim]}`}
                draggable={false}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="btn btn-ghost cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Prev page
              </button>
              <span className="text-xs font-medium text-zinc-400">
                Page {currentPage} of {pages.length}
              </span>
              <button
                type="button"
                disabled={currentPage >= pages.length}
                onClick={() => {
                  const nextP = Math.min(pages.length, currentPage + 1);
                  setCurrentPage(nextP);
                  if (nextP >= pages.length) setCompleted(true);
                }}
                className="btn btn-primary cursor-pointer"
              >
                Next page <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className={`flex flex-col transition ${DIM_CLASSES[dim]}`} onClick={() => setShowBars((v) => !v)}>
            {pages.map((src, i) => {
              const retries = failedPages[i] ?? 0;
              const isFailed = retries < 0;
              const imgSrc = resolveImageUrl(src) ?? src;
              return (
                <div
                  key={`${chapter.id}-${i}`}
                  data-page={i + 1}
                  ref={(el) => {
                    pageRefs.current[i] = el;
                  }}
                  className="relative min-h-[40vh] bg-surface"
                >
                  {isFailed ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex min-h-[40vh] flex-col items-center justify-center gap-3 border-y border-line/60 px-4 py-12 text-center"
                    >
                      <TriangleExclamation className="h-6 w-6 text-amber-400" />
                      <p className="text-sm text-zinc-400">Failed to load page {i + 1}.</p>
                      <button
                        type="button"
                        onClick={() => setFailedPages((prev) => ({ ...prev, [i]: Math.abs(prev[i] ?? 0) + 1 }))}
                        className="btn btn-ghost cursor-pointer !py-1.5 text-xs"
                      >
                        Retry page
                      </button>
                    </div>
                  ) : (
                    /* Webtoon strips have unknown dimensions, so a plain <img> is the right tool here. */
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={retries}
                      src={imgSrc}
                      alt={`${chapterLabel(chapter.chapterNumber)} page ${i + 1}`}
                      loading={i < 3 ? "eager" : "lazy"}
                      decoding="async"
                      onError={() =>
                        setFailedPages((prev) => ({ ...prev, [i]: -(Math.abs(prev[i] ?? 0) + 1) }))
                      }
                      className="block w-full select-none"
                      draggable={false}
                    />
                  )}
                </div>
              );
            })}
            <div ref={endRef} className="h-px" />
          </div>
        )}
      </div>

      {/* End of chapter */}
      <div className="mx-auto mt-8 max-w-3xl space-y-6 px-4">
        <div className="card p-5 text-center">
          <p className="text-sm text-zinc-400">You&apos;ve reached the end of</p>
          <p className="text-lg font-bold">{chapterLabel(chapter.chapterNumber)}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {next ? (
              <Link href={chapterHref(manga.id, next)} className="btn btn-primary !px-6 !py-3">
                Read {chapterLabel(next.chapterNumber)} <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link href={`/manga/${encodeURIComponent(manga.id)}`} className="btn btn-ghost">
                You&apos;re all caught up — back to series
              </Link>
            )}
            <ChapterFavoriteButton
              chapterId={chapter.id}
              mangaId={manga.id}
              mangaTitle={manga.title}
              mangaCover={manga.coverImage}
              chapterNumber={chapter.chapterNumber}
              chapterTitle={chapter.title}
            />
          </div>
        </div>
        {navBar("bottom")}
        <p className="text-center text-xs text-zinc-600">
          Tip: use ← / → keys to switch chapters. Tap pages to hide the toolbar.
        </p>

        <ChapterComments chapterId={chapter.id} mangaId={manga.id} />
      </div>

      {/* Floating back-to-top button */}
      <AnimatePresence>
        {showTopBtn ? (
          <motion.button
            type="button"
            aria-label="Back to top"
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-[5.5rem] right-6 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface/90 text-zinc-200 shadow-xl shadow-black/50 backdrop-blur-lg transition hover:border-violet-500/60 hover:text-white"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
