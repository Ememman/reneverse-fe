"use client";

import Image from "next/image";
import { useState } from "react";
import { resolveCoverUrl, resolveImageUrl, type CoverResolution } from "@/lib/api/client";

const GRADIENTS = [
  "from-violet-600 to-fuchsia-700",
  "from-sky-600 to-indigo-700",
  "from-rose-600 to-orange-600",
  "from-emerald-600 to-teal-700",
  "from-amber-500 to-red-600",
  "from-pink-600 to-purple-700",
];

/**
 * Manga cover with MangaDex thumbnail downscaling (default 512px) to prevent
 * overly sharp/distorted browser downscaling, plus graceful fallback on error.
 */
export function Cover({
  src,
  title,
  className = "",
  sizes = "(max-width: 640px) 50vw, 220px",
  priority = false,
  resolution = 512,
}: {
  src: string | null | undefined;
  title: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  resolution?: CoverResolution;
}) {
  const hash = [...title].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const gradient = GRADIENTS[hash % GRADIENTS.length];

  const primarySrc = resolveCoverUrl(src, resolution);
  const fallbackSrc = resolveImageUrl(src);
  const [stage, setStage] = useState<"primary" | "fallback" | "error">("primary");

  const activeSrc =
    stage === "primary"
      ? primarySrc
      : stage === "fallback" && fallbackSrc && fallbackSrc !== primarySrc
        ? fallbackSrc
        : null;

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`}>
      {activeSrc ? (
        <Image
          src={activeSrc}
          alt={`${title} cover`}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized
          onError={() =>
            setStage((s) => (s === "primary" && fallbackSrc && fallbackSrc !== primarySrc ? "fallback" : "error"))
          }
          className="object-cover object-center"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-3 text-center">
          <span className="line-clamp-3 text-lg font-black uppercase leading-tight text-white/90 drop-shadow">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}
