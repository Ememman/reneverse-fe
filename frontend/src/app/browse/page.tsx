import { ArrowLeft, ArrowRight, Magnifier } from "@gravity-ui/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { BrowseFilters } from "@/components/browse/BrowseFilters";
import { MangaGrid, MangaGridSkeleton } from "@/components/manga/MangaCard";
import { FadeIn } from "@/components/Motion";
import { ApiNotice, EmptyState } from "@/components/ui";
import { load } from "@/lib/api/client";
import { genresApi, mangaApi } from "@/lib/api/endpoints";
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

function hrefWith(query: MangaQuery, patch: Partial<MangaQuery>): string {
  const merged = { ...query, ...patch };
  const params = new URLSearchParams();
  for (const key of ["search", "type", "status", "genre", "tags", "provider", "contentRating", "year", "sort", "page"] as const) {
    const value = merged[key];
    if (
      value !== undefined &&
      value !== "" &&
      !(key === "page" && value === 1) &&
      !(key === "sort" && value === "latest") &&
      !(key === "provider" && value === "mangadex")
    )
      params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

async function FiltersSection({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseQuery(await searchParams);
  const genres = await load(genresApi.list);

  return (
    <BrowseFilters
      key={hrefWith(query, {})}
      query={query}
      genres={genres.ok ? genres.data : []}
      genresAvailable={genres.ok}
    />
  );
}

async function Results({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseQuery(await searchParams);
  const result = await load(() => mangaApi.list(query));

  if (!result.ok) return <ApiNotice kind={result.error.kind} message={result.error.message} feature="Browsing the catalog" />;

  const { data, meta } = result.data;
  if (data.length === 0) {
    return (
      <EmptyState
        icon={<Magnifier className="h-6 w-6" />}
        title="No series match your filters"
        description={query.search ? `Nothing found for “${query.search}”. Try a different title or clear filters.` : "Try clearing some filters."}
        action={
          <Link href="/browse" className="btn btn-ghost mt-2">
            Clear filters
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <p className="text-sm text-zinc-400">
        {meta.total} series found
        {query.search ? (
          <>
            {" "}for <span className="font-medium text-zinc-200">“{query.search}”</span>
          </>
        ) : null}
      </p>
      <MangaGrid items={data} />
      {meta.totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
          {meta.page > 1 ? (
            <Link href={hrefWith(query, { page: meta.page - 1 })} className="btn btn-ghost">
              <ArrowLeft className="h-4 w-4" /> Prev
            </Link>
          ) : null}
          <span className="px-3 text-sm text-zinc-400">
            Page {meta.page} of {meta.totalPages}
          </span>
          {meta.page < meta.totalPages ? (
            <Link href={hrefWith(query, { page: meta.page + 1 })} className="btn btn-ghost">
              Next <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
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
