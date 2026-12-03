import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-gradient text-7xl font-black">404</p>
      <h1 className="text-2xl font-bold">This page got lost between panels</h1>
      <p className="max-w-md text-sm text-zinc-400">The series or chapter you&apos;re looking for doesn&apos;t exist (yet).</p>
      <div className="flex gap-2">
        <Link href="/" className="btn btn-primary">
          Go home
        </Link>
        <Link href="/browse" className="btn btn-ghost">
          Browse
        </Link>
      </div>
    </div>
  );
}
