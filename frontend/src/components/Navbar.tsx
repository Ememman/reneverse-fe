import Link from "next/link";

export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-black text-white">
            M
          </span>
          <span>MANHWA</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-300">
          <Link
            href="/"
            className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            Catalog
          </Link>
          <span className="cursor-not-allowed text-zinc-400 dark:text-zinc-600">
            Latest
          </span>
          <span className="cursor-not-allowed text-zinc-400 dark:text-zinc-600">
            Bookmarks
          </span>
        </nav>
      </div>
    </header>
  );
}
