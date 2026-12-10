"use client";

import { Funnel, Layers, Magnifier, Sliders, Tag as TagIcon, Xmark } from "@gravity-ui/icons";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { SelectDropdown, type DropdownOption } from "@/components/SelectDropdown";
import { CONTENT_RATING_LABELS, PROVIDER_LABELS, STATUS_LABELS, TYPE_LABELS } from "@/lib/format";
import {
  CONTENT_RATINGS,
  MANGA_STATUSES,
  MANGA_TYPES,
  type ContentRating,
  type Genre,
  type MangaProvider,
  type MangaQuery,
} from "@/types/api";

const SORT_OPTIONS: DropdownOption[] = [
  { value: "latest", label: "Latest update" },
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Highest rated" },
  { value: "newest", label: "Newest added" },
  { value: "title", label: "Title A–Z" },
];

const PROVIDER_OPTIONS: DropdownOption[] = [
  { value: "mangadex", label: PROVIDER_LABELS.mangadex },
  { value: "anilist", label: PROVIDER_LABELS.anilist },
  { value: "all", label: PROVIDER_LABELS.all },
];

const RATING_OPTIONS: DropdownOption[] = [
  { value: "", label: "Any rating" },
  ...CONTENT_RATINGS.map((r) => ({ value: r, label: CONTENT_RATING_LABELS[r] })),
];

const TYPE_OPTIONS: DropdownOption[] = [
  { value: "", label: "All types" },
  ...MANGA_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] })),
];

const STATUS_OPTIONS: DropdownOption[] = [
  { value: "", label: "Any status" },
  ...MANGA_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
];

const TAG_GROUPS = [
  { id: "all", label: "All" },
  { id: "genre", label: "Genres" },
  { id: "theme", label: "Themes" },
  { id: "format", label: "Formats" },
] as const;

function buildBrowseHref(query: MangaQuery): string {
  const params = new URLSearchParams();
  for (const key of ["search", "type", "status", "genre", "tags", "provider", "contentRating", "year", "sort"] as const) {
    const value = query[key];
    if (
      value !== undefined &&
      value !== "" &&
      !(key === "sort" && value === "latest") &&
      !(key === "provider" && value === "mangadex")
    ) {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

export function BrowseFilters({
  query,
  genres,
  genresAvailable,
}: {
  query: MangaQuery;
  genres: Genre[];
  genresAvailable: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query.search ?? "");
  const [tagsOpen, setTagsOpen] = useState(Boolean(query.tags));
  const [activeGroup, setActiveGroup] = useState<(typeof TAG_GROUPS)[number]["id"]>("all");
  const [tagFilter, setTagFilter] = useState("");

  const selectedTags = useMemo(() => {
    const raw = [query.tags].filter(Boolean).join(",");
    return raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }, [query.tags]);

  const genreOnly = useMemo(
    () => genres.filter((g) => !g.group || g.group === "genre"),
    [genres],
  );

  const genreOptions: DropdownOption[] = [
    { value: "", label: "All genres" },
    ...(genreOnly.length ? genreOnly : genres).map((g) => ({ value: g.slug, label: g.name })),
  ];

  const visibleTags = useMemo(() => {
    const q = tagFilter.trim().toLowerCase();
    return genres.filter((t) => {
      if (activeGroup !== "all" && (t.group ?? "genre") !== activeGroup) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.slug.includes(q)) return false;
      return true;
    });
  }, [genres, activeGroup, tagFilter]);

  function applyPatch(patch: Partial<MangaQuery>) {
    const next: MangaQuery = {
      ...query,
      search: search.trim() || undefined,
      ...patch,
      page: 1,
    };
    router.push(buildBrowseHref(next));
  }

  function toggleTag(slug: string) {
    const next = selectedTags.includes(slug)
      ? selectedTags.filter((t) => t !== slug)
      : [...selectedTags, slug];
    applyPatch({ tags: next.length ? next.join(",") : undefined });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyPatch({ search: search.trim() || undefined });
  }

  const hasFilters = Boolean(
    query.search ||
      query.type ||
      query.status ||
      query.genre ||
      query.tags ||
      (query.provider && query.provider !== "mangadex") ||
      query.contentRating ||
      query.year ||
      (query.sort && query.sort !== "latest"),
  );

  const tagNameBySlug = useMemo(() => new Map(genres.map((g) => [g.slug, g.name])), [genres]);

  return (
    <div className="space-y-3">
      <form
        onSubmit={onSubmit}
        className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]"
      >
        <div className="relative">
          <Magnifier className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title…"
            className="input !pl-9"
            aria-label="Search"
          />
        </div>

        <SelectDropdown
          ariaLabel="Type"
          value={query.type ?? ""}
          options={TYPE_OPTIONS}
          icon={<Layers className="h-4 w-4" />}
          onChange={(v) => applyPatch({ type: (v || undefined) as MangaQuery["type"] })}
        />

        <SelectDropdown
          ariaLabel="Status"
          value={query.status ?? ""}
          options={STATUS_OPTIONS}
          icon={<Funnel className="h-4 w-4" />}
          onChange={(v) => applyPatch({ status: (v || undefined) as MangaQuery["status"] })}
        />

        <SelectDropdown
          ariaLabel="Genre"
          value={query.genre ?? ""}
          options={genreOptions}
          disabled={!genresAvailable}
          onChange={(v) => applyPatch({ genre: v || undefined })}
        />

        <SelectDropdown
          ariaLabel="Sort"
          value={query.sort ?? "latest"}
          options={SORT_OPTIONS}
          icon={<Sliders className="h-4 w-4" />}
          onChange={(v) => applyPatch({ sort: (v || "latest") as MangaQuery["sort"] })}
        />

        <div className="flex gap-2">
          <button type="submit" className="btn btn-primary flex-1 cursor-pointer">
            Search
          </button>
          {genresAvailable && genres.length > 0 ? (
            <button
              type="button"
              onClick={() => setTagsOpen((v) => !v)}
              aria-expanded={tagsOpen}
              className={`btn cursor-pointer !px-3 ${
                tagsOpen || selectedTags.length > 0
                  ? "border border-violet-500/50 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                  : "btn-ghost"
              }`}
              title="Filter by tags"
            >
              <TagIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Tags</span>
              {selectedTags.length > 0 ? (
                <span className="rounded-full bg-violet-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {selectedTags.length}
                </span>
              ) : null}
            </button>
          ) : null}
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                router.push("/browse");
              }}
              aria-label="Reset filters"
              className="btn btn-ghost cursor-pointer !px-3"
            >
              <Xmark className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </form>

      {/* Secondary multi-source & rating filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <SelectDropdown
          ariaLabel="Source provider"
          value={query.provider ?? "mangadex"}
          options={PROVIDER_OPTIONS}
          onChange={(v) => applyPatch({ provider: (v || "mangadex") as MangaProvider })}
          className="w-40"
        />

        <SelectDropdown
          ariaLabel="Content rating"
          value={query.contentRating ?? ""}
          options={RATING_OPTIONS}
          onChange={(v) => applyPatch({ contentRating: (v || undefined) as ContentRating | undefined })}
          className="w-40"
        />

        <input
          type="number"
          min={1950}
          max={2030}
          defaultValue={query.year ?? ""}
          onBlur={(e) => {
            const val = e.target.value.trim();
            const parsed = val ? Number(val) : undefined;
            if (parsed !== query.year) {
              applyPatch({ year: parsed && Number.isInteger(parsed) ? parsed : undefined });
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              const val = e.currentTarget.value.trim();
              const parsed = val ? Number(val) : undefined;
              applyPatch({ year: parsed && Number.isInteger(parsed) ? parsed : undefined });
            }
          }}
          placeholder="Year (e.g. 2024)"
          aria-label="Release year"
          className="input !w-36 !py-2 text-xs"
        />
      </div>

      {/* Active selected tag pills */}
      {selectedTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-500">Active tags:</span>
          {selectedTags.map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => toggleTag(slug)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200 transition hover:bg-violet-500/25"
            >
              <span>#{tagNameBySlug.get(slug) ?? slug}</span>
              <Xmark className="h-3 w-3" />
            </button>
          ))}
        </div>
      ) : null}

      {/* Expandable multi-tag selector */}
      {tagsOpen && genres.length > 0 ? (
        <div className="card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface-2 p-0.5 text-xs">
              {TAG_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGroup(g.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition ${
                    activeGroup === g.id ? "bg-violet-500/25 text-white" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <input
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="Filter tags…"
              className="input !w-44 !py-1.5 text-xs"
              aria-label="Filter tags"
            />
          </div>

          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {visibleTags.map((tag) => {
              const active = selectedTags.includes(tag.slug);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.slug)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-violet-400 bg-violet-500/25 text-white"
                      : "border-line bg-surface-2/80 text-zinc-300 hover:border-violet-500/50 hover:text-white"
                  }`}
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
