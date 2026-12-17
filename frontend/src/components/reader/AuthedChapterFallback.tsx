"use client";

import { Lock, Shield } from "@gravity-ui/icons";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { ReaderSkeleton } from "@/components/reader/ReaderSkeleton";
import { ApiNotice, EmptyState } from "@/components/ui";
import { type ApiErrorKind, load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { buildChapterReaderProps } from "@/lib/format";
import { useAuthedQuery } from "@/lib/hooks/useAuthedQuery";

/**
 * Client fallback when the Server Component couldn't load a chapter (e.g. mature/18+
 * titles gated by server-side account content preferences requiring the user's JWT).
 */
export function AuthedChapterFallback({
  mangaId,
  chapterId,
  serverError,
}: {
  mangaId: string;
  chapterId: string;
  serverError: { kind: ApiErrorKind; status: number; message: string };
}) {
  const { status } = useAuth();
  const readerQuery = useAuthedQuery(`reader:${mangaId}:${chapterId}`, async (token) => {
    const [mangaResult, chapterResult, listResult, navResult] = await Promise.all([
      load(() => mangaApi.getById(mangaId, token)),
      load(() => mangaApi.chapterDetail(chapterId, token)),
      load(() => mangaApi.chapters(mangaId, token)),
      load(() => mangaApi.chapterNavigation(chapterId, token)),
    ]);
    return { mangaResult, chapterResult, listResult, navResult };
  });

  if (status === "loading" || (status === "authenticated" && readerQuery.loading)) {
    return <ReaderSkeleton />;
  }

  if (status === "anonymous") {
    const nextHref = `/manga/${encodeURIComponent(mangaId)}/chapter/${encodeURIComponent(chapterId)}`;
    return (
      <EmptyState
        icon={<Lock className="h-6 w-6" />}
        title={serverError.kind === "forbidden" ? "Age-restricted chapter" : "Chapter unavailable"}
        description={
          serverError.kind === "forbidden"
            ? serverError.message
            : "This chapter could not be found, or it requires signing in with Mature/Adult content preferences enabled."
        }
        action={
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link href={`/login?next=${encodeURIComponent(nextHref)}`} className="btn btn-primary">
              Sign in
            </Link>
            <Link href={`/manga/${encodeURIComponent(mangaId)}`} className="btn btn-ghost">
              Back to series
            </Link>
          </div>
        }
      />
    );
  }

  if (readerQuery.error) {
    return <ApiNotice kind={readerQuery.error.kind} message={readerQuery.error.message} feature="The reader" />;
  }

  const resolved = readerQuery.data;
  if (!resolved) {
    return <ApiNotice kind={serverError.kind} message={serverError.message} feature="The reader" />;
  }

  const failed = !resolved.mangaResult.ok
    ? resolved.mangaResult.error
    : !resolved.chapterResult.ok
      ? resolved.chapterResult.error
      : null;

  if (failed) {
    if (failed.kind === "forbidden") {
      return (
        <EmptyState
          icon={<Shield className="h-6 w-6" />}
          title="Restricted by Content Preferences"
          description={failed.message}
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
    return <ApiNotice kind={failed.kind} message={failed.message} feature="The reader" />;
  }

  if (!resolved.mangaResult.ok || !resolved.chapterResult.ok) return null;

  const props = buildChapterReaderProps(
    resolved.mangaResult.data,
    resolved.chapterResult.data,
    resolved.listResult.ok ? resolved.listResult.data : null,
    resolved.navResult.ok ? resolved.navResult.data : null,
  );

  return <ChapterReader key={props.chapter.id} {...props} />;
}
