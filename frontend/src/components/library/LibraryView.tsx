"use client";

import { Bookmark, Check, Clock, Heart, Play, TrashBin } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useMemo, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { ReaderStatsCard } from "@/components/auth/ReaderStatsCard";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ContinueReading } from "@/components/library/ContinueReading";
import { Cover } from "@/components/manga/Cover";
import { MangaCard, MangaGridSkeleton } from "@/components/manga/MangaCard";
import { FadeIn } from "@/components/Motion";
import { ApiNotice, EmptyState } from "@/components/ui";
import { bookmarksApi, chapterFavoritesApi, historyApi } from "@/lib/api/endpoints";
import { chapterLabel, timeAgo } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { ReadingHistory } from "@/types/api";

type Tab = "bookmarks" | "favorites" | "continue" | "history";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { id: "favorites", label: "Favorite Chapters", icon: Heart },
  { id: "continue", label: "Continue Reading", icon: Play },
  { id: "history", label: "History", icon: Clock },
];

export function LibraryView() {
  const [tab, setTab] = useState<Tab>("bookmarks");

  return (
    <RequireAuth feature="your library">
      <FadeIn className="space-y-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">My Library</h1>
          <p className="mt-1 text-sm text-zinc-400">Your bookmarks, favorite chapters, in-progress series, and reading history.</p>
        </div>

        <ReaderStatsCard />

        <div role="tablist" className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`relative flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                  active ? "text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="library-active-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-lg border border-white/10 bg-surface-2 shadow"
                  />
                ) : null}
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "bookmarks" ? (
              <BookmarksTab />
            ) : tab === "favorites" ? (
              <FavoriteChaptersTab />
            ) : tab === "continue" ? (
              <ContinueReading variant="list" />
            ) : (
              <HistoryTab />
            )}
          </motion.div>
        </AnimatePresence>
      </FadeIn>
    </RequireAuth>
  );
}

function BookmarksTab() {
  const { token } = useAuth();
  const { data, error, loading, reload } = useAuthedQuery("bookmarks:list", bookmarksApi.list);
  const [removing, setRemoving] = useState<string | null>(null);

  async function remove(mangaId: string) {
    if (!token) return;
    setRemoving(mangaId);
    try {
      await bookmarksApi.remove(token, mangaId);
      reload();
    } finally {
      setRemoving(null);
    }
  }

  if (loading && !data) return <MangaGridSkeleton count={6} />;
  if (error) return <ApiNotice kind={error.kind} message={error.message} feature="Bookmarks" />;
  if (!data?.length)
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" />}
        title="No bookmarks yet"
        description="Tap “Bookmark” on any series to keep it here."
        action={
          <Link href="/browse" className="btn btn-primary mt-2">
            Find something to read
          </Link>
        }
      />
    );

  const sorted = [...data].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {sorted.map((b) =>
        b.manga ? (
          <div key={b.id} className="relative">
            <MangaCard manga={b.manga} />
            <button
              type="button"
              onClick={() => remove(b.mangaId)}
              disabled={removing === b.mangaId}
              className="absolute right-2 top-2 inline-flex cursor-pointer items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-xs text-rose-300 backdrop-blur transition hover:bg-rose-600 hover:text-white"
              aria-label={`Remove ${b.manga.title} from bookmarks`}
            >
              <TrashBin className="h-3.5 w-3.5" />
              {removing === b.mangaId ? "…" : "Remove"}
            </button>
          </div>
        ) : null,
      )}
    </div>
  );
}

function FavoriteChaptersTab() {
  const { token } = useAuth();
  const { data, error, loading, reload } = useAuthedQuery("chapter-favorites:all", (authToken) =>
    chapterFavoritesApi.list(authToken),
  );
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleRemove(chapterId: string) {
    if (!token || removingId) return;
    setRemovingId(chapterId);
    try {
      await chapterFavoritesApi.remove(token, chapterId);
      reload();
    } finally {
      setRemovingId(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card flex items-center gap-3 p-3.5">
            <Skeleton width={40} height={56} borderRadius={8} />
            <div className="flex-1 space-y-1.5">
              <Skeleton width="45%" height={15} />
              <Skeleton width="30%" height={12} />
            </div>
            <Skeleton width={70} height={14} />
          </div>
        ))}
      </div>
    );
  }
  if (error) return <ApiNotice kind={error.kind} message={error.message} feature="Favorite chapters" />;
  if (!data?.length) {
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" />}
        title="No favorite chapters yet"
        description="Tap the heart icon on any chapter in the reader or chapter list to save your favorite moments here."
        action={
          <Link href="/browse" className="btn btn-primary mt-2">
            Explore series
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-400">
        {data.length} favorite chapter{data.length === 1 ? "" : "s"}
      </p>
      <ul className="card divide-y divide-line">
        {data.map((fav) => (
          <li key={fav.id} className="flex items-center gap-2 pr-3 transition hover:bg-surface-2">
            <Link
              href={`/manga/${encodeURIComponent(fav.mangaId)}/chapter/${encodeURIComponent(fav.chapterId)}`}
              className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3"
            >
              <Cover
                src={fav.manga.coverImage}
                title={fav.manga.title}
                resolution={256}
                className="h-14 w-10 shrink-0 rounded-md"
                sizes="40px"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-zinc-100">{fav.manga.title}</p>
                <p className="truncate text-xs text-zinc-400">
                  {chapterLabel(fav.chapter.chapterNumber)}
                  {fav.chapter.title ? ` — ${fav.chapter.title}` : ""}
                </p>
              </div>
              <span className="shrink-0 text-xs text-zinc-500">Saved {timeAgo(fav.createdAt)}</span>
            </Link>
            <button
              type="button"
              onClick={() => handleRemove(fav.chapterId)}
              disabled={removingId === fav.chapterId}
              aria-label="Remove chapter from favorites"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
            >
              <TrashBin className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HistoryTab() {
  const { token } = useAuth();
  const { data, error, loading, reload } = useAuthedQuery("history:all", (authToken) => historyApi.list(authToken));
  const [clearing, setClearing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleClearAll() {
    if (!token || clearing) return;
    setClearing(true);
    try {
      await historyApi.clear(token);
      reload();
    } finally {
      setClearing(false);
    }
  }

  async function handleRemoveOne(chapterId: string) {
    if (!token || removingId) return;
    setRemovingId(chapterId);
    try {
      await historyApi.remove(token, chapterId);
      reload();
    } finally {
      setRemovingId(null);
    }
  }

  const groups = useMemo(() => {
    const sorted = [...(data ?? [])].sort(
      (a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime(),
    );
    const byDay = new Map<string, ReadingHistory[]>();
    for (const h of sorted) {
      const day = new Date(h.lastReadAt).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
      byDay.set(day, [...(byDay.get(day) ?? []), h]);
    }
    return [...byDay.entries()];
  }, [data]);

  if (loading && !data) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card flex items-center gap-3 p-3.5">
            <Skeleton width={40} height={56} borderRadius={8} />
            <div className="flex-1 space-y-1.5">
              <Skeleton width="45%" height={15} />
              <Skeleton width="30%" height={12} />
            </div>
            <Skeleton width={80} height={14} />
          </div>
        ))}
      </div>
    );
  }
  if (error) return <ApiNotice kind={error.kind} message={error.message} feature="Reading history" />;
  if (!groups.length)
    return <EmptyState icon={<Clock className="h-6 w-6" />} title="No history yet" description="Chapters you open will show up here." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-zinc-400">
          {data?.length ?? 0} chapter{data?.length === 1 ? "" : "s"} in history
        </p>
        <button
          type="button"
          onClick={handleClearAll}
          disabled={clearing}
          className="btn btn-ghost cursor-pointer !px-3 !py-1.5 text-xs text-rose-300 hover:!border-rose-500/40 hover:!bg-rose-500/10"
        >
          <TrashBin className="h-3.5 w-3.5" />
          {clearing ? "Clearing…" : "Clear history"}
        </button>
      </div>
      {groups.map(([day, rows]) => (
        <section key={day}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">{day}</h3>
          <ul className="card divide-y divide-line">
            {rows.map((h) => {
              const mangaId = h.manga?.id ?? h.mangaId;
              const chapterId = h.chapter?.id ?? h.chapterId;
              const href =
                mangaId && chapterId
                  ? `/manga/${encodeURIComponent(mangaId)}/chapter/${encodeURIComponent(chapterId)}`
                  : mangaId
                    ? `/manga/${encodeURIComponent(mangaId)}`
                    : "#";
              return (
                <li key={h.id} className="flex items-center gap-2 pr-3 transition hover:bg-surface-2">
                  <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
                    <Cover src={h.manga?.coverImage} title={h.manga?.title ?? "?"} resolution={256} className="h-14 w-10 shrink-0 rounded-md" sizes="40px" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{h.manga?.title ?? `Manga #${h.mangaId}`}</p>
                      <p className="text-xs text-zinc-400">
                        {h.chapter ? chapterLabel(h.chapter.chapterNumber) : `Chapter #${h.chapterId}`}
                        {h.chapter?.title ? ` — ${h.chapter.title}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      {h.isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <Check className="h-3.5 w-3.5" /> Completed
                        </span>
                      ) : (
                        <span className="text-amber-300">In progress</span>
                      )}
                      <p className="text-zinc-500">{timeAgo(h.lastReadAt)}</p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemoveOne(chapterId)}
                    disabled={removingId === chapterId}
                    aria-label="Remove from history"
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                  >
                    <TrashBin className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
