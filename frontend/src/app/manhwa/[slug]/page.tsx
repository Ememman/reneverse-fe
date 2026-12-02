import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getManhwaBySlug } from "@/lib/api";

async function ManhwaDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: manhwa, apiOnline } = await getManhwaBySlug(slug);

  if (!apiOnline) {
    return (
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-bold">Backend API unavailable</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Start the NestJS server in <code>backend/</code> to inspect this
          series.
        </p>
      </div>
    );
  }

  if (!manhwa) {
    notFound();
  }

  return (
    <>
      <section
        className="rounded-3xl p-8 text-white shadow-lg"
        style={{
          background: `linear-gradient(135deg, ${manhwa.coverAccent}, #18181b)`,
        }}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-black/35 px-3 py-1 uppercase">
            {manhwa.status}
          </span>
          <span className="rounded-full bg-black/35 px-3 py-1">
            ★ {manhwa.rating.toFixed(1)}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {manhwa.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-white/90 sm:text-base">
          {manhwa.synopsis}
        </p>

        <div className="mt-6 flex flex-wrap gap-4 text-xs text-white/80">
          <span>Author: {manhwa.author}</span>
          <span>Artist: {manhwa.artist}</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {manhwa.genres.map((genre) => (
            <span
              key={genre}
              className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium"
            >
              {genre}
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Chapters</h2>
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {manhwa.chapters.map((chapter) => (
            <li
              key={chapter.number}
              className="flex items-center justify-between px-5 py-4 text-sm"
            >
              <div>
                <span className="font-semibold">Chapter {chapter.number}</span>
                <span className="ml-2 text-zinc-600 dark:text-zinc-400">
                  {chapter.title}
                </span>
              </div>
              <time className="text-xs text-zinc-500">
                {chapter.releasedAt}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ManhwaDetailFallback() {
  return (
    <div className="space-y-6">
      <div className="h-56 animate-pulse rounded-3xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-40 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function ManhwaDetailPage({
  params,
}: PageProps<"/manhwa/[slug]">) {
  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
      >
        ← Back to Catalog
      </Link>

      <Suspense fallback={<ManhwaDetailFallback />}>
        <ManhwaDetailContent params={params} />
      </Suspense>
    </div>
  );
}
