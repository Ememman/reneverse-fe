import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { ApiNotice } from "@/components/ui";
import { load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { sortChapters } from "@/lib/format";

async function Reader({ params }: { params: Promise<{ id: string; chapterId: string }> }) {
  const { id: mangaId, chapterId } = await params;

  const [mangaResult, chapterResult, listResult, navResult] = await Promise.all([
    load(() => mangaApi.getById(mangaId)),
    load(() => mangaApi.chapterDetail(chapterId)),
    load(() => mangaApi.chapters(mangaId)),
    load(() => mangaApi.chapterNavigation(chapterId)),
  ]);

  if (!mangaResult.ok) {
    if (mangaResult.error.kind === "not-found") notFound();
    return <ApiNotice kind={mangaResult.error.kind} message={mangaResult.error.message} feature="The reader" />;
  }
  if (!chapterResult.ok) {
    if (chapterResult.error.kind === "not-found") notFound();
    return <ApiNotice kind={chapterResult.error.kind} message={chapterResult.error.message} feature="The reader" />;
  }

  const manga = mangaResult.data;
  const chapter = chapterResult.data;
  const ordered = sortChapters(listResult.ok ? listResult.data : (manga.chapters ?? [chapter]), "asc");

  const all = ordered.map((c) => ({
    id: c.id,
    chapterNumber: c.chapterNumber,
    title: c.title,
  }));
  if (!all.some((c) => c.id === chapter.id)) {
    all.push({ id: chapter.id, chapterNumber: chapter.chapterNumber, title: chapter.title });
  }

  const index = all.findIndex((c) => c.id === chapter.id);
  const prev =
    (navResult.ok ? navResult.data.prevChapter : chapter.prevChapter) ??
    (index > 0 ? all[index - 1] : null);
  const next =
    (navResult.ok ? navResult.data.nextChapter : chapter.nextChapter) ??
    (index >= 0 && index < all.length - 1 ? all[index + 1] : null);

  return (
    <ChapterReader
      key={chapter.id}
      manga={{ id: manga.id, title: manga.title, coverImage: manga.coverImage }}
      chapter={chapter}
      chapters={all}
      prev={prev}
      next={next}
    />
  );
}

function ReaderSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Skeleton height={86} borderRadius={16} />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={420} borderRadius={12} />
      ))}
    </div>
  );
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
