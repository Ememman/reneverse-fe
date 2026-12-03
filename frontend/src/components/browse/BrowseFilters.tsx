"use client";

import { Funnel, Layers, Magnifier, Sliders, Xmark } from "@gravity-ui/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SelectDropdown, type DropdownOption } from "@/components/SelectDropdown";
import { STATUS_LABELS, TYPE_LABELS } from "@/lib/format";
import { MANGA_STATUSES, MANGA_TYPES, type Genre, type MangaQuery } from "@/types/api";

const SORT_OPTIONS: DropdownOption[] = [
  { value: "latest", label: "Latest update" },
  { value: "newest", label: "Newest added" },
  { value: "title", label: "Title A–Z" },
];

const TYPE_OPTIONS: DropdownOption[] = [
  { value: "", label: "All types" },
  ...MANGA_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] })),
];

const STATUS_OPTIONS: DropdownOption[] = [
  { value: "", label: "Any status" },
  ...MANGA_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
];

function buildBrowseHref(query: MangaQuery): string {
  const params = new URLSearchParams();
  for (const key of ["search", "type", "status", "genre", "sort"] as const) {
    const value = query[key];
    if (value !== undefined && value !== "" && !(key === "sort" && value === "latest")) {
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

  const genreOptions: DropdownOption[] = [
    { value: "", label: "All genres" },
    ...genres.map((g) => ({ value: g.slug, label: g.name })),
  ];

  function applyPatch(patch: Partial<MangaQuery>) {
    const next: MangaQuery = {
      ...query,
      search: search.trim() || undefined,
      ...patch,
      page: 1,
    };
    router.push(buildBrowseHref(next));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyPatch({ search: search.trim() || undefined });
  }

  const hasFilters = Boolean(
    query.search || query.type || query.status || query.genre || (query.sort && query.sort !== "latest"),
  );

  return (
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
  );
}
