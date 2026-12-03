"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse" },
  { href: "/library", label: "Library" },
];

function NavLinks({ variant }: { variant: "desktop" | "mobile" }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={
            variant === "desktop"
              ? `rounded-lg px-3 py-2 transition-colors ${
                  isActive(item.href) ? "bg-surface-2 text-white" : "text-zinc-400 hover:text-white"
                }`
              : `rounded-lg px-3 py-1.5 ${isActive(item.href) ? "bg-surface-2 text-white" : "text-zinc-400"}`
          }
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

function NavLinksStatic({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <>
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={
            variant === "desktop"
              ? "rounded-lg px-3 py-2 text-zinc-400 transition-colors hover:text-white"
              : "rounded-lg px-3 py-1.5 text-zinc-400"
          }
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}

export function Navbar() {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("search") ?? "").trim();
    router.push(q ? `/browse?search=${encodeURIComponent(q)}` : "/browse");
  }

  async function onLogout() {
    setMenuOpen(false);
    await logout();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 text-sm font-black text-white shadow-lg shadow-violet-500/30">
            R
          </span>
          <span className="hidden sm:inline">
            Rene<span className="text-gradient">verse</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
          <Suspense fallback={<NavLinksStatic variant="desktop" />}>
            <NavLinks variant="desktop" />
          </Suspense>
        </nav>

        <form onSubmit={onSearch} className="ml-auto w-full max-w-xs" role="search">
          <label className="sr-only" htmlFor="nav-search">
            Search titles
          </label>
          <input id="nav-search" name="search" placeholder="Search titles…" className="input !py-2" />
        </form>

        {status === "loading" ? (
          <div className="h-9 w-20 animate-pulse rounded-xl bg-surface-2" />
        ) : status === "authenticated" && user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface-2 py-1.5 pl-1.5 pr-3 text-sm hover:bg-[#222232]"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 text-xs font-bold uppercase text-white">
                {user.username.slice(0, 1)}
              </span>
              <span className="hidden max-w-28 truncate sm:inline">{user.username}</span>
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="card absolute right-0 mt-2 w-52 overflow-hidden p-1 text-sm shadow-2xl shadow-black/50"
              >
                <div className="px-3 py-2 text-xs text-zinc-500">
                  Signed in as <span className="text-zinc-300">{user.email}</span>
                </div>
                <MenuLink href="/library" onClick={() => setMenuOpen(false)}>
                  📚 My Library
                </MenuLink>
                <MenuLink href="/profile" onClick={() => setMenuOpen(false)}>
                  👤 Profile
                </MenuLink>
                <button
                  type="button"
                  role="menuitem"
                  onClick={onLogout}
                  className="w-full rounded-lg px-3 py-2 text-left text-rose-300 hover:bg-surface-2"
                >
                  ↩ Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login" className="btn btn-ghost !px-3 !py-2">
              Sign in
            </Link>
            <Link href="/register" className="btn btn-primary hidden !px-3 !py-2 sm:inline-flex">
              Join
            </Link>
          </div>
        )}
      </div>

      {/* Mobile nav */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-line/60 px-4 py-2 text-sm md:hidden">
        <Suspense fallback={<NavLinksStatic variant="mobile" />}>
          <NavLinks variant="mobile" />
        </Suspense>
      </nav>
    </header>
  );
}

function MenuLink({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link href={href} role="menuitem" onClick={onClick} className="block rounded-lg px-3 py-2 hover:bg-surface-2">
      {children}
    </Link>
  );
}
