import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ContinueReading } from "@/components/library/ContinueReading";
import { MangaGrid, MangaGridSkeleton } from "@/components/manga/MangaCard";
import { ApiNotice, EmptyState, SectionHeading } from "@/components/ui";
import { load } from "@/lib/api/client";
import { genresApi, mangaApi } from "@/lib/api/endpoints";
import { MANGA_TYPES } from "@/types/api";
import { TYPE_LABELS } from "@/lib/format";

async function LatestSection() {
  await connection();
  const result = await load(() => mangaApi.list({ sort: "latest", limit: 18 }));

  if (!result.ok) return <ApiNotice kind={result.error.kind} message={result.error.message} feature="The catalog" />;
  if (result.data.data.length === 0)
    return <EmptyState title="No titles yet" description="Once series are added to the database they'll appear here." />;

  return <MangaGrid items={result.data.data} />;
}

async function CompletedSection() {
  await connection();
  const result = await load(() => mangaApi.list({ status: "completed", limit: 6 }));
  if (!result.ok || result.data.data.length === 0) return null;

  return (
    <section>
      <SectionHeading
        title="Completed Series"
        subtitle="Binge from start to finish."
        action={
          <Link href="/browse?status=completed" className="text-sm font-medium text-violet-300 hover:underline">
            View all →
          </Link>
        }
      />
      <MangaGrid items={result.data.data} />
    </section>
  );
}

async function GenreChips() {
  await connection();
  const result = await load(genresApi.list);
  if (!result.ok || result.data.length === 0) return null;

  return (
    <section>
      <SectionHeading title="Explore by Genre" />
      <div className="flex flex-wrap gap-2">
      {result.data.map((g) => (
        <Link
          key={g.id}
          href={`/browse?genre=${g.slug}`}
          className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-violet-500/60 hover:text-white"
        >
          {g.name}
        </Link>
      ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-violet-700/40 via-fuchsia-700/20 to-transparent p-8 sm:p-12">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-pink-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Your next obsession awaits</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-black tracking-tight sm:text-5xl">
          Read <span className="text-gradient">manhwa</span>, manga &amp; manhua — all in one place.
        </h1>
        <p className="mt-4 max-w-xl text-zinc-300">
          Bookmark your favorites, track every chapter you&apos;ve read, and jump back in exactly where you stopped.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/browse" className="btn btn-primary !px-5 !py-3">
            Start browsing
          </Link>
          <Link href="/browse?type=manhwa" className="btn btn-ghost !px-5 !py-3">
            Popular manhwa
          </Link>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          {MANGA_TYPES.map((t) => (
            <Link
              key={t}
              href={`/browse?type=${t}`}
              className="rounded-lg bg-black/30 px-3 py-1.5 text-xs font-semibold text-white/90 ring-1 ring-white/10 hover:bg-black/50"
            >
              {TYPE_LABELS[t]}
            </Link>
          ))}
        </div>
      </section>

      <ContinueReading />

      <section>
        <SectionHeading
          title="Latest Updates"
          subtitle="Freshly updated series."
          action={
            <Link href="/browse" className="text-sm font-medium text-violet-300 hover:underline">
              Browse all →
            </Link>
          }
        />
        <Suspense fallback={<MangaGridSkeleton count={12} />}>
          <LatestSection />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <GenreChips />
      </Suspense>

      <Suspense fallback={null}>
        <CompletedSection />
      </Suspense>
    </div>
  );
}
