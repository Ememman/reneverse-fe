import { Suspense } from "react";
import { ManhwaCard } from "@/components/ManhwaCard";
import { API_BASE_URL, getManhwaList } from "@/lib/api";

async function CatalogSection() {
  const { data: catalog, apiOnline } = await getManhwaList();

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold tracking-tight">Featured Series</h2>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
            apiOnline
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              apiOnline ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {apiOnline
            ? `Connected to ${API_BASE_URL}`
            : `Backend offline (${API_BASE_URL})`}
        </span>
      </div>

      {apiOnline && catalog.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.map((manhwa) => (
            <ManhwaCard key={manhwa.id} manhwa={manhwa} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <h3 className="text-base font-semibold">
            Start the NestJS API to load the catalog
          </h3>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Run{" "}
            <code className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs dark:bg-zinc-800">
              cd backend &amp;&amp; npm run start:dev
            </code>{" "}
            then refresh this page to see the seeded Manhwa titles from{" "}
            <code className="font-mono text-xs">{API_BASE_URL}/manhwa</code>.
          </p>
        </div>
      )}
    </section>
  );
}

function CatalogFallback() {
  return (
    <section className="space-y-4">
      <div className="h-7 w-44 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-72 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
          />
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-zinc-900 p-8 text-white shadow-lg sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">
          Next.js + NestJS Manhwa Platform
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Discover &amp; Read Your Next Favorite Manhwa
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-indigo-100 sm:text-base">
          Starter full-stack scaffold featuring a NestJS REST API in{" "}
          <code className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs">
            backend/
          </code>{" "}
          and a Next.js App Router frontend in{" "}
          <code className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs">
            frontend/
          </code>
          .
        </p>
      </section>

      <Suspense fallback={<CatalogFallback />}>
        <CatalogSection />
      </Suspense>
    </div>
  );
}
