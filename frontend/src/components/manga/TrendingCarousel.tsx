"use client";

import { ArrowRight, ChevronLeft, ChevronRight, Flame } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Cover } from "@/components/manga/Cover";
import { STATUS_LABELS, STATUS_STYLES, TYPE_LABELS } from "@/lib/format";
import type { Manga } from "@/types/api";

const RANK_BADGES = [
  "from-amber-400 to-yellow-600 text-black",
  "from-zinc-200 to-zinc-400 text-black",
  "from-orange-400 to-amber-700 text-white",
];

export function TrendingCarousel({ items }: { items: Manga[] }) {
  const featured = items.slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || featured.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % featured.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, featured.length]);

  if (items.length === 0) return null;
  const active = featured[index % featured.length];

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            Trending Now
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">Top Followed Spotlight</h2>
        </div>

        {featured.length > 1 ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous spotlight"
              onClick={() => setIndex((i) => (i - 1 + featured.length) % featured.length)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-2 text-zinc-300 transition hover:border-violet-500/50 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next spotlight"
              onClick={() => setIndex((i) => (i + 1) % featured.length)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-2 text-zinc-300 transition hover:border-violet-500/50 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Featured Spotlight Banner */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative overflow-hidden rounded-3xl border border-line bg-surface"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {/* Blurred ambient cover backdrop */}
            <div className="pointer-events-none absolute inset-0 opacity-25 blur-2xl">
              <Cover src={active.coverImage} title={active.title} resolution={256} sizes="100vw" className="h-full w-full" />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40" />

            <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
              <Link href={`/manga/${encodeURIComponent(active.id)}`} className="shrink-0 self-center sm:self-auto">
                <Cover
                  src={active.coverImage}
                  title={active.title}
                  priority
                  sizes="176px"
                  className="aspect-[3/4] w-36 rounded-2xl shadow-2xl shadow-black/60 ring-1 ring-white/10 transition hover:scale-[1.03] sm:w-44"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span
                    className={`rounded-md bg-gradient-to-r px-2 py-0.5 text-[11px] font-black ${
                      RANK_BADGES[index] ?? "from-violet-500 to-pink-500 text-white"
                    }`}
                  >
                    #{index + 1} Trending
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 uppercase tracking-wide text-zinc-200">
                    {TYPE_LABELS[active.type] ?? active.type}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 ring-1 ${STATUS_STYLES[active.status] ?? ""}`}>
                    {STATUS_LABELS[active.status] ?? active.status}
                  </span>
                </div>

                <Link href={`/manga/${encodeURIComponent(active.id)}`} className="group mt-3">
                  <h3 className="line-clamp-2 text-2xl font-black tracking-tight transition group-hover:text-violet-300 sm:text-3xl">
                    {active.title}
                  </h3>
                </Link>

                {active.description ? (
                  <p className="mt-2.5 line-clamp-3 max-w-2xl text-sm leading-relaxed text-zinc-300">
                    {active.description}
                  </p>
                ) : null}

                {active.genres?.length ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {active.genres.slice(0, 5).map((g) => (
                      <Link
                        key={g.id}
                        href={`/browse?genre=${encodeURIComponent(g.slug)}`}
                        className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-zinc-300 transition hover:border-violet-400/60 hover:text-white"
                      >
                        {g.name}
                      </Link>
                    ))}
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link href={`/manga/${encodeURIComponent(active.id)}`} className="btn btn-primary !px-5 !py-2.5">
                    Read now <ArrowRight className="h-4 w-4" />
                  </Link>
                  {active.author ? (
                    <span className="text-xs text-zinc-400">By {active.author}</span>
                  ) : null}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dot indicators */}
        {featured.length > 1 ? (
          <div className="relative flex items-center justify-center gap-1.5 pb-4">
            {featured.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Spotlight ${i + 1}: ${item.title}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                  i === index ? "w-7 bg-gradient-to-r from-violet-400 to-pink-400" : "w-2 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* Ranked Top 10 Horizontal Rail */}
      <div className="flex snap-x gap-3.5 overflow-x-auto pb-2">
        {items.map((item, rank) => (
          <motion.div
            key={item.id}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className="w-36 shrink-0 snap-start sm:w-40"
          >
            <Link href={`/manga/${encodeURIComponent(item.id)}`} className="group block space-y-2">
              <div className="relative">
                <Cover
                  src={item.coverImage}
                  title={item.title}
                  resolution={256}
                  sizes="160px"
                  className="aspect-[3/4] rounded-xl ring-1 ring-white/5 transition group-hover:ring-violet-500/50"
                />
                <span
                  className={`absolute left-2 top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-gradient-to-br px-1.5 text-xs font-black shadow-lg ${
                    RANK_BADGES[rank] ?? "from-zinc-800/90 to-zinc-900/90 text-white ring-1 ring-white/15"
                  }`}
                >
                  #{rank + 1}
                </span>
              </div>
              <p className="line-clamp-2 text-xs font-semibold leading-snug text-zinc-200 transition group-hover:text-violet-300">
                {item.title}
              </p>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
