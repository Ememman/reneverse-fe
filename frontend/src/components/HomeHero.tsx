"use client";

import { ArrowRight, BookOpen, Compass, Shuffle } from "@gravity-ui/icons";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CardStackHover, TextReveal } from "@/components/HighCraftMotion";
import { ReneverseLogo } from "@/components/ReneverseLogo";
import { Spinner } from "@/components/ui";
import { mangaApi } from "@/lib/api/endpoints";
import { TYPE_LABELS } from "@/lib/format";
import { MANGA_TYPES } from "@/types/api";

const EASE = [0.22, 1, 0.36, 1] as const;

export function HomeHero() {
  const router = useRouter();
  const [picking, setPicking] = useState(false);

  async function handleSurpriseMe() {
    if (picking) return;
    setPicking(true);
    try {
      let id: string | undefined;
      try {
        const pick = await mangaApi.random();
        id = pick.id;
      } catch {
        const list = await mangaApi.list({ limit: 20 });
        const randomItem = list.data[Math.floor(Math.random() * list.data.length)];
        id = randomItem?.id;
      }
      if (id) router.push(`/manga/${encodeURIComponent(id)}`);
    } finally {
      setPicking(false);
    }
  }
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE }}
      className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-violet-700/35 via-fuchsia-700/18 to-surface/60 p-8 shadow-2xl shadow-violet-950/20 sm:p-12"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-pink-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />

      <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08, ease: EASE }}
            className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-violet-200"
          >
            <BookOpen className="h-3.5 w-3.5 text-violet-300" />
            Reneverse Library
          </motion.p>

          <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">
            <TextReveal delay={0.1}>
              Read <span className="shimmer-text">manhwa</span>, manga &amp;
            </TextReveal>
            <TextReveal delay={0.2}>manhua — all in one place.</TextReveal>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2, ease: EASE }}
            className="mt-4 max-w-xl text-zinc-300"
          >
            Bookmark your favorites, track every chapter you&apos;ve read, and jump back in exactly where you stopped.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.26, ease: EASE }}
            className="mt-6 flex flex-wrap gap-3"
          >
            <Link href="/browse" className="btn btn-primary !px-5 !py-3">
              <Compass className="h-4 w-4" />
              Start browsing
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/browse?type=manhwa" className="btn btn-ghost !px-5 !py-3">
              Popular manhwa
            </Link>
            <button
              type="button"
              onClick={handleSurpriseMe}
              disabled={picking}
              className="btn btn-ghost cursor-pointer !border-violet-500/40 !bg-violet-500/10 !px-5 !py-3 text-violet-200 hover:!bg-violet-500/20"
            >
              {picking ? <Spinner className="h-4 w-4" /> : <Shuffle className="h-4 w-4 text-violet-300" />}
              Surprise me
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.34 }}
            className="mt-8 flex flex-wrap gap-2"
          >
            {MANGA_TYPES.map((t) => (
              <Link
                key={t}
                href={`/browse?type=${t}`}
                className="rounded-lg bg-black/30 px-3 py-1.5 text-xs font-semibold text-white/90 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-black/50 hover:ring-violet-400/40"
              >
                {TYPE_LABELS[t]}
              </Link>
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.18, ease: EASE }}
          className="hidden shrink-0 flex-col items-center gap-5 lg:flex"
        >
          <div className="h-36 w-36" aria-hidden>
            <ReneverseLogo animated />
          </div>
          <CardStackHover
            cards={[
              {
                id: "manhwa",
                title: "Korean Manhwa",
                subtitle: "Full-color Webtoons",
                accent: "bg-gradient-to-br from-violet-600/80 to-indigo-900/90",
              },
              {
                id: "manga",
                title: "Japanese Manga",
                subtitle: "MangaDex & AniList",
                accent: "bg-gradient-to-br from-fuchsia-600/85 to-violet-900/90",
              },
              {
                id: "manhua",
                title: "Manhua & Comics",
                subtitle: "Multi-source Catalog",
                accent: "bg-gradient-to-br from-pink-600/80 to-purple-950/90",
              },
            ]}
          />
        </motion.div>
      </div>
    </motion.section>
  );
}
