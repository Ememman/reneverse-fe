import Link from "next/link";
import type { Manhwa } from "@/types/manhwa";

interface ManhwaCardProps {
  manhwa: Manhwa;
}

export function ManhwaCard({ manhwa }: ManhwaCardProps) {
  const latestChapter = manhwa.chapters[0];

  return (
    <Link
      href={`/manhwa/${manhwa.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div
        className="flex h-40 flex-col justify-between p-4 text-white"
        style={{
          background: `linear-gradient(135deg, ${manhwa.coverAccent}, #18181b)`,
        }}
      >
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="rounded-full bg-black/35 px-2.5 py-1 uppercase tracking-wide">
            {manhwa.status}
          </span>
          <span className="rounded-full bg-black/35 px-2.5 py-1">
            ★ {manhwa.rating.toFixed(1)}
          </span>
        </div>
        <h3 className="text-lg font-bold leading-snug group-hover:underline">
          {manhwa.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="line-clamp-3 text-sm text-zinc-600 dark:text-zinc-400">
          {manhwa.synopsis}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {manhwa.genres.map((genre) => (
            <span
              key={genre}
              className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {genre}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>By {manhwa.author}</span>
          {latestChapter ? (
            <span className="font-medium text-indigo-600 dark:text-indigo-400">
              Ch. {latestChapter.number}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
