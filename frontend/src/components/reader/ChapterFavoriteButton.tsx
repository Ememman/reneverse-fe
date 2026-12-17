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
import { chapterFavoritesApi } from "@/lib/api/endpoints";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";

interface Props {
  chapterId: string;
  mangaId: string;
  mangaTitle: string;
  mangaCover?: string | null;
  chapterNumber: string;
  chapterTitle?: string | null;
  variant?: "button" | "icon";
  /** Optional external favorite state when rendered in a list sharing one query. */
  externalFavorited?: boolean;
  onChanged?: (favorited: boolean) => void;
}

export function ChapterFavoriteButton({
  chapterId,
  mangaId,
  mangaTitle,
  mangaCover,
  chapterNumber,
  chapterTitle,
  variant = "button",
  externalFavorited,
  onChanged,
}: Props) {
  const router = useRouter();
  const { status, token, clearSession } = useAuth();
  const { showToast } = useToast();
  const shouldFetch = externalFavorited === undefined;
  const { data, loading } = useAuthedQuery(
    shouldFetch ? `chapter-favorites:${mangaId}` : "chapter-favorites:noop",
    (authToken) => (shouldFetch ? chapterFavoritesApi.list(authToken, mangaId) : Promise.resolve([])),
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const serverValue =
    externalFavorited !== undefined
      ? externalFavorited
      : (data?.some((f) => f.chapterId === chapterId) ?? false);
  const favorited = override ?? serverValue;

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (status !== "authenticated" || !token) {
      router.push(`/login?next=${encodeURIComponent(`/manga/${mangaId}/chapter/${chapterId}`)}`);
      return;
    }
    if (pending) return;

    setPending(true);
    const next = !favorited;
    setOverride(next);
    try {
      if (next) {
        await chapterFavoritesApi.add(token, chapterId, {
          mangaId,
          mangaTitle,
          mangaCover: mangaCover ?? null,
          chapterNumber,
          chapterTitle: chapterTitle ?? null,
        });
        setBurstKey((k) => k + 1);
        showToast(`Saved Chapter ${chapterNumber} to favorites`);
      } else {
        await chapterFavoritesApi.remove(token, chapterId);
        showToast("Removed chapter from favorites", "info");
      }
      onChanged?.(next);
    } catch (err) {
      setOverride(!next);
      if (isApiError(err) && err.kind === "unauthorized") clearSession();
    } finally {
      setPending(false);
    }
  }

  if (variant === "icon") {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.88 }}
        onClick={toggle}
        disabled={pending}
        title={favorited ? "Remove chapter from favorites" : "Add chapter to favorites"}
        aria-label={favorited ? "Remove chapter from favorites" : "Add chapter to favorites"}
        className={`relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition ${
          favorited
            ? "bg-pink-500/15 text-pink-400 hover:bg-pink-500/25"
            : "text-zinc-500 hover:bg-white/10 hover:text-pink-300"
        }`}
      >
        <ConfettiBurst burstKey={burstKey} />
        {pending ? (
          <Spinner className="h-3.5 w-3.5" />
        ) : (
          <IconSwap activeKey={favorited ? "fav" : "unfav"}>
            {favorited ? <HeartFill className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
          </IconSwap>
        )}
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={toggle}
      disabled={pending || (shouldFetch && status === "authenticated" && loading)}
      title={favorited ? "Remove chapter from favorites" : "Add chapter to favorites"}
      aria-label={favorited ? "Remove chapter from favorites" : "Add chapter to favorites"}
      className={`btn relative cursor-pointer !px-3 !py-2 text-xs ${
        favorited
          ? "border border-pink-500/50 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25"
          : "btn-ghost"
      }`}
    >
      <ConfettiBurst burstKey={burstKey} />
      {pending ? (
        <Spinner className="h-3.5 w-3.5" />
      ) : (
        <IconSwap activeKey={favorited ? "fav" : "unfav"}>
          {favorited ? <HeartFill className="h-3.5 w-3.5 text-pink-400" /> : <Heart className="h-3.5 w-3.5" />}
        </IconSwap>
      )}
      <TextSwap text={favorited ? "Favorited" : "Favorite chapter"} />
    </motion.button>
  );
}
