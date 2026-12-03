import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MangaGrid, MangaGridSkeleton } from "@/components/manga/MangaCard";
import { ApiNotice, EmptyState } from "@/components/ui";
import { load } from "@/lib/api/client";
import { genresApi, mangaApi } from "@/lib/api/endpoints";
import { STATUS_LABELS, TYPE_LABELS } from "@/lib/format";
import { MANGA_STATUSES, MANGA_TYPES, type MangaQuery, type MangaStatus, type MangaType } from "@/types/api";

export const metadata: Metadata = { title: "Browse" };

type SearchParams = Record<string, string | string[] | undefined>;

const SORTS: { value: NonNullable<MangaQuery["sort"]>; label: string }[] = [
  { value: "latest", label: "Latest update" },
  { value: "newest", label: "Newest added" },
  { value: "title", label: "Title A–Z" },
];

const PAGE_SIZE = 24;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function parseQuery(sp: SearchParams): MangaQuery {
  const type = first(sp.type);
  const status = first(sp.status);
  const sort = first(sp.sort);
  const page = Number(first(sp.page) ?? 1);
  return {
    search: first(sp.search)?.trim() || undefined,
    type: MANGA_TYPES.includes(type as MangaType) ? (type as MangaType) : undefined,
    status: MANGA_STATUSES.includes(status as MangaStatus) ? (status as MangaStatus) : undefined,
    genre: first(sp.genre) || undefined,
    sort: SORTS.some((s) => s.value === sort) ? (sort as MangaQuery["sort"]) : "latest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
}

function hrefWith(query: MangaQuery, patch: Partial<MangaQuery>): string {
  const merged = { ...query, ...patch };
  const params = new URLSearchParams();
  for (const key of ["search", "type", "status", "genre", "sort", "page"] as const) {
    const value = merged[key];
    if (value !== undefined && value !== "" && !(key === "page" && value === 1) && !(key === "sort" && value === "latest"))
      params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

async function Filters({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = parseQuery(await searchParams);
  const genres = await load(genresApi.list);

  return (
    <form key={hrefWith(query, {})} method="get" action="/browse" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
      <input name="search" defaultValue={query.search} placeholder="Search by title…" className="input" aria-label="Search" />
      <select name="type" defaultValue={query.type ?? ""} className="input" aria-label="Type">
        <option value="">All types</option>
        {MANGA_TYPES.map((t) => (
          <option key={t} value={t}>
            {TYPE_LABELS[t]}
          </option>
        ))}
      </select>
      <select name="status" defaultValue={query.status ?? ""} className="input" aria-label="Status">
        <option value="">Any status</option>
        {MANGA_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <select name="genre" defaultValue={query.genre ?? ""} className="input" aria-label="Genre" disabled={!genres.ok}>
        <option value="">All genres</option>
        {genres.ok
          ? genres.data.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.name}
              </option>
            ))
          : null}
      </select>
      <select name="sort" defaultValue={query.sort} className="input" aria-label="Sort">
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary flex-1">
          Apply
        </button>
        <Link href="/browse" className="btn btn-ghost">
          Reset
        </Link>
      </div>
    </form>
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
        icon="🔍"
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
        {meta.total} {meta.total === 1 ? "series" : "series"} found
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
              ← Prev
            </Link>
          ) : null}
          <span className="px-3 text-sm text-zinc-400">
            Page {meta.page} of {meta.totalPages}
          </span>
          {meta.page < meta.totalPages ? (
            <Link href={hrefWith(query, { page: meta.page + 1 })} className="btn btn-ghost">
              Next →
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

export default function BrowsePage({ searchParams }: PageProps<"/browse">) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Browse</h1>
        <p className="mt-1 text-sm text-zinc-400">Filter the library by type, status, and genre.</p>
      </div>
      <Suspense fallback={<div className="card h-20 animate-pulse" />}>
        <Filters searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<MangaGridSkeleton count={18} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
