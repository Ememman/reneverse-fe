"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ContinueReading } from "@/components/library/ContinueReading";
import { Cover } from "@/components/manga/Cover";
import { MangaCard } from "@/components/manga/MangaCard";
import { ApiNotice, EmptyState, Spinner } from "@/components/ui";
import { bookmarksApi, historyApi } from "@/lib/api/endpoints";
import { chapterLabel, timeAgo } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { ReadingHistory } from "@/types/api";

type Tab = "bookmarks" | "continue" | "history";

const TABS: { id: Tab; label: string }[] = [
  { id: "bookmarks", label: "Bookmarks" },
  { id: "continue", label: "Continue Reading" },
  { id: "history", label: "History" },
];

export function LibraryView() {
  const [tab, setTab] = useState<Tab>("bookmarks");

  return (
    <RequireAuth feature="your library">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">My Library</h1>
          <p className="mt-1 text-sm text-zinc-400">Your bookmarks, in-progress series, and reading history.</p>
        </div>

        <div role="tablist" className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === t.id ? "bg-surface-2 text-white shadow" : "text-zinc-400 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "bookmarks" ? <BookmarksTab /> : tab === "continue" ? <ContinueReading variant="list" /> : <HistoryTab />}
      </div>
    </RequireAuth>
  );
}

function BookmarksTab() {
  const { token } = useAuth();
  const { data, error, loading, reload } = useAuthedQuery("bookmarks:list", bookmarksApi.list);
  const [removing, setRemoving] = useState<number | null>(null);

  async function remove(mangaId: number) {
    if (!token) return;
    setRemoving(mangaId);
    try {
      await bookmarksApi.remove(token, mangaId);
      reload();
    } finally {
      setRemoving(null);
    }
  }

  if (loading && !data) return <CenteredSpinner />;
  if (error) return <ApiNotice kind={error.kind} message={error.message} feature="Bookmarks" />;
  if (!data?.length)
    return (
      <EmptyState
        icon="♡"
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
              className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-1 text-xs text-pink-300 backdrop-blur hover:bg-black"
              aria-label={`Remove ${b.manga.title} from bookmarks`}
            >
              {removing === b.mangaId ? "…" : "♥ Remove"}
            </button>
          </div>
        ) : null,
      )}
    </div>
  );
}

function HistoryTab() {
  const { data, error, loading } = useAuthedQuery("history:all", (token) => historyApi.list(token));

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

  if (loading && !data) return <CenteredSpinner />;
  if (error) return <ApiNotice kind={error.kind} message={error.message} feature="Reading history" />;
  if (!groups.length) return <EmptyState icon="🕘" title="No history yet" description="Chapters you open will show up here." />;

  return (
    <div className="space-y-6">
      {groups.map(([day, rows]) => (
        <section key={day}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">{day}</h3>
          <ul className="card divide-y divide-line">
            {rows.map((h) => {
              const href =
                h.manga && h.chapter
                  ? `/manga/${h.manga.slug}/chapter/${encodeURIComponent(h.chapter.chapterNumber)}`
                  : h.manga
                    ? `/manga/${h.manga.slug}`
                    : "#";
              return (
                <li key={h.id}>
                  <Link href={href} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                    <Cover src={h.manga?.coverImage} title={h.manga?.title ?? "?"} className="h-14 w-10 shrink-0 rounded-md" sizes="40px" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{h.manga?.title ?? `Manga #${h.mangaId}`}</p>
                      <p className="text-xs text-zinc-400">
                        {h.chapter ? chapterLabel(h.chapter.chapterNumber) : `Chapter #${h.chapterId}`}
                        {h.chapter?.title ? ` — ${h.chapter.title}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      {h.isCompleted ? (
                        <span className="text-emerald-400">✓ Completed</span>
                      ) : (
                        <span className="text-amber-300">In progress</span>
                      )}
                      <p className="text-zinc-500">{timeAgo(h.lastReadAt)}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function CenteredSpinner() {
  return (
    <div className="flex justify-center py-16">
      <Spinner className="h-8 w-8" />
    </div>
  );
}
