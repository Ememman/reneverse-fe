import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookmarkButton } from "@/components/manga/BookmarkButton";
import { ChapterList, ReadActions } from "@/components/manga/ChapterList";
import { Cover } from "@/components/manga/Cover";
import { ApiNotice } from "@/components/ui";
import { load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import { STATUS_LABELS, STATUS_STYLES, TYPE_LABELS } from "@/lib/format";
import type { Chapter } from "@/types/api";

async function MangaDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [mangaResult, chaptersResult] = await Promise.all([
    load(() => mangaApi.getBySlug(slug)),
    load(() => mangaApi.chapters(slug)),
  ]);

  if (!mangaResult.ok) {
    if (mangaResult.error.kind === "not-found") notFound();
    return <ApiNotice kind={mangaResult.error.kind} message={mangaResult.error.message} feature="Series details" />;
  }

  const manga = mangaResult.data;
  // Prefer the dedicated chapters endpoint; fall back to an embedded `chapters` relation.
  const chapters: Chapter[] = chaptersResult.ok ? chaptersResult.data : (manga.chapters ?? []);

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl border border-line">
        {/* Blurred backdrop */}
        <div className="absolute inset-0 opacity-30 blur-2xl">
          <Cover src={manga.coverImage} title={manga.title} className="h-full w-full" sizes="100vw" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />

        <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:p-10">
          <Cover
            src={manga.coverImage}
            title={manga.title}
            priority
            sizes="240px"
            className="aspect-[3/4] w-44 shrink-0 self-center rounded-2xl shadow-2xl shadow-black/60 ring-1 ring-white/10 sm:w-56 sm:self-start"
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-md bg-white/10 px-2 py-1 uppercase tracking-wide">
                {TYPE_LABELS[manga.type] ?? manga.type}
              </span>
              <span className={`rounded-md px-2 py-1 ring-1 ${STATUS_STYLES[manga.status] ?? ""}`}>
                {STATUS_LABELS[manga.status] ?? manga.status}
              </span>
              {manga.releaseYear ? <span className="rounded-md bg-white/10 px-2 py-1">{manga.releaseYear}</span> : null}
            </div>

            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{manga.title}</h1>

            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-400">
              <div>
                <dt className="inline text-zinc-500">Author: </dt>
                <dd className="inline text-zinc-200">{manga.author ?? "Unknown"}</dd>
              </div>
              {manga.artist && manga.artist !== manga.author ? (
                <div>
                  <dt className="inline text-zinc-500">Artist: </dt>
                  <dd className="inline text-zinc-200">{manga.artist}</dd>
                </div>
              ) : null}
            </dl>

            {manga.genres?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {manga.genres.map((g) => (
                  <Link
                    key={g.id}
                    href={`/browse?genre=${g.slug}`}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium hover:border-violet-400/60"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            ) : null}

            {manga.description ? (
              <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                {manga.description}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-start gap-3">
              <ReadActions slug={manga.slug} mangaId={manga.id} chapters={chapters} />
              <BookmarkButton mangaId={manga.id} slug={manga.slug} />
            </div>
          </div>
        </div>
      </section>

      {!chaptersResult.ok && !manga.chapters ? (
        <ApiNotice kind={chaptersResult.error.kind} message={chaptersResult.error.message} feature="The chapter list" />
      ) : (
        <ChapterList slug={manga.slug} mangaId={manga.id} chapters={chapters} />
      )}
    </>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-80 animate-pulse rounded-3xl bg-surface-2" />
      <div className="h-96 animate-pulse rounded-2xl bg-surface-2" />
    </div>
  );
}

export default function MangaDetailPage({ params }: PageProps<"/manga/[slug]">) {
  return (
    <div className="space-y-8">
      <Link href="/browse" className="inline-flex text-sm font-medium text-zinc-400 hover:text-white">
        ← Back to browse
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <MangaDetail params={params} />
      </Suspense>
    </div>
  );
}
