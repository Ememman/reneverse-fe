import { ArrowRight } from "@gravity-ui/icons";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { HomeHero } from "@/components/HomeHero";
import { ContinueReading } from "@/components/library/ContinueReading";
import { MangaGrid, MangaGridSkeleton } from "@/components/manga/MangaCard";
import { TrendingCarousel } from "@/components/manga/TrendingCarousel";
import { ApiNotice, EmptyState, SectionHeading } from "@/components/ui";
import { load } from "@/lib/api/client";
import { genresApi, mangaApi } from "@/lib/api/endpoints";

async function TrendingSection() {
  await connection();
  const trending = await load(() => mangaApi.trending(10));
  if (trending.ok && trending.data.length > 0) {
    return <TrendingCarousel items={trending.data} />;
  }
  // Fallback if backend hasn't deployed /api/manga/trending yet
  const fallback = await load(() => mangaApi.list({ limit: 10 }));
  if (!fallback.ok || fallback.data.data.length === 0) return null;
  return <TrendingCarousel items={fallback.data.data} />;
}

function TrendingSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton width={220} height={28} />
      <Skeleton height={270} borderRadius={24} />
    </div>
  );
}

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
          <Link href="/browse?status=completed" className="inline-flex items-center gap-1 text-sm font-medium text-violet-300 hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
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

  const genres = result.data.filter((t) => !t.group || t.group === "genre");
  const themes = result.data.filter((t) => t.group === "theme" || t.group === "format").slice(0, 18);

  return (
    <section className="space-y-5">
      <div>
        <SectionHeading title="Explore by Genre & Tags" subtitle="Jump straight into your favorite genres and themes." />
        <div className="flex flex-wrap gap-2">
          {(genres.length ? genres : result.data).map((g) => (
            <Link
              key={g.id}
              href={`/browse?genre=${g.slug}`}
              className="rounded-full border border-line bg-surface-2 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:-translate-y-0.5 hover:border-violet-500/60 hover:text-white"
            >
              {g.name}
            </Link>
          ))}
        </div>
      </div>

      {themes.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Popular Tags</p>
          <div className="flex flex-wrap gap-1.5">
            {themes.map((t) => (
              <Link
                key={t.id}
                href={`/browse?tags=${t.slug}`}
                className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200 transition hover:-translate-y-0.5 hover:border-violet-400/60 hover:bg-violet-500/20"
              >
                #{t.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-12">
      <HomeHero />

      <ContinueReading />

      <Suspense fallback={<TrendingSkeleton />}>
        <TrendingSection />
      </Suspense>

      <section>
        <SectionHeading
          title="Latest Updates"
          subtitle="Freshly updated series."
          action={
            <Link href="/browse" className="inline-flex items-center gap-1 text-sm font-medium text-violet-300 hover:underline">
              Browse all <ArrowRight className="h-3.5 w-3.5" />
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
