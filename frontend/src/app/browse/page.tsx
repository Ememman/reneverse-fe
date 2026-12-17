import type { Metadata } from "next";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { BrowseFilters } from "@/components/browse/BrowseFilters";
import { BrowseResults } from "@/components/browse/BrowseResults";
import { MangaGridSkeleton } from "@/components/manga/MangaCard";
import { FadeIn } from "@/components/Motion";
import { load } from "@/lib/api/client";
import { genresApi, mangaApi } from "@/lib/api/endpoints";
import { buildBrowseHref } from "@/lib/format";
import {
  CONTENT_RATINGS,
  MANGA_STATUSES,
  MANGA_TYPES,
  type ContentRating,
  type MangaProvider,
  type MangaQuery,
  type MangaStatus,
  type MangaType,
} from "@/types/api";

export const metadata: Metadata = { title: "Browse" };

type SearchParams = Record<string, string | string[] | undefined>;

const SORTS: NonNullable<MangaQuery["sort"]>[] = ["relevance", "latest", "popular", "rating", "newest", "title"];
const PROVIDERS: MangaProvider[] = ["mangadex", "anilist", "all"];
const PAGE_SIZE = 24;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function parseQuery(sp: SearchParams): MangaQuery {
  const type = first(sp.type);
  const status = first(sp.status);
  const sort = first(sp.sort);
  const provider = first(sp.provider);
  const contentRating = first(sp.contentRating);
  const year = Number(first(sp.year));
  const page = Number(first(sp.page) ?? 1);
  return {
    search: first(sp.search)?.trim() || undefined,
    type: MANGA_TYPES.includes(type as MangaType) ? (type as MangaType) : undefined,
    status: MANGA_STATUSES.includes(status as MangaStatus) ? (status as MangaStatus) : undefined,
    genre: first(sp.genre) || undefined,
    tags: first(sp.tags) || undefined,
    provider: PROVIDERS.includes(provider as MangaProvider) ? (provider as MangaProvider) : undefined,
    contentRating: CONTENT_RATINGS.includes(contentRating as ContentRating)
      ? (contentRating as ContentRating)
      : undefined,
    year: Number.isInteger(year) && year >= 1950 && year <= 2030 ? year : undefined,
    sort: SORTS.includes(sort as NonNullable<MangaQuery["sort"]>) ? (sort as MangaQuery["sort"]) : "latest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
}

async function FiltersSection({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseQuery(await searchParams);
  const genres = await load(genresApi.list);

  return (
    <BrowseFilters
      key={buildBrowseHref(query)}
      query={query}
      genres={genres.ok ? genres.data : []}
      genresAvailable={genres.ok}
    />
  );
}

async function Results({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseQuery(await searchParams);
  const initialResult = await load(() => mangaApi.list(query));
  return <BrowseResults query={query} initialResult={initialResult} />;
}

function FiltersSkeleton() {
  return (
    <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
      <Skeleton height={42} />
      <Skeleton height={42} />
      <Skeleton height={42} />
      <Skeleton height={42} />
      <Skeleton height={42} />
      <Skeleton width={96} height={42} />
    </div>
  );
}

export default function BrowsePage({ searchParams }: PageProps<"/browse">) {
  return (
    <div className="space-y-6">
      <FadeIn>
        <h1 className="text-3xl font-black tracking-tight">Browse</h1>
        <p className="mt-1 text-sm text-zinc-400">Filter the catalog by type, status, genre, and tags.</p>
      </FadeIn>
      <Suspense fallback={<FiltersSkeleton />}>
        <FiltersSection searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<MangaGridSkeleton count={18} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
