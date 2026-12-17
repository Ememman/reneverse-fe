"use client";

import {
  Comment,
  Comments,
  Magnifier,
  Pin,
  Plus,
  TrashBin,
  Xmark,
} from "@gravity-ui/icons";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { AvatarGroupHover, GooeyPlusMenu } from "@/components/HighCraftMotion";
import { ReactionBar } from "@/components/reactions/ReactionBar";
import { EmptyState, Spinner } from "@/components/ui";
import { UserAvatar } from "@/components/UserAvatar";
import { isApiError } from "@/lib/api/client";
import { discussionsApi } from "@/lib/api/endpoints";
import { timeAgo } from "@/lib/format";
import { getRealtimeSocket } from "@/lib/realtime/socket";
import {
  DISCUSSION_CATEGORIES,
  type DiscussionCategory,
  type DiscussionSort,
  type DiscussionThread,
} from "@/types/api";

const CATEGORY_LABELS: Record<DiscussionCategory, string> = {
  general: "General",
  theory: "Theory",
  recommendation: "Recommendation",
  review: "Review",
  question: "Question",
};

const CATEGORY_STYLES: Record<DiscussionCategory, string> = {
  general: "bg-zinc-500/15 text-zinc-200 ring-zinc-400/30",
  theory: "bg-violet-500/15 text-violet-200 ring-violet-400/30",
  recommendation: "bg-emerald-500/15 text-emerald-200 ring-emerald-400/30",
  review: "bg-amber-500/15 text-amber-200 ring-amber-400/30",
  question: "bg-sky-500/15 text-sky-200 ring-sky-400/30",
};

interface Props {
  mangaId?: string;
  mangaTitle?: string;
  mangaCover?: string | null;
  compact?: boolean;
}

export function DiscussionsBoard({ mangaId, mangaTitle, mangaCover, compact = false }: Props) {
  const { status, token, user, clearSession } = useAuth();
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<DiscussionCategory | "all">("all");
  const [sort, setSort] = useState<DiscussionSort>("latest");
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [newCategory, setNewCategory] = useState<DiscussionCategory>("general");
  const [tagsInput, setTagsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await discussionsApi.list({
        mangaId,
        category: category === "all" ? undefined : category,
        tag: activeTag ?? undefined,
        search: search.trim() || undefined,
        sort,
        limit: compact ? 8 : 20,
      });
      setThreads(res.data);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Could not load discussions right now.");
    } finally {
      setLoading(false);
    }
  }, [mangaId, category, activeTag, search, sort, compact]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadThreads();
    }, search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [loadThreads, search]);

  // Real-time WebSocket subscription for the discussions board
  useEffect(() => {
    const socket = getRealtimeSocket();

    const joinRoom = () => {
      socket.emit("join:discussions");
    };

    const handleCreated = (incoming: DiscussionThread) => {
      if (mangaId && incoming.mangaId !== mangaId) return;
      if (category !== "all" && incoming.category !== category) return;
      if (activeTag && !incoming.tags.includes(activeTag)) return;
      const needle = search.trim().toLowerCase();
      if (needle) {
        const haystacks = [incoming.title, incoming.body, incoming.mangaTitle ?? "", ...incoming.tags];
        if (!haystacks.some((h) => h.toLowerCase().includes(needle))) return;
      }

      setThreads((prev) => (prev.some((t) => t.id === incoming.id) ? prev : [incoming, ...prev]));
    };

    const handleDeleted = (payload: { id: string }) => {
      setThreads((prev) => prev.filter((t) => t.id !== payload.id));
    };

    const handleReacted = (payload: {
      id: string;
      likes: string[];
      likesCount: number;
      reactions: Record<string, string[]>;
    }) => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === payload.id
            ? { ...t, likes: payload.likes, likesCount: payload.likesCount, reactions: payload.reactions }
            : t,
        ),
      );
    };

    const handleReplyCreated = (payload: { threadId: string; lastActivityAt?: string }) => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === payload.threadId
            ? { ...t, replyCount: t.replyCount + 1, lastActivityAt: payload.lastActivityAt ?? t.lastActivityAt }
            : t,
        ),
      );
    };

    const handleReplyDeleted = (payload: { threadId: string }) => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === payload.threadId ? { ...t, replyCount: Math.max(0, t.replyCount - 1) } : t,
        ),
      );
    };

    socket.on("connect", joinRoom);
    socket.on("discussion:created", handleCreated);
    socket.on("discussion:deleted", handleDeleted);
    socket.on("discussion:reacted", handleReacted);
    socket.on("discussion:reply:created", handleReplyCreated);
    socket.on("discussion:reply:deleted", handleReplyDeleted);

    if (socket.connected) {
      queueMicrotask(joinRoom);
    }

    return () => {
      socket.emit("leave:discussions");
      socket.off("connect", joinRoom);
      socket.off("discussion:created", handleCreated);
      socket.off("discussion:deleted", handleDeleted);
      socket.off("discussion:reacted", handleReacted);
      socket.off("discussion:reply:created", handleReplyCreated);
      socket.off("discussion:reply:deleted", handleReplyDeleted);
    };
  }, [mangaId, category, activeTag, search]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !title.trim() || !body.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim().replace(/^#/, "").toLowerCase())
      .filter(Boolean)
      .slice(0, 5);
    try {
      const created = await discussionsApi.create(token, {
        title: title.trim(),
        body: body.trim(),
        category: newCategory,
        tags: parsedTags,
        mangaId,
        mangaTitle,
        mangaCover,
      });
      setThreads((prev) => (prev.some((t) => t.id === created.id) ? prev : [created, ...prev]));
      setTitle("");
      setBody("");
      setTagsInput("");
      setNewCategory("general");
      setComposerOpen(false);
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setError(isApiError(err) ? err.message : "Failed to create discussion.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleReaction(threadId: string, emoji: string) {
    if (!token) return;
    try {
      const res = await discussionsApi.toggleReaction(token, threadId, emoji);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? { ...t, likes: res.likes, likesCount: res.likesCount, reactions: res.reactions }
            : t,
        ),
      );
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
    }
  }

  async function handleDelete(threadId: string) {
    if (!token) return;
    try {
      await discussionsApi.remove(token, threadId);
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setError(isApiError(err) ? err.message : "Failed to delete discussion.");
    }
  }

  const currentUserId = user ? String(user.id) : null;

  // Unique active contributors for #8 Avatar group hover
  const activeContributors = Array.from(
    new Map(
      threads.map((t) => [
        t.userId,
        { id: t.userId, username: t.username, avatarUrl: t.avatarUrl },
      ]),
    ).values(),
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className={compact ? "text-xl font-bold" : "text-3xl font-black tracking-tight"}>
              {mangaId ? "Series Discussions" : "Community Discussions"}
            </h2>
            {activeContributors.length > 0 ? (
              <AvatarGroupHover users={activeContributors} max={5} />
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-zinc-400">
            {mangaId
              ? `Theories, reviews, and conversations about ${mangaTitle ?? "this series"}.`
              : "Talk theories, drop recommendations, and discuss your favorite chapters."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compact && mangaId ? (
            <Link href="/discussions" className="btn btn-ghost !px-3.5 !py-2 text-xs">
              All discussions
            </Link>
          ) : null}
          {status === "authenticated" ? (
            composerOpen ? (
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="btn btn-primary cursor-pointer !px-4 !py-2 text-xs"
              >
                <Xmark className="h-4 w-4" />
                Close
              </button>
            ) : (
              <GooeyPlusMenu
                ariaLabel="Start a new discussion"
                actions={[
                  {
                    id: "general",
                    label: "General",
                    icon: <Comments className="h-3.5 w-3.5" />,
                    onClick: () => {
                      setNewCategory("general");
                      setComposerOpen(true);
                    },
                  },
                  {
                    id: "theory",
                    label: "Theory",
                    icon: <Comment className="h-3.5 w-3.5" />,
                    onClick: () => {
                      setNewCategory("theory");
                      setComposerOpen(true);
                    },
                  },
                  {
                    id: "review",
                    label: "Review",
                    icon: <Plus className="h-3.5 w-3.5" />,
                    onClick: () => {
                      setNewCategory("review");
                      setComposerOpen(true);
                    },
                  },
                ]}
              />
            )
          ) : (
            <Link
              href={`/login?next=${encodeURIComponent(mangaId ? `/manga/${mangaId}` : "/discussions")}`}
              className="btn btn-primary !px-4 !py-2 text-xs"
            >
              Sign in to post
            </Link>
          )}
        </div>
      </div>

      {/* Composer */}
      {composerOpen && status === "authenticated" ? (
        <form onSubmit={handleCreate} className="card space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Discussion title…"
              maxLength={160}
              required
              className="input text-sm font-medium"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as DiscussionCategory)}
              className="input text-sm"
              aria-label="Category"
            >
              {DISCUSSION_CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-[#141420] text-zinc-100">
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            maxLength={4000}
            required
            placeholder="Write your thoughts, theories, or questions…"
            className="input resize-none text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Tags (comma-separated, e.g. theory, spoilers, arc)"
              className="input !w-full text-xs sm:!w-80"
            />
            <button
              type="submit"
              disabled={submitting || title.trim().length < 3 || body.trim().length < 5}
              className="btn btn-primary cursor-pointer !px-5 !py-2 text-xs"
            >
              {submitting ? <Spinner className="h-4 w-4" /> : "Publish thread"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
              category === "all"
                ? "border-violet-400 bg-violet-500/20 text-white"
                : "border-line bg-surface-2 text-zinc-400 hover:text-white"
            }`}
          >
            All
          </button>
          {DISCUSSION_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                category === c
                  ? "border-violet-400 bg-violet-500/20 text-white"
                  : "border-line bg-surface-2 text-zinc-400 hover:text-white"
              }`}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact ? (
            <div className="relative">
              <Magnifier className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads…"
                className="input !w-48 !py-1.5 !pl-8 text-xs"
                aria-label="Search discussions"
              />
            </div>
          ) : null}

          <div className="flex gap-0.5 rounded-lg border border-line bg-surface-2 p-0.5 text-xs">
            {(
              [
                ["latest", "Latest"],
                ["popular", "Popular"],
                ["most-replied", "Most replied"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setSort(value)}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition ${
                  sort === value ? "bg-violet-500/25 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTag ? (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-zinc-500">Filtered by tag:</span>
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 font-medium text-violet-200 hover:bg-violet-500/25"
          >
            #{activeTag} <Xmark className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={116} borderRadius={16} />
          ))}
        </div>
      ) : threads.length === 0 ? (
        <EmptyState
          icon={<Comments className="h-6 w-6" />}
          title="No discussions yet"
          description={
            mangaId
              ? "Start the first thread about this series."
              : "Start a thread to kick off the conversation."
          }
        />
      ) : (
        <div className="space-y-3">
          {threads.map((thread) => {
            const canDelete = currentUserId === thread.userId || user?.role === "admin";
            const cat = (thread.category as DiscussionCategory) in CATEGORY_LABELS
              ? (thread.category as DiscussionCategory)
              : "general";

            return (
              <article
                key={thread.id}
                className="card group flex flex-col gap-3 p-4 transition hover:border-violet-500/40 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {thread.isPinned ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-300">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      ) : null}
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${CATEGORY_STYLES[cat]}`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </span>
                      {!mangaId && thread.mangaId && thread.mangaTitle ? (
                        <Link
                          href={`/manga/${encodeURIComponent(thread.mangaId)}`}
                          className="truncate rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-medium text-violet-300 hover:bg-white/10"
                        >
                          {thread.mangaTitle}
                        </Link>
                      ) : null}
                      <span className="inline-flex items-center gap-1.5 text-zinc-500">
                        <UserAvatar username={thread.username} avatarUrl={thread.avatarUrl} size="xs" />
                        <span>
                          by <span className="font-medium text-zinc-300">{thread.username}</span> ·{" "}
                          {timeAgo(thread.createdAt)}
                        </span>
                      </span>
                    </div>

                    <Link
                      href={`/discussions/${encodeURIComponent(thread.id)}`}
                      className="block text-base font-bold text-zinc-100 transition group-hover:text-violet-300 sm:text-lg"
                    >
                      {thread.title}
                    </Link>

                    <p className="line-clamp-2 text-sm text-zinc-400">{thread.body}</p>
                  </div>

                  {canDelete ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(thread.id)}
                      aria-label="Delete discussion"
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <TrashBin className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {thread.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setActiveTag(tag)}
                        className="cursor-pointer rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 transition hover:border-violet-400/60 hover:text-white"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <ReactionBar
                      reactions={thread.reactions}
                      legacyLikes={thread.likes}
                      currentUserId={currentUserId}
                      disabled={!token}
                      onToggleReaction={(emoji) => handleToggleReaction(thread.id, emoji)}
                    />

                    <Link
                      href={`/discussions/${encodeURIComponent(thread.id)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-zinc-400 transition hover:bg-white/8 hover:text-white"
                    >
                      <Comment className="h-3.5 w-3.5" />
                      <span>
                        {thread.replyCount} {thread.replyCount === 1 ? "reply" : "replies"}
                      </span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
