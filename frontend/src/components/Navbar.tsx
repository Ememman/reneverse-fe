"use client";

import {
  ArrowRightFromSquare,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Comments,
  Compass,
  House,
  Magnifier,
  Person,
} from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import Skeleton from "react-loading-skeleton";
import { useAuth } from "@/components/auth/AuthProvider";
import { DissolveClearButton } from "@/components/HighCraftMotion";
import { Cover } from "@/components/manga/Cover";
import { ReneverseLogo } from "@/components/ReneverseLogo";
import { mangaApi } from "@/lib/api/endpoints";
import { STATUS_LABELS, TYPE_LABELS } from "@/lib/format";
import type { Manga } from "@/types/api";

const NAV = [
  { href: "/", label: "Home", icon: House },
  { href: "/browse", label: "Browse", icon: Compass },
  { href: "/discussions", label: "Discussions", icon: Comments },
  { href: "/library", label: "Library", icon: Bookmark },
];

function NavLinks({ variant }: { variant: "desktop" | "mobile" }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex items-center gap-1.5 rounded-lg transition-colors ${
              variant === "desktop" ? "px-3 py-2" : "px-3 py-1.5"
            } ${active ? "text-white" : "text-zinc-400 hover:text-white"}`}
          >
            {active ? (
              <motion.span
                layoutId={`nav-pill-${variant}`}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-lg border border-white/10 bg-surface-2 shadow-sm"
              />
            ) : null}
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

function NavLinksStatic({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <>
      {NAV.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 rounded-lg text-zinc-400 transition-colors hover:text-white ${
              variant === "desktop" ? "px-3 py-2" : "px-3 py-1.5"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function Navbar() {
  const router = useRouter();
  const { status, user, token, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<Manga[]>([]);
  const [searching, setSearching] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Press `/` anywhere to focus search
  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag && ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  // Close instant search dropdown on outside click or Escape
  useEffect(() => {
    if (!searchOpen) return;
    const onClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        searchRef.current?.blur();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [searchOpen]);

  // Debounced live search
  useEffect(() => {
    const q = searchValue.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearching(true);
      mangaApi
        .list({ search: q, limit: 5 }, token)
        .then((res) => {
          if (!cancelled) {
            setSearchResults(res.data);
            setSearching(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSearchResults([]);
            setSearching(false);
          }
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchValue, token]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = searchValue.trim();
    setSearchOpen(false);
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
        <Link href="/" className="group flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="h-10 w-10 shrink-0 transition-transform duration-200 group-hover:scale-105">
            <ReneverseLogo animated />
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

        <div ref={searchBoxRef} className="relative ml-auto w-full max-w-xs">
          <form onSubmit={onSearch} role="search">
            <label className="sr-only" htmlFor="nav-search">
              Search titles
            </label>
            <Magnifier className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              ref={searchRef}
              id="nav-search"
              name="search"
              autoComplete="off"
              value={searchValue}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchValue(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search titles…"
              className="input !py-2 !pl-9 !pr-14"
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              <DissolveClearButton
                visible={searchValue.length > 0}
                onClear={() => {
                  setSearchValue("");
                  setSearchResults([]);
                  setSearchOpen(false);
                  searchRef.current?.focus();
                }}
                ariaLabel="Clear search"
              />
              {!searchValue ? (
                <kbd className="pointer-events-none hidden rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline-block">
                  /
                </kbd>
              ) : null}
            </div>
          </form>

          <AnimatePresence>
            {searchOpen && searchValue.trim().length >= 2 ? (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-line/90 bg-[#141420]/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-xl"
              >
                {searching ? (
                  <div className="space-y-2 p-2">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="flex items-center gap-2.5">
                        <Skeleton width={32} height={44} borderRadius={6} />
                        <div className="flex-1 space-y-1">
                          <Skeleton width="75%" height={12} />
                          <Skeleton width="45%" height={10} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchResults.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-zinc-400">
                    No instant matches for “{searchValue.trim()}”.
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        href={`/manga/${encodeURIComponent(item.id)}`}
                        onClick={() => setSearchOpen(false)}
                        className="group flex items-center gap-2.5 rounded-lg p-1.5 transition hover:bg-white/8"
                      >
                        <Cover
                          src={item.coverImage}
                          title={item.title}
                          resolution={256}
                          sizes="32px"
                          className="h-11 w-8 shrink-0 rounded"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-zinc-100 group-hover:text-violet-300">
                            {item.title}
                          </p>
                          <p className="truncate text-[10px] text-zinc-500">
                            {TYPE_LABELS[item.type] ?? item.type} · {STATUS_LABELS[item.status] ?? item.status}
                          </p>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600 group-hover:text-violet-300" />
                      </Link>
                    ))}
                    <Link
                      href={`/browse?search=${encodeURIComponent(searchValue.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="mt-1 block rounded-lg border-t border-line/70 px-3 py-2 text-center text-xs font-medium text-violet-300 transition hover:bg-white/5"
                    >
                      View all results for “{searchValue.trim()}” →
                    </Link>
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {status === "loading" ? (
          <div className="w-24 shrink-0">
            <Skeleton height={36} borderRadius={12} />
          </div>
        ) : status === "authenticated" && user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border bg-surface-2 py-1.5 pl-1.5 pr-2.5 text-sm transition ${
                menuOpen
                  ? "border-violet-500/70 ring-2 ring-violet-500/20"
                  : "border-line hover:border-violet-500/40 hover:bg-[#222232]"
              }`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={`${user.username} avatar`}
                  className="h-7 w-7 rounded-lg object-cover ring-1 ring-white/10"
                />
              ) : (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 text-xs font-bold uppercase text-white">
                  {user.username.slice(0, 1)}
                </span>
              )}
              <span className="hidden max-w-28 truncate sm:inline">{user.username}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${menuOpen ? "rotate-180 text-violet-300" : ""}`}
              />
            </button>

            <AnimatePresence>
              {menuOpen ? (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line/90 bg-[#141420]/95 p-1.5 text-sm shadow-2xl shadow-black/60 backdrop-blur-xl"
                >
                  <div className="border-b border-line/70 px-3 py-2 text-xs text-zinc-500">
                    Signed in as <span className="block truncate font-medium text-zinc-200">{user.email}</span>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <MenuLink href="/library" icon={<Bookmark className="h-4 w-4" />} onClick={() => setMenuOpen(false)}>
                      My Library
                    </MenuLink>
                    <MenuLink href="/profile" icon={<Person className="h-4 w-4" />} onClick={() => setMenuOpen(false)}>
                      Profile
                    </MenuLink>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={onLogout}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-rose-300 transition hover:bg-rose-500/10"
                    >
                      <ArrowRightFromSquare className="h-4 w-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login" className="btn btn-ghost !px-3 !py-2">
              Sign in
            </Link>
            <Link href="/register" className="btn btn-primary hidden !px-3.5 !py-2 sm:inline-flex">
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

function MenuLink({
  href,
  icon,
  onClick,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-zinc-200 transition hover:bg-white/8 hover:text-white"
    >
      <span className="text-zinc-400">{icon}</span>
      <span>{children}</span>
    </Link>
  );
}
