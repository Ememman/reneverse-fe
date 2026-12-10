import { ArrowLeft } from "@gravity-ui/icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Skeleton from "react-loading-skeleton";
import { DiscussionsBoard } from "@/components/discussions/DiscussionsBoard";
import { BookmarkButton } from "@/components/manga/BookmarkButton";
import { ChapterList, ReadActions } from "@/components/manga/ChapterList";
import { Cover } from "@/components/manga/Cover";
import { MangaGrid } from "@/components/manga/MangaCard";
import { ShareButton } from "@/components/manga/ShareButton";
import { StarRating } from "@/components/manga/StarRating";
import { FadeIn } from "@/components/Motion";
import { ApiNotice, SectionHeading } from "@/components/ui";
import { load } from "@/lib/api/client";
import { mangaApi } from "@/lib/api/endpoints";
import {
  CONTENT_RATING_LABELS,
  CONTENT_RATING_STYLES,
  PROVIDER_LABELS,
  STATUS_LABELS,
  STATUS_STYLES,
  TYPE_LABELS,
} from "@/lib/format";
import type { Chapter } from "@/types/api";

async function MangaDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isExternalProvider = id.startsWith("anilist:");
  const [mangaResult, chaptersResult] = await Promise.all([
    load(() => mangaApi.getById(id)),
    isExternalProvider ? Promise.resolve({ ok: true as const, data: [] as Chapter[] }) : load(() => mangaApi.chapters(id)),
  ]);

  if (!mangaResult.ok) {
    if (mangaResult.error.kind === "not-found") notFound();
    return <ApiNotice kind={mangaResult.error.kind} message={mangaResult.error.message} feature="Series details" />;
  }

  const manga = mangaResult.data;
  const chapters: Chapter[] = chaptersResult.ok ? chaptersResult.data : (manga.chapters ?? []);

  return (
    <FadeIn className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-line">
        {/* Blurred backdrop / banner */}
        <div className="absolute inset-0 opacity-30 blur-2xl">
          <Cover
            src={manga.bannerImage ?? manga.coverImage}
            title={manga.title}
            resolution={256}
            className="h-full w-full"
            sizes="100vw"
          />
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
              {manga.contentRating ? (
                <span className={`rounded-md px-2 py-1 ring-1 ${CONTENT_RATING_STYLES[manga.contentRating]}`}>
                  {CONTENT_RATING_LABELS[manga.contentRating]}
                </span>
              ) : null}
              {manga.provider ? (
                <span className="rounded-md bg-white/10 px-2 py-1 text-zinc-300">
                  Source: {PROVIDER_LABELS[manga.provider] ?? manga.provider}
                </span>
              ) : null}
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

            {(() => {
              const allTags = manga.tags?.length ? manga.tags : (manga.genres ?? []);
              if (!allTags.length) return null;
              const genreTags = allTags.filter((g) => !g.group || g.group === "genre");
              const extraTags = allTags.filter((g) => g.group && g.group !== "genre");
              return (
                <div className="mt-4 space-y-2">
                  {genreTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {genreTags.map((g) => (
                        <Link
                          key={g.id}
                          href={`/browse?genre=${g.slug}`}
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium transition hover:border-violet-400/60"
                        >
                          {g.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  {extraTags.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Tags:</span>
                      {extraTags.map((t) => (
                        <Link
                          key={t.id}
                          href={`/browse?tags=${t.slug}`}
                          className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/20"
                        >
                          #{t.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })()}

            {manga.description ? (
              <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                {manga.description}
              </p>
            ) : null}

            <div className="mt-4">
              <StarRating mangaId={manga.id} />
            </div>

            <div className="mt-5 flex flex-wrap items-start gap-3">
              {!isExternalProvider ? <ReadActions mangaId={manga.id} chapters={chapters} /> : null}
              {manga.externalUrl ? (
                <a
                  href={manga.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={isExternalProvider ? "btn btn-primary !px-5 !py-3" : "btn btn-ghost !px-5 !py-3"}
                >
                  Open on {PROVIDER_LABELS[manga.provider ?? ""] ?? "Official Source"}
                </a>
              ) : null}
              {!isExternalProvider ? <BookmarkButton mangaId={manga.id} /> : null}
              <ShareButton title={manga.title} />
            </div>
          </div>
        </div>
      </section>

      {!chaptersResult.ok && !manga.chapters ? (
        <ApiNotice kind={chaptersResult.error.kind} message={chaptersResult.error.message} feature="The chapter list" />
      ) : (
        <ChapterList
          mangaId={manga.id}
          mangaTitle={manga.title}
          mangaCover={manga.coverImage}
          chapters={chapters}
        />
      )}

      <DiscussionsBoard
        mangaId={manga.id}
        mangaTitle={manga.title}
        mangaCover={manga.coverImage}
        compact
      />

      <Suspense fallback={null}>
        <RelatedSection mangaId={manga.id} />
      </Suspense>
    </FadeIn>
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

function DetailSkeleton() {
  return (
    <div className="space-y-8">
      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:p-10">
        <div className="aspect-[3/4] w-44 shrink-0 self-center sm:w-56 sm:self-start">
          <Skeleton height="100%" borderRadius={16} />
        </div>
        <div className="flex-1 space-y-4">
          <div className="flex gap-2">
            <Skeleton width={70} height={24} />
            <Skeleton width={80} height={24} />
          </div>
          <Skeleton width="65%" height={36} />
          <Skeleton count={3} height={14} />
          <div className="flex gap-3 pt-2">
            <Skeleton width={160} height={44} />
            <Skeleton width={130} height={44} />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height={48} />
        ))}
      </div>
    </div>
  );
}

export default function MangaDetailPage({ params }: PageProps<"/manga/[id]">) {
  return (
    <div className="space-y-8">
      <Link href="/browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to browse
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <MangaDetail params={params} />
      </Suspense>
    </div>
  );
}
