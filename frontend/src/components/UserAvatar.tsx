"use client";

import { useState } from "react";

interface UserAvatarProps {
  username: string;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md";
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "h-5 w-5 rounded-md text-[10px]",
  sm: "h-6 w-6 rounded-md text-[11px]",
  md: "h-7 w-7 rounded-lg text-xs",
};

/**
 * Renders a user's profile photo when available, falling back smoothly
 * to a gradient initial badge if no avatar is set or if loading fails.
 */
export function UserAvatar({ username, avatarUrl, size = "sm" }: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = avatarUrl?.trim() || null;
  const showImage = Boolean(src && failedSrc !== src);
  const sizeClass = SIZE_CLASSES[size];

  if (showImage && src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={`${username}'s avatar`}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`${sizeClass} shrink-0 object-cover ring-1 ring-white/15`}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-violet-500/80 to-pink-500/80 font-bold uppercase text-white`}
    >
      {username.slice(0, 1)}
    </span>
  );
}
