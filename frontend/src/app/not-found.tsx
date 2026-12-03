import { Compass, House } from "@gravity-ui/icons";
import Link from "next/link";
import { ReneverseLogo } from "@/components/ReneverseLogo";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <div className="h-24 w-24">
        <ReneverseLogo animated />
      </div>
      <p className="text-gradient text-7xl font-black">404</p>
      <h1 className="text-2xl font-bold">This page got lost between panels</h1>
      <p className="max-w-md text-sm text-zinc-400">
        The series or chapter you&apos;re looking for doesn&apos;t exist (yet).
      </p>
      <div className="mt-2 flex gap-2">
        <Link href="/" className="btn btn-primary">
          <House className="h-4 w-4" /> Go home
        </Link>
        <Link href="/browse" className="btn btn-ghost">
          <Compass className="h-4 w-4" /> Browse
        </Link>
      </div>
    </div>
  );
}
