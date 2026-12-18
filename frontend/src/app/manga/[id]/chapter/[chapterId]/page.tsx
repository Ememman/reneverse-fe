import Link from "next/link";
import { Suspense } from "react";
import { AuthedChapterFallback } from "@/components/reader/AuthedChapterFallback";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { ReaderSkeleton } from "@/components/reader/ReaderSkeleton";
import { ApiNotice } from "@/components/ui";
import { load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { buildChapterReaderProps, decodeParam } from "@/lib/format";

async function Reader({ params }: { params: Promise<{ id: string; chapterId: string }> }) {
  const { id: rawMangaId, chapterId: rawChapterId } = await params;
  const mangaId = decodeParam(rawMangaId);
  const chapterId = decodeParam(rawChapterId);

  const [mangaResult, chapterResult, listResult, navResult] = await Promise.all([
    load(() => mangaApi.getById(mangaId)),
    load(() => mangaApi.chapterDetail(chapterId)),
    load(() => mangaApi.chapters(mangaId)),
    load(() => mangaApi.chapterNavigation(chapterId)),
  ]);

  const failed = !mangaResult.ok
    ? mangaResult.error
    : !chapterResult.ok
      ? chapterResult.error
      : null;

  if (failed) {
    if (failed.kind === "not-found" || failed.kind === "forbidden") {
      return <AuthedChapterFallback mangaId={mangaId} chapterId={chapterId} serverError={failed} />;
    }
    return <ApiNotice kind={failed.kind} message={failed.message} feature="The reader" />;
  }

  if (!mangaResult.ok || !chapterResult.ok) return null;

  const props = buildChapterReaderProps(
    mangaResult.data,
    chapterResult.data,
    listResult.ok ? listResult.data : null,
    navResult.ok ? navResult.data : null,
  );

  return <ChapterReader key={props.chapter.id} {...props} />;
}

export default function ChapterPage({ params }: PageProps<"/manga/[id]/chapter/[chapterId]">) {
  return (
    <Suspense
      fallback={
        <>
          <Link href="/browse" className="sr-only">
            Back
          </Link>
          <ReaderSkeleton />
        </>
      }
    >
      <Reader params={params} />
    </Suspense>
  );
}
