import Link from "next/link";
import { ReneverseLogo } from "@/components/ReneverseLogo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line/80 bg-surface/30">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 text-xs text-zinc-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2.5">
          <ReneverseLogo variant="glyph" className="h-6 w-6 shrink-0" />
          <p>
            © 2026 <span className="font-semibold text-zinc-200">Reneverse</span> · Developed by{" "}
            <a
              href="https://github.com/Ememman"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-violet-300 transition-colors hover:text-violet-200 hover:underline"
            >
              Emman
            </a>
            ,{" "}
            <a
              href="https://github.com/KurtEmprese"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-violet-300 transition-colors hover:text-violet-200 hover:underline"
            >
              Kurt
            </a>{" "}
            &amp;{" "}
            <a
              href="https://github.com/kotaiai"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-violet-300 transition-colors hover:text-violet-200 hover:underline"
            >
              Danica
            </a>
          </p>
        </div>

        <nav className="flex items-center gap-5 text-zinc-400" aria-label="Footer navigation">
          <Link href="/" className="transition-colors hover:text-white">
            Home
          </Link>
          <Link href="/browse" className="transition-colors hover:text-white">
            Browse
          </Link>
          <Link href="/discussions" className="transition-colors hover:text-white">
            Discussions
          </Link>
          <Link href="/library" className="transition-colors hover:text-white">
            Library
          </Link>
        </nav>
      </div>
    </footer>
  );
}
