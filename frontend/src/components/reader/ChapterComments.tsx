"use client";

import {
  Comment,
  Pencil,
  TrashBin,
  TriangleExclamation,
} from "@gravity-ui/icons";
import Link from "next/link";
import { useEffect, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { ReactionBar } from "@/components/reactions/ReactionBar";
import { Spinner } from "@/components/ui";
import { isApiError } from "@/lib/api/client";
import { chapterCommentsApi } from "@/lib/api/endpoints";
import { timeAgo } from "@/lib/format";
import { getRealtimeSocket } from "@/lib/realtime/socket";
import type { ChapterComment } from "@/types/api";

interface Props {
  chapterId: string;
  mangaId: string;
}

type SortMode = "newest" | "top" | "oldest";

export function ChapterComments({ chapterId, mangaId }: Props) {
  const { status, token, user, clearSession } = useAuth();
  const [sort, setSort] = useState<SortMode>("newest");
  const [fetchedKey, setFetchedKey] = useState<string | null>(null);
  const [comments, setComments] = useState<ChapterComment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replySpoiler, setReplySpoiler] = useState(false);
  const [replySubmitting, setReplySubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [live, setLive] = useState(false);

  const queryKey = `${chapterId}:${sort}`;
  const loading = fetchedKey !== queryKey;

  useEffect(() => {
    let cancelled = false;
    chapterCommentsApi.list(chapterId, { sort, limit: 30 }).then(
      (res) => {
        if (cancelled) return;
        setComments(res.data);
        setTotalCount(res.totalCount);
        setError(null);
        setFetchedKey(queryKey);
      },
      (err: unknown) => {
        if (cancelled) return;
        setError(isApiError(err) ? err.message : "Could not load comments right now.");
        setFetchedKey(queryKey);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [chapterId, sort, queryKey]);

  // Real-time WebSocket subscription for chapter comments & replies
  useEffect(() => {
    const socket = getRealtimeSocket();

    const joinRoom = () => {
      socket.emit("join:chapter", { chapterId });
      setLive(true);
    };

    const handleDisconnect = () => setLive(false);

    const handleCreated = (incoming: ChapterComment) => {
      if (incoming.chapterId !== chapterId) return;

      if (incoming.parentId) {
        let added = false;
        setComments((prev) =>
          prev.map((c) => {
            if (c.id !== incoming.parentId) return c;
            const existing = c.replies ?? [];
            if (existing.some((r) => r.id === incoming.id)) return c;
            added = true;
            return { ...c, replies: [...existing, incoming] };
          }),
        );
        if (added) setTotalCount((n) => n + 1);
        return;
      }

      let added = false;
      setComments((prev) => {
        if (prev.some((c) => c.id === incoming.id)) return prev;
        added = true;
        const normalized = { ...incoming, replies: incoming.replies ?? [] };
        return sort === "oldest" ? [...prev, normalized] : [normalized, ...prev];
      });
      if (added) setTotalCount((n) => n + 1);
    };

    const handleUpdated = (updated: ChapterComment) => {
      if (updated.chapterId !== chapterId) return;
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === updated.id) {
            return { ...c, content: updated.content, isSpoiler: updated.isSpoiler, updatedAt: updated.updatedAt };
          }
          return {
            ...c,
            replies: c.replies?.map((r) =>
              r.id === updated.id
                ? { ...r, content: updated.content, isSpoiler: updated.isSpoiler, updatedAt: updated.updatedAt }
                : r,
            ),
          };
        }),
      );
    };

    const handleDeleted = (payload: { id: string; chapterId: string; parentId: string | null }) => {
      if (payload.chapterId !== chapterId) return;
      let removedCount = 0;

      if (payload.parentId) {
        setComments((prev) =>
          prev.map((c) => {
            if (c.id !== payload.parentId) return c;
            const existing = c.replies ?? [];
            if (!existing.some((r) => r.id === payload.id)) return c;
            removedCount = 1;
            return { ...c, replies: existing.filter((r) => r.id !== payload.id) };
          }),
        );
      } else {
        setComments((prev) => {
          const target = prev.find((c) => c.id === payload.id);
          if (!target) return prev;
          removedCount = 1 + (target.replies?.length ?? 0);
          return prev.filter((c) => c.id !== payload.id);
        });
      }

      if (removedCount > 0) {
        setTotalCount((n) => Math.max(0, n - removedCount));
      }
    };

    const handleReacted = (payload: {
      id: string;
      chapterId: string;
      likes: string[];
      likesCount: number;
      reactions: Record<string, string[]>;
    }) => {
      if (payload.chapterId !== chapterId) return;
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === payload.id) {
            return { ...c, likes: payload.likes, likesCount: payload.likesCount, reactions: payload.reactions };
          }
          return {
            ...c,
            replies: c.replies?.map((r) =>
              r.id === payload.id
                ? { ...r, likes: payload.likes, likesCount: payload.likesCount, reactions: payload.reactions }
                : r,
            ),
          };
        }),
      );
    };

    socket.on("connect", joinRoom);
    socket.on("disconnect", handleDisconnect);
    socket.on("chapter:comment:created", handleCreated);
    socket.on("chapter:comment:updated", handleUpdated);
    socket.on("chapter:comment:deleted", handleDeleted);
    socket.on("chapter:comment:reacted", handleReacted);

    if (socket.connected) {
      queueMicrotask(joinRoom);
    }

    return () => {
      socket.emit("leave:chapter", { chapterId });
      socket.off("connect", joinRoom);
      socket.off("disconnect", handleDisconnect);
      socket.off("chapter:comment:created", handleCreated);
      socket.off("chapter:comment:updated", handleUpdated);
      socket.off("chapter:comment:deleted", handleDeleted);
      socket.off("chapter:comment:reacted", handleReacted);
    };
  }, [chapterId, sort]);

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !draft.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await chapterCommentsApi.create(token, chapterId, {
        mangaId,
        content: draft.trim(),
        isSpoiler,
      });
      setComments((prev) => {
        if (prev.some((c) => c.id === created.id)) return prev;
        setTotalCount((n) => n + 1);
        return sort === "oldest" ? [...prev, created] : [created, ...prev];
      });
      setDraft("");
      setIsSpoiler(false);
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setError(isApiError(err) ? err.message : "Failed to post comment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReply(parentId: string) {
    if (!token || !replyDraft.trim() || replySubmitting) return;
    setReplySubmitting(true);
    setError(null);
    try {
      const created = await chapterCommentsApi.create(token, chapterId, {
        mangaId,
        content: replyDraft.trim(),
        parentId,
        isSpoiler: replySpoiler,
      });
      setComments((prev) =>
        prev.map((c) => {
          if (c.id !== parentId) return c;
          const existing = c.replies ?? [];
          if (existing.some((r) => r.id === created.id)) return c;
          setTotalCount((n) => n + 1);
          return { ...c, replies: [...existing, created] };
        }),
      );
      setReplyTo(null);
      setReplyDraft("");
      setReplySpoiler(false);
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setError(isApiError(err) ? err.message : "Failed to post reply.");
    } finally {
      setReplySubmitting(false);
    }
  }

  async function handleSaveEdit(commentId: string) {
    if (!token || !editDraft.trim()) return;
    try {
      const updated = await chapterCommentsApi.update(token, commentId, { content: editDraft.trim() });
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === commentId) return { ...c, content: updated.content, updatedAt: updated.updatedAt };
          return {
            ...c,
            replies: c.replies?.map((r) =>
              r.id === commentId ? { ...r, content: updated.content, updatedAt: updated.updatedAt } : r,
            ),
          };
        }),
      );
      setEditingId(null);
      setEditDraft("");
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setError(isApiError(err) ? err.message : "Failed to update comment.");
    }
  }

  async function handleDelete(commentId: string, parentId: string | null) {
    if (!token) return;
    try {
      await chapterCommentsApi.remove(token, commentId);
      if (parentId) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === parentId ? { ...c, replies: (c.replies ?? []).filter((r) => r.id !== commentId) } : c,
          ),
        );
        setTotalCount((n) => Math.max(0, n - 1));
      } else {
        const target = comments.find((c) => c.id === commentId);
        const removedReplies = target?.replies?.length ?? 0;
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        setTotalCount((n) => Math.max(0, n - 1 - removedReplies));
      }
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setError(isApiError(err) ? err.message : "Failed to delete comment.");
    }
  }

  async function handleToggleReaction(commentId: string, emoji: string) {
    if (!token) return;
    try {
      const res = await chapterCommentsApi.toggleReaction(token, commentId, emoji);
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === commentId) {
            return { ...c, likes: res.likes, likesCount: res.likesCount, reactions: res.reactions };
          }
          return {
            ...c,
            replies: c.replies?.map((r) =>
              r.id === commentId
                ? { ...r, likes: res.likes, likesCount: res.likesCount, reactions: res.reactions }
                : r,
            ),
          };
        }),
      );
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
    }
  }

  const currentUserId = user ? String(user.id) : null;

  function renderCommentCard(item: ChapterComment, isReply = false) {
    const isOwner = currentUserId === item.userId;
    const canDelete = isOwner || user?.role === "admin";
    const spoilerHidden = item.isSpoiler && !revealedSpoilers[item.id];
    const isEditing = editingId === item.id;

    return (
      <div
        key={item.id}
        className={`rounded-xl border border-line/80 bg-surface-2/60 p-4 ${isReply ? "ml-6 sm:ml-10" : ""}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/80 to-pink-500/80 text-xs font-bold uppercase text-white">
              {item.username.slice(0, 1)}
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-zinc-100">{item.username}</span>
              <span className="text-zinc-500">{timeAgo(item.createdAt)}</span>
              {item.isSpoiler ? (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                  <TriangleExclamation className="h-3 w-3" /> Spoiler
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {isOwner && !isEditing ? (
              <button
                type="button"
                onClick={() => {
                  setEditingId(item.id);
                  setEditDraft(item.content);
                }}
                aria-label="Edit comment"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/10 hover:text-zinc-200"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={() => handleDelete(item.id, item.parentId)}
                aria-label="Delete comment"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
              >
                <TrashBin className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {isEditing ? (
          <div className="mt-3 space-y-2">
            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              rows={3}
              maxLength={1500}
              className="input resize-none text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setEditDraft("");
                }}
                className="btn btn-ghost cursor-pointer !px-3 !py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveEdit(item.id)}
                className="btn btn-primary cursor-pointer !px-3 !py-1.5 text-xs"
              >
                Save
              </button>
            </div>
          </div>
        ) : spoilerHidden ? (
          <button
            type="button"
            onClick={() => setRevealedSpoilers((prev) => ({ ...prev, [item.id]: true }))}
            className="mt-2.5 w-full cursor-pointer rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-left text-xs text-amber-200 transition hover:bg-amber-500/15"
          >
            Spoiler hidden — click to reveal comment
          </button>
        ) : (
          <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{item.content}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
          <ReactionBar
            reactions={item.reactions}
            legacyLikes={item.likes}
            currentUserId={currentUserId}
            disabled={!token}
            onToggleReaction={(emoji) => handleToggleReaction(item.id, emoji)}
          />

          {!isReply && token ? (
            <button
              type="button"
              onClick={() => {
                setReplyTo(replyTo === item.id ? null : item.id);
                setReplyDraft("");
                setReplySpoiler(false);
              }}
              className="cursor-pointer rounded-lg px-2 py-1 text-zinc-400 transition hover:bg-white/8 hover:text-white"
            >
              Reply
            </button>
          ) : null}
        </div>

        {replyTo === item.id ? (
          <div className="mt-3 space-y-2 border-t border-line/70 pt-3">
            <textarea
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              rows={2}
              maxLength={1500}
              placeholder={`Reply to ${item.username}…`}
              className="input resize-none text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={replySpoiler}
                  onChange={(e) => setReplySpoiler(e.target.checked)}
                  className="accent-violet-500"
                />
                Mark as spoiler
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  className="btn btn-ghost cursor-pointer !px-3 !py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleReply(item.id)}
                  disabled={replySubmitting || !replyDraft.trim()}
                  className="btn btn-primary cursor-pointer !px-3 !py-1.5 text-xs"
                >
                  {replySubmitting ? <Spinner className="h-3.5 w-3.5" /> : "Post reply"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <section className="card space-y-5 p-5 sm:p-6" aria-label="Chapter comments">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Comment className="h-5 w-5 text-violet-300" />
          <h2 className="text-lg font-bold">Chapter Comments</h2>
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
            {totalCount}
          </span>
          {live ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          ) : null}
        </div>

        <div className="flex gap-1 rounded-lg border border-line bg-surface-2 p-0.5 text-xs">
          {(["newest", "top", "oldest"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSort(option)}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-medium capitalize transition ${
                sort === option ? "bg-violet-500/25 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {status === "authenticated" ? (
        <form onSubmit={handlePost} className="space-y-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder="Share your thoughts on this chapter…"
            className="input resize-none text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={isSpoiler}
                onChange={(e) => setIsSpoiler(e.target.checked)}
                className="accent-violet-500"
              />
              Mark as spoiler
            </label>
            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-500">{draft.length}/1500</span>
              <button
                type="submit"
                disabled={submitting || !draft.trim()}
                className="btn btn-primary cursor-pointer !px-4 !py-2 text-xs"
              >
                {submitting ? <Spinner className="h-3.5 w-3.5" /> : "Post comment"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-line/80 bg-surface-2/50 px-4 py-3 text-sm text-zinc-400">
          <Link
            href={`/login?next=${encodeURIComponent(`/manga/${mangaId}/chapter/${chapterId}`)}`}
            className="font-semibold text-violet-300 hover:underline"
          >
            Sign in
          </Link>{" "}
          to join the conversation and post a comment on this chapter.
        </div>
      )}

      {error ? <p className="text-xs text-rose-300">{error}</p> : null}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={88} borderRadius={12} />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="py-6 text-center text-sm text-zinc-500">
          No comments on this chapter yet. Be the first to share your reaction!
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.id} className="space-y-2">
              {renderCommentCard(comment)}
              {comment.replies?.map((reply) => renderCommentCard(reply, true))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
