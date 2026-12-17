"use client";

import { Lock, Shield } from "@gravity-ui/icons";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { MangaGrid } from "@/components/manga/MangaCard";
import { MangaDetailSkeleton, MangaDetailView } from "@/components/manga/MangaDetailView";
import { ApiNotice, EmptyState, SectionHeading } from "@/components/ui";
import { type ApiErrorKind, load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";
import type { Chapter, Manga } from "@/types/api";

/**
 * Client fallback when the Server Component couldn't load a title (e.g. mature/18+
 * series gated by server-side account content preferences requiring the user's JWT).
 */
export function AuthedMangaDetailFallback({
  id,
  isExternalProvider,
  serverError,
}: {
  id: string;
  isExternalProvider: boolean;
  serverError: { kind: ApiErrorKind; status: number; message: string };
}) {
  const { status } = useAuth();
  const detail = useAuthedQuery(`manga-detail:${id}`, async (token) => {
    const [mangaResult, chaptersResult, relatedResult] = await Promise.all([
      load(() => mangaApi.getById(id, token)),
      isExternalProvider
        ? Promise.resolve({ ok: true as const, data: [] as Chapter[] })
        : load(() => mangaApi.chapters(id, token)),
      load(() => mangaApi.related(id, 6, token)),
    ]);
    return { mangaResult, chaptersResult, relatedResult };
  });

  if (status === "loading" || (status === "authenticated" && detail.loading)) {
    return <MangaDetailSkeleton />;
  }

  if (status === "anonymous") {
    return (
      <EmptyState
        icon={<Lock className="h-6 w-6" />}
        title={serverError.kind === "forbidden" ? "Age-restricted title" : "Series unavailable"}
        description={
          serverError.kind === "forbidden"
            ? serverError.message
            : "This title could not be found, or it requires signing in with Mature/Adult content preferences enabled."
        }
        action={
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link href={`/login?next=${encodeURIComponent(`/manga/${id}`)}`} className="btn btn-primary">
              Sign in
            </Link>
            <Link href="/browse" className="btn btn-ghost">
              Back to browse
            </Link>
          </div>
        }
      />
    );
  }

  if (detail.error) {
    return <ApiNotice kind={detail.error.kind} message={detail.error.message} feature="Series details" />;
  }

  const resolved = detail.data;
  if (!resolved) {
    return <ApiNotice kind={serverError.kind} message={serverError.message} feature="Series details" />;
  }

  if (!resolved.mangaResult.ok) {
    const err = resolved.mangaResult.error;
    if (err.kind === "forbidden") {
      return (
        <EmptyState
          icon={<Shield className="h-6 w-6" />}
          title="Restricted by Content Preferences"
          description={err.message}
          action={
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link href="/profile" className="btn btn-primary">
                Open Content Preferences
              </Link>
              <Link href="/browse" className="btn btn-ghost">
                Back to browse
              </Link>
            </div>
          }
        />
      );
    }
    return <ApiNotice kind={err.kind} message={err.message} feature="Series details" />;
  }

  const manga: Manga = resolved.mangaResult.data;
  const chapters: Chapter[] = resolved.chaptersResult.ok ? resolved.chaptersResult.data : (manga.chapters ?? []);
  const chaptersError = resolved.chaptersResult.ok ? null : resolved.chaptersResult.error;
  const related = resolved.relatedResult.ok ? resolved.relatedResult.data : [];

  return (
    <MangaDetailView
      manga={manga}
      chapters={chapters}
      chaptersError={chaptersError}
      isExternalProvider={isExternalProvider}
      relatedSlot={
        related.length > 0 ? (
          <section className="pt-4">
            <SectionHeading title="You Might Also Like" subtitle="Similar series readers are enjoying." />
            <MangaGrid items={related} />
          </section>
        ) : null
      }
    />
  );
}
