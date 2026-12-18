import type { Chapter, ChapterNavigation, ContentRating, Manga, MangaQuery, MangaStatus, MangaType } from "@/types/api";

export const TYPE_LABELS: Record<MangaType, string> = {
  manga: "Manga",
  manhwa: "Manhwa",
  manhua: "Manhua",
  webtoon: "Webtoon",
  comic: "Western Comic",
  graphic_novel: "Graphic Novel",
  doujinshi: "Doujinshi",
  one_shot: "One-shot",
};

export const CONTENT_RATING_LABELS: Record<ContentRating, string> = {
  safe: "Safe",
  teen: "Teen",
  mature_17_plus: "Mature 17+",
  adult_18_plus: "Adult 18+",
};

export const CONTENT_RATING_STYLES: Record<ContentRating, string> = {
  safe: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  teen: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  mature_17_plus: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  adult_18_plus: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
};

export const PROVIDER_LABELS: Record<string, string> = {
  mangadex: "MangaDex",
};

export const STATUS_LABELS: Record<MangaStatus, string> = {
  ongoing: "Ongoing",
  completed: "Completed",
  hiatus: "Hiatus",
  cancelled: "Cancelled",
};

export const STATUS_STYLES: Record<MangaStatus, string> = {
  ongoing: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  completed: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  hiatus: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  cancelled: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
};

/** "Chapter 12", "Chapter 10.5", or the raw label for things like "Prologue". */
export function chapterLabel(chapterNumber: string): string {
  return /^\d+(\.\d+)?$/.test(chapterNumber.trim()) ? `Chapter ${chapterNumber}` : chapterNumber;
}

/** Ascending by the decimal `sortOrder` (falls back to numeric chapterNumber). */
export function sortChapters(chapters: Chapter[], direction: "asc" | "desc" = "asc"): Chapter[] {
  const key = (c: Chapter) => {
    const n = Number(c.sortOrder ?? c.chapterNumber);
    return Number.isFinite(n) ? n : 0;
  };
  const sorted = [...chapters].sort((a, b) => key(a) - key(b));
  return direction === "asc" ? sorted : sorted.reverse();
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

export function timeAgo(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return formatDate(iso);
}

/** Safely decodes a Next.js route param (avoids double-encoding when passed to `encodeURIComponent`). */
export function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Builds a canonical `/browse` URL, omitting default parameters. */
export function buildBrowseHref(query: MangaQuery): string {
  const params = new URLSearchParams();
  for (const key of ["search", "type", "status", "genre", "tags", "provider", "contentRating", "year", "sort", "page"] as const) {
    const value = query[key];
    if (
      value !== undefined &&
      value !== "" &&
      !(key === "page" && value === 1) &&
      !(key === "sort" && value === "latest") &&
      !(key === "provider" && value === "all")
    ) {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

/** Builds normalized navigation & chapter list props for `ChapterReader`. */
export function buildChapterReaderProps(
  manga: Manga,
  chapter: Chapter,
  chapterList: Chapter[] | null,
  nav: ChapterNavigation | null,
) {
  const ordered = sortChapters(chapterList ?? manga.chapters ?? [chapter], "asc");
  const all = ordered.map((c) => ({
    id: c.id,
    chapterNumber: c.chapterNumber,
    title: c.title,
  }));
  if (!all.some((c) => c.id === chapter.id)) {
    all.push({ id: chapter.id, chapterNumber: chapter.chapterNumber, title: chapter.title });
  }

  const index = all.findIndex((c) => c.id === chapter.id);
  const prev =
    (nav?.prevChapter ?? chapter.prevChapter) ??
    (index > 0 ? all[index - 1] : null);
  const next =
    (nav?.nextChapter ?? chapter.nextChapter) ??
    (index >= 0 && index < all.length - 1 ? all[index + 1] : null);

  return {
    manga: { id: manga.id, title: manga.title, coverImage: manga.coverImage },
    chapter,
    chapters: all,
    prev,
    next,
  };
}
