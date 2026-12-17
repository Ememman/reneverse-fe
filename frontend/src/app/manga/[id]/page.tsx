import { ArrowLeft } from "@gravity-ui/icons";
import Link from "next/link";
import { Suspense } from "react";
import { AuthedMangaDetailFallback } from "@/components/manga/AuthedMangaDetailFallback";
import { MangaGrid } from "@/components/manga/MangaCard";
import { MangaDetailSkeleton, MangaDetailView } from "@/components/manga/MangaDetailView";
import { ApiNotice, SectionHeading } from "@/components/ui";
import { load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import type { Chapter } from "@/types/api";

async function MangaDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isExternalProvider = id.startsWith("anilist:");
  const [mangaResult, chaptersResult] = await Promise.all([
    load(() => mangaApi.getById(id)),
    isExternalProvider ? Promise.resolve({ ok: true as const, data: [] as Chapter[] }) : load(() => mangaApi.chapters(id)),
  ]);

  if (!mangaResult.ok) {
    if (mangaResult.error.kind === "not-found" || mangaResult.error.kind === "forbidden") {
      return (
        <AuthedMangaDetailFallback
          id={id}
          isExternalProvider={isExternalProvider}
          serverError={mangaResult.error}
        />
      );
    }
    return <ApiNotice kind={mangaResult.error.kind} message={mangaResult.error.message} feature="Series details" />;
  }

  const manga = mangaResult.data;
  const chapters: Chapter[] = chaptersResult.ok ? chaptersResult.data : (manga.chapters ?? []);

  return (
    <MangaDetailView
      manga={manga}
      chapters={chapters}
      chaptersError={chaptersResult.ok ? null : chaptersResult.error}
      isExternalProvider={isExternalProvider}
      relatedSlot={
        <Suspense fallback={null}>
          <RelatedSection mangaId={manga.id} />
        </Suspense>
      }
    />
  );
}

async function RelatedSection({ mangaId }: { mangaId: string }) {
  const related = await load(() => mangaApi.related(mangaId, 6));
  if (!related.ok || related.data.length === 0) return null;

  return (
    <section className="pt-4">
      <SectionHeading title="You Might Also Like" subtitle="Similar series readers are enjoying." />
      <MangaGrid items={related.data} />
    </section>
  );
}

export default function MangaDetailPage({ params }: PageProps<"/manga/[id]">) {
  return (
    <div className="space-y-8">
      <Link href="/browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to browse
      </Link>
      <Suspense fallback={<MangaDetailSkeleton />}>
        <MangaDetail params={params} />
      </Suspense>
    </div>
  );
}
