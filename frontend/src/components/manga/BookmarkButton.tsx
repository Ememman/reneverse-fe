"use client";

import { Heart, HeartFill } from "@gravity-ui/icons";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ConfettiBurst, IconSwap, TextSwap } from "@/components/HighCraftMotion";
import { useToast } from "@/components/ToastProvider";
import { Spinner } from "@/components/ui";
import { isApiError } from "@/lib/api/client";
import { bookmarksApi } from "@/lib/api/endpoints";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";

/** Toggles a row in `bookmarks` (unique per user + manga). */
export function BookmarkButton({ mangaId }: { mangaId: string }) {
  const router = useRouter();
  const { status, token, clearSession } = useAuth();
  const { showToast } = useToast();
  const { data, error, loading } = useAuthedQuery("bookmarks:list", bookmarksApi.list);
  const [override, setOverride] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);

  const serverValue = data?.some((b) => b.mangaId === mangaId) ?? false;
  const bookmarked = override ?? serverValue;
  const unavailable = error?.kind === "not-implemented" || error?.kind === "network";

  async function toggle() {
    if (status !== "authenticated" || !token) {
      router.push(`/login?next=${encodeURIComponent(`/manga/${mangaId}`)}`);
      return;
    }
    setPending(true);
    setMessage(null);
    const next = !bookmarked;
    setOverride(next);
    try {
      if (next) {
        await bookmarksApi.add(token, mangaId);
        setBurstKey((k) => k + 1);
        showToast("Added to your bookmarks");
      } else {
        await bookmarksApi.remove(token, mangaId);
        showToast("Removed from bookmarks", "info");
      }
    } catch (e) {
      setOverride(!next);
      if (isApiError(e)) {
        if (e.kind === "unauthorized") clearSession();
        if (e.kind === "conflict") setOverride(true);
        else setMessage(e.kind === "not-implemented" ? "Bookmarks are coming soon." : e.message);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={toggle}
        disabled={pending || (status === "authenticated" && (loading || unavailable))}
        title={unavailable ? "Bookmarks endpoint not available yet" : undefined}
        className={`btn relative cursor-pointer !px-5 !py-3 ${
          bookmarked ? "border border-pink-500/50 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25" : "btn-ghost"
        }`}
      >
        <ConfettiBurst burstKey={burstKey} />
        {pending || (status === "authenticated" && loading) ? (
          <Spinner className="h-4 w-4" />
        ) : (
          <IconSwap activeKey={bookmarked ? "filled" : "empty"}>
            {bookmarked ? (
              <HeartFill className="h-4 w-4 text-pink-400" />
            ) : (
              <Heart className="h-4 w-4" />
            )}
          </IconSwap>
        )}
        <TextSwap text={bookmarked ? "Bookmarked" : "Bookmark"} />
      </motion.button>
      {message ? <span className="text-xs text-rose-300">{message}</span> : null}
    </div>
  );
}
