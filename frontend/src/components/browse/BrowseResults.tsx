"use client";

import { ArrowLeft, ArrowRight, Lock, Magnifier, Shield } from "@gravity-ui/icons";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { MangaGrid, MangaGridSkeleton } from "@/components/manga/MangaCard";
import { ApiNotice, EmptyState } from "@/components/ui";
import type { Loadable } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { CONTENT_RATING_LABELS, buildBrowseHref } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { ContentRating, Manga, MangaQuery, Paginated, UserContentPreferences } from "@/types/api";

function isRestrictedRating(rating: ContentRating | undefined): rating is "mature_17_plus" | "adult_18_plus" {
  return rating === "mature_17_plus" || rating === "adult_18_plus";
}

function isRatingBlockedByPrefs(
  rating: "mature_17_plus" | "adult_18_plus",
  prefs: UserContentPreferences | undefined,
): boolean {
  if (!prefs) return false;
  if (rating === "adult_18_plus") {
    return !prefs.showAdultContent || !prefs.adultVerifiedAt || prefs.maxContentRating !== "adult_18_plus";
  }
  return prefs.maxContentRating === "safe" || prefs.maxContentRating === "teen";
}

export function BrowseResults({
  query,
  initialResult,
}: {
  query: MangaQuery;
  initialResult: Loadable<Paginated<Manga>>;
}) {
  const { status, user } = useAuth();
  const queryKey = JSON.stringify(query);
  const authed = useAuthedQuery(`browse:${queryKey}`, (token) => mangaApi.list(query, token));

  const restrictedRating = isRestrictedRating(query.contentRating) ? query.contentRating : null;
  const restricted = restrictedRating !== null;
  const initialEmpty = initialResult.ok && initialResult.data.data.length === 0;

  // Avoid flashing "No series match your filters" while hydrating/fetching with the user's JWT.
  if ((status === "loading" || authed.loading) && restricted && initialEmpty) {
    return <MangaGridSkeleton count={18} />;
  }

  if (status === "authenticated" && authed.error) {
    return (
      <ApiNotice
        kind={authed.error.kind}
        message={authed.error.message}
        feature="Browsing the catalog"
      />
    );
  }

  const activeData =
    status === "authenticated" && authed.data
      ? authed.data
      : initialResult.ok
        ? initialResult.data
        : null;

  if (!activeData) {
    return (
      <ApiNotice
        kind={initialResult.ok ? "server" : initialResult.error.kind}
        message={initialResult.ok ? undefined : initialResult.error.message}
        feature="Browsing the catalog"
      />
    );
  }

  const { data, meta } = activeData;

  if (data.length === 0) {
    if (restrictedRating) {
      const ratingLabel = CONTENT_RATING_LABELS[restrictedRating];
      if (status === "anonymous") {
        const loginHref = `/login?next=${encodeURIComponent(buildBrowseHref(query))}`;
        return (
          <EmptyState
            icon={<Lock className="h-6 w-6" />}
            title={`${ratingLabel} titles require sign-in`}
            description={`Sign in and enable ${ratingLabel} in Profile → Content Preferences to view ${ratingLabel} series.`}
            action={
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Link href={loginHref} className="btn btn-primary">
                  Sign in
                </Link>
                <Link href="/browse" className="btn btn-ghost">
                  Clear filters
                </Link>
              </div>
            }
          />
        );
      }

      if (status === "authenticated" && isRatingBlockedByPrefs(restrictedRating, user?.contentPreferences)) {
        return (
          <EmptyState
            icon={<Shield className="h-6 w-6" />}
            title={`${ratingLabel} titles are hidden`}
            description={`Your account's Content Preferences currently hide ${ratingLabel} series. Update your rating and age verification settings in Profile to view them.`}
            action={
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Link href="/profile" className="btn btn-primary">
                  Open Content Preferences
                </Link>
                <Link href="/browse" className="btn btn-ghost">
                  Clear filters
                </Link>
              </div>
            }
          />
        );
      }
    }

    return (
      <EmptyState
        icon={<Magnifier className="h-6 w-6" />}
        title="No series match your filters"
        description={
          query.search
            ? `Nothing found for “${query.search}”. Try a different title or clear filters.`
            : restricted
              ? "No matching series found. If 17+/18+ titles are still hidden, check Profile → Content Preferences."
              : "Try clearing some filters."
        }
        action={
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {restricted && status === "authenticated" ? (
              <Link href="/profile" className="btn btn-ghost">
                Content preferences
              </Link>
            ) : null}
            <Link href="/browse" className="btn btn-ghost">
              Clear filters
            </Link>
          </div>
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
            {" "}
            for <span className="font-medium text-zinc-200">“{query.search}”</span>
          </>
        ) : null}
      </p>
      <MangaGrid items={data} />
      {meta.totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
          {meta.page > 1 ? (
            <Link href={buildBrowseHref({ ...query, page: meta.page - 1 })} className="btn btn-ghost">
              <ArrowLeft className="h-4 w-4" /> Prev
            </Link>
          ) : null}
          <span className="px-3 text-sm text-zinc-400">
            Page {meta.page} of {meta.totalPages}
          </span>
          {meta.page < meta.totalPages ? (
            <Link href={buildBrowseHref({ ...query, page: meta.page + 1 })} className="btn btn-ghost">
              Next <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
