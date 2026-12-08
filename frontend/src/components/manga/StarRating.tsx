"use client";

import { Star, StarFill } from "@gravity-ui/icons";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { isApiError } from "@/lib/api/client";
import { ratingsApi } from "@/lib/api/endpoints";
import type { MangaRatingSummary } from "@/types/api";

export function StarRating({ mangaId }: { mangaId: string }) {
  const router = useRouter();
  const { status, token, clearSession } = useAuth();
  const [summary, setSummary] = useState<MangaRatingSummary>({ mangaId, average: 0, count: 0 });
  const [userScore, setUserScore] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ratingsApi
      .summary(mangaId)
      .then((res) => {
        if (!cancelled) setSummary(res);
      })
      .catch((e: unknown) => {
        if (!cancelled && isApiError(e) && e.kind === "not-implemented") setUnavailable(true);
      });
    return () => {
      cancelled = true;
    };
  }, [mangaId]);

  useEffect(() => {
    if (!token || unavailable) return;
    let cancelled = false;
    ratingsApi
      .mine(token, mangaId)
      .then((res) => {
        if (!cancelled) setUserScore(res.score);
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, [token, mangaId, unavailable]);

  if (unavailable) return null;

  async function handleRate(score: number) {
    if (status !== "authenticated" || !token) {
      router.push(`/login?next=${encodeURIComponent(`/manga/${mangaId}`)}`);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const res =
        userScore === score
          ? await ratingsApi.remove(token, mangaId)
          : await ratingsApi.rate(token, mangaId, score);
      setSummary({ mangaId: res.mangaId, average: res.average, count: res.count });
      setUserScore(res.score);
    } catch (e) {
      if (isApiError(e) && e.kind === "unauthorized") clearSession();
    } finally {
      setSaving(false);
    }
  }

  const displayScore = hovered ?? userScore ?? Math.round(summary.average);

  return (
    <div className="inline-flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2/80 px-3.5 py-2">
      <div
        className="flex items-center gap-1"
        onMouseLeave={() => setHovered(null)}
        role="radiogroup"
        aria-label="Rate this series"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= displayScore;
          return (
            <motion.button
              key={star}
              type="button"
              disabled={saving}
              whileHover={{ scale: 1.18 }}
              whileTap={{ scale: 0.9 }}
              onMouseEnter={() => setHovered(star)}
              onClick={() => handleRate(star)}
              aria-label={`Rate ${star} out of 5`}
              className="cursor-pointer p-0.5 text-amber-400 disabled:opacity-50"
            >
              {filled ? <StarFill className="h-4 w-4" /> : <Star className="h-4 w-4 text-zinc-500" />}
            </motion.button>
          );
        })}
      </div>

      <div className="text-xs text-zinc-300">
        {summary.count > 0 ? (
          <>
            <span className="font-bold text-amber-300">{summary.average.toFixed(1)}</span>
            <span className="text-zinc-500"> ({summary.count} {summary.count === 1 ? "rating" : "ratings"})</span>
          </>
        ) : (
          <span className="text-zinc-500">Be the first to rate</span>
        )}
        {userScore ? <span className="ml-2 text-violet-300">· Your vote: {userScore}/5</span> : null}
      </div>
    </div>
  );
}
