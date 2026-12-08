"use client";

import { ArrowLeft, Comment, TrashBin } from "@gravity-ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { Cover } from "@/components/manga/Cover";
import { ReactionBar } from "@/components/reactions/ReactionBar";
import { ApiNotice, Spinner } from "@/components/ui";
import { ApiError, isApiError } from "@/lib/api/client";
import { discussionsApi } from "@/lib/api/endpoints";
import { timeAgo } from "@/lib/format";
import { getRealtimeSocket } from "@/lib/realtime/socket";
import type { DiscussionDetail, DiscussionReply } from "@/types/api";

export function DiscussionDetailView({ threadId }: { threadId: string }) {
  const router = useRouter();
  const { status, token, user, clearSession } = useAuth();
  const [fetchedId, setFetchedId] = useState<string | null>(null);
  const [thread, setThread] = useState<DiscussionDetail | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const [replyDraft, setReplyDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    discussionsApi.getById(threadId).then(
      (data) => {
        if (cancelled) return;
        setThread(data);
        setError(null);
        setFetchedId(threadId);
      },
      (err: unknown) => {
        if (cancelled) return;
        setThread(null);
        setError(isApiError(err) ? err : new ApiError(500, "server", ["Could not load discussion."]));
        setFetchedId(threadId);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [threadId]);

  // Real-time WebSocket subscription for this discussion thread & its replies
  useEffect(() => {
    const socket = getRealtimeSocket();

    const joinRoom = () => {
      socket.emit("join:discussion", { threadId });
      setLive(true);
    };

    const handleDisconnect = () => setLive(false);

    const handleReplyCreated = (payload: { threadId: string; reply: DiscussionReply; lastActivityAt?: string }) => {
      if (payload.threadId !== threadId) return;
      setThread((prev) => {
        if (!prev) return prev;
        if (prev.replies.some((r) => r.id === payload.reply.id)) return prev;
        return {
          ...prev,
          replyCount: prev.replyCount + 1,
          lastActivityAt: payload.lastActivityAt ?? prev.lastActivityAt,
          replies: [...prev.replies, payload.reply],
        };
      });
    };

    const handleReplyDeleted = (payload: { threadId: string; id: string }) => {
      if (payload.threadId !== threadId) return;
      setThread((prev) => {
        if (!prev) return prev;
        if (!prev.replies.some((r) => r.id === payload.id)) return prev;
        return {
          ...prev,
          replyCount: Math.max(0, prev.replyCount - 1),
          replies: prev.replies.filter((r) => r.id !== payload.id),
        };
      });
    };

    const handleReplyReacted = (payload: {
      threadId: string;
      id: string;
      likes: string[];
      likesCount: number;
      reactions: Record<string, string[]>;
    }) => {
      if (payload.threadId !== threadId) return;
      setThread((prev) =>
        prev
          ? {
              ...prev,
              replies: prev.replies.map((r) =>
                r.id === payload.id
                  ? { ...r, likes: payload.likes, likesCount: payload.likesCount, reactions: payload.reactions }
                  : r,
              ),
            }
          : prev,
      );
    };

    const handleThreadReacted = (payload: {
      id: string;
      likes: string[];
      likesCount: number;
      reactions: Record<string, string[]>;
    }) => {
      if (payload.id !== threadId) return;
      setThread((prev) =>
        prev ? { ...prev, likes: payload.likes, likesCount: payload.likesCount, reactions: payload.reactions } : prev,
      );
    };

    const handleThreadDeleted = (payload: { id: string }) => {
      if (payload.id !== threadId) return;
      router.push("/discussions");
    };

    socket.on("connect", joinRoom);
    socket.on("disconnect", handleDisconnect);
    socket.on("discussion:reply:created", handleReplyCreated);
    socket.on("discussion:reply:deleted", handleReplyDeleted);
    socket.on("discussion:reply:reacted", handleReplyReacted);
    socket.on("discussion:reacted", handleThreadReacted);
    socket.on("discussion:deleted", handleThreadDeleted);

    if (socket.connected) {
      queueMicrotask(joinRoom);
    }

    return () => {
      socket.emit("leave:discussion", { threadId });
      socket.off("connect", joinRoom);
      socket.off("disconnect", handleDisconnect);
      socket.off("discussion:reply:created", handleReplyCreated);
      socket.off("discussion:reply:deleted", handleReplyDeleted);
      socket.off("discussion:reply:reacted", handleReplyReacted);
      socket.off("discussion:reacted", handleThreadReacted);
      socket.off("discussion:deleted", handleThreadDeleted);
    };
  }, [threadId, router]);

  const loading = fetchedId !== threadId;

  async function handleToggleThreadReaction(emoji: string) {
    if (!token || !thread) return;
    try {
      const res = await discussionsApi.toggleReaction(token, thread.id, emoji);
      setThread((prev) =>
        prev ? { ...prev, likes: res.likes, likesCount: res.likesCount, reactions: res.reactions } : prev,
      );
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
    }
  }

  async function handleDeleteThread() {
    if (!token || !thread) return;
    try {
      await discussionsApi.remove(token, thread.id);
      router.push(thread.mangaId ? `/manga/${encodeURIComponent(thread.mangaId)}` : "/discussions");
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setActionError(isApiError(err) ? err.message : "Failed to delete discussion.");
    }
  }

  async function handleAddReply(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !thread || !replyDraft.trim() || submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const reply = await discussionsApi.addReply(token, thread.id, replyDraft.trim());
      setThread((prev) => {
        if (!prev) return prev;
        if (prev.replies.some((r) => r.id === reply.id)) return prev;
        return {
          ...prev,
          replyCount: prev.replyCount + 1,
          replies: [...prev.replies, reply],
        };
      });
      setReplyDraft("");
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
      setActionError(isApiError(err) ? err.message : "Failed to post reply.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteReply(replyId: string) {
    if (!token || !thread) return;
    try {
      await discussionsApi.removeReply(token, thread.id, replyId);
      setThread((prev) =>
        prev
          ? {
              ...prev,
              replyCount: Math.max(0, prev.replyCount - 1),
              replies: prev.replies.filter((r) => r.id !== replyId),
            }
          : prev,
      );
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
    }
  }

  async function handleToggleReplyReaction(replyId: string, emoji: string) {
    if (!token || !thread) return;
    try {
      const res = await discussionsApi.toggleReplyReaction(token, thread.id, replyId, emoji);
      setThread((prev) =>
        prev
          ? {
              ...prev,
              replies: prev.replies.map((r) =>
                r.id === replyId
                  ? { ...r, likes: res.likes, likesCount: res.likesCount, reactions: res.reactions }
                  : r,
              ),
            }
          : prev,
      );
    } catch (err) {
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton height={180} borderRadius={16} />
        <Skeleton height={100} borderRadius={16} />
        <Skeleton height={100} borderRadius={16} />
      </div>
    );
  }

  if (error || !thread) {
    return (
      <ApiNotice
        kind={error?.kind ?? "not-found"}
        message={error?.message ?? "Discussion not found."}
        feature="Discussion thread"
      />
    );
  }

  const currentUserId = user ? String(user.id) : null;
  const canDeleteThread = currentUserId === thread.userId || user?.role === "admin";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/discussions"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to discussions
      </Link>

      <article className="card space-y-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-violet-500/15 px-2 py-0.5 font-semibold capitalize text-violet-200 ring-1 ring-violet-400/30">
                {thread.category}
              </span>
              <span className="text-zinc-400">
                Posted by <span className="font-semibold text-zinc-200">{thread.username}</span> ·{" "}
                {timeAgo(thread.createdAt)}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{thread.title}</h1>
          </div>

          {canDeleteThread ? (
            <button
              type="button"
              onClick={handleDeleteThread}
              aria-label="Delete discussion"
              className="btn btn-ghost cursor-pointer !px-3 !py-2 text-xs text-rose-300 hover:!border-rose-500/40 hover:!bg-rose-500/10"
            >
              <TrashBin className="h-3.5 w-3.5" /> Delete
            </button>
          ) : null}
        </div>

        {thread.mangaId && thread.mangaTitle ? (
          <Link
            href={`/manga/${encodeURIComponent(thread.mangaId)}`}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/70 p-3 transition hover:border-violet-500/40"
          >
            <Cover
              src={thread.mangaCover}
              title={thread.mangaTitle}
              resolution={256}
              sizes="40px"
              className="h-12 w-9 shrink-0 rounded"
            />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-zinc-500">Linked series</p>
              <p className="truncate text-sm font-semibold text-violet-200">{thread.mangaTitle}</p>
            </div>
          </Link>
        ) : null}

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{thread.body}</p>

        {thread.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {thread.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs text-zinc-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-4 border-t border-line/70 pt-3 text-xs">
          <ReactionBar
            reactions={thread.reactions}
            legacyLikes={thread.likes}
            currentUserId={currentUserId}
            disabled={!token}
            onToggleReaction={handleToggleThreadReaction}
          />

          <span className="inline-flex items-center gap-1.5 text-zinc-400">
            <Comment className="h-4 w-4" />
            {thread.replies.length} {thread.replies.length === 1 ? "reply" : "replies"}
          </span>
        </div>
      </article>

      {/* Replies */}
      <section className="card space-y-5 p-6">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold">Replies ({thread.replies.length})</h2>
          {live ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          ) : null}
        </div>

        {status === "authenticated" ? (
          <form onSubmit={handleAddReply} className="space-y-3">
            <textarea
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Write a reply…"
              className="input resize-none text-sm"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">{replyDraft.length}/2000</span>
              <button
                type="submit"
                disabled={submitting || !replyDraft.trim()}
                className="btn btn-primary cursor-pointer !px-4 !py-2 text-xs"
              >
                {submitting ? <Spinner className="h-3.5 w-3.5" /> : "Post reply"}
              </button>
            </div>
          </form>
        ) : (
          <p className="rounded-xl border border-line/80 bg-surface-2/50 px-4 py-3 text-sm text-zinc-400">
            <Link
              href={`/login?next=${encodeURIComponent(`/discussions/${thread.id}`)}`}
              className="font-semibold text-violet-300 hover:underline"
            >
              Sign in
            </Link>{" "}
            to reply to this discussion.
          </p>
        )}

        {actionError ? <p className="text-xs text-rose-300">{actionError}</p> : null}

        {thread.replies.length === 0 ? (
          <p className="py-4 text-center text-sm text-zinc-500">No replies yet.</p>
        ) : (
          <div className="space-y-3">
            {thread.replies.map((reply) => {
              const canDelete = currentUserId === reply.userId || user?.role === "admin";
              return (
                <div key={reply.id} className="rounded-xl border border-line/80 bg-surface-2/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-violet-500/80 to-pink-500/80 text-[11px] font-bold uppercase text-white">
                        {reply.username.slice(0, 1)}
                      </span>
                      <span className="font-semibold text-zinc-100">{reply.username}</span>
                      <span className="text-zinc-500">{timeAgo(reply.createdAt)}</span>
                    </div>
                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteReply(reply.id)}
                        aria-label="Delete reply"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <TrashBin className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                    {reply.content}
                  </p>
                  <div className="mt-3">
                    <ReactionBar
                      reactions={reply.reactions}
                      legacyLikes={reply.likes}
                      currentUserId={currentUserId}
                      disabled={!token}
                      onToggleReaction={(emoji) => handleToggleReplyReaction(reply.id, emoji)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
