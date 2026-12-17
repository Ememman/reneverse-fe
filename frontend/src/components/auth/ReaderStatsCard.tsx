"use client";

import { Bookmark, Check, Flame, Play, Thunderbolt } from "@gravity-ui/icons";
import { motion } from "framer-motion";
import Skeleton from "react-loading-skeleton";
import { AnimatedNumber, SkeletonReveal } from "@/components/HighCraftMotion";
import { statsApi } from "@/lib/api/endpoints";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";

export function ReaderStatsCard() {
  const { data, error, loading } = useAuthedQuery("users:stats", statsApi.mine);

  if (error?.kind === "not-implemented") return null;

  const isLoading = loading && !data;
  if (!isLoading && !data) return null;

  const progressPct = data?.nextRankAt
    ? Math.min(100, Math.round((data.chaptersRead / data.nextRankAt) * 100))
    : 100;

  const cards = data
    ? [
        { label: "Streak", value: `${data.currentStreakDays}d`, icon: Flame, accent: "text-amber-400" },
        { label: "Chapters Read", value: data.chaptersRead, icon: Play, accent: "text-violet-400" },
        { label: "Completed", value: data.chaptersCompleted, icon: Check, accent: "text-emerald-400" },
        { label: "Bookmarks", value: data.bookmarksCount, icon: Bookmark, accent: "text-pink-400" },
      ]
    : [];

  return (
    <SkeletonReveal
      loading={isLoading}
      skeleton={
        <div className="card organic-shimmer space-y-4 p-5">
          <Skeleton width={180} height={22} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={74} borderRadius={12} />
            ))}
          </div>
        </div>
      }
    >
      {data ? (
        <div className="card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-pink-500/25 text-violet-300 ring-1 ring-violet-500/30">
                <Thunderbolt className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Reader Rank</p>
                <h2 className="shimmer-text text-lg font-extrabold">{data.readerRank}</h2>
              </div>
            </div>

            {data.nextRankAt ? (
              <p className="text-xs text-zinc-400">
                <span className="font-semibold text-zinc-200">{data.chaptersRead}</span> / {data.nextRankAt} chapters to next rank
              </p>
            ) : (
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30">
                Max Rank Achieved
              </span>
            )}
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {cards.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-xl border border-line/80 bg-surface-2/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">{stat.label}</span>
                    <Icon className={`h-4 w-4 ${stat.accent}`} />
                  </div>
                  <p className="mt-2 text-2xl font-black tracking-tight text-white">
                    <AnimatedNumber value={stat.value} />
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </SkeletonReveal>
  );
}
