import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { ChapterReader } from "@/components/reader/ChapterReader";
import { ApiNotice } from "@/components/ui";
import { load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { sortChapters } from "@/lib/format";

async function Reader({ params }: { params: Promise<{ slug: string; chapterNumber: string }> }) {
  const { slug, chapterNumber: rawNumber } = await params;
  let chapterNumber = rawNumber;
  try {
    chapterNumber = decodeURIComponent(rawNumber);
  } catch {
    /* already decoded */
  }

  const [mangaResult, listResult] = await Promise.all([
    load(() => mangaApi.getBySlug(slug)),
    load(() => mangaApi.chapters(slug)),
  ]);

  if (!mangaResult.ok) {
    if (mangaResult.error.kind === "not-found") notFound();
    return <ApiNotice kind={mangaResult.error.kind} message={mangaResult.error.message} feature="The reader" />;
  }

  const manga = mangaResult.data;
  const rawChapters = listResult.ok ? listResult.data : (manga.chapters ?? []);
  const ordered = sortChapters(rawChapters, "asc");

  const matched = ordered.find(
    (c) => c.chapterNumber.toLowerCase() === chapterNumber.toLowerCase() || String(c.id) === chapterNumber,
  );
  if (!matched) notFound();

  const detailResult = await load(() => mangaApi.chapterDetail(matched.id));
  const chapter = detailResult.ok ? detailResult.data : matched;

  const all = ordered.map((c) => ({
    id: c.id,
    chapterNumber: c.chapterNumber,
    title: c.title,
  }));

  const index = all.findIndex((c) => c.id === chapter.id);
  const prev = index > 0 ? all[index - 1] : null;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : null;

  return (
    <ChapterReader
      key={chapter.id}
      manga={{ id: manga.id, slug: manga.slug, title: manga.title }}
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

export default function ChapterPage({ params }: PageProps<"/manga/[slug]/chapter/[chapterNumber]">) {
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
