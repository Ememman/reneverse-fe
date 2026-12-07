"use client";

import { ArrowShapeTurnUpRight, Check } from "@gravity-ui/icons";
import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${title} · Reneverse`, url });
        return;
      }
    } catch {
      /* user cancelled or unsupported — fall back to clipboard */
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="btn btn-ghost cursor-pointer !px-4 !py-3"
      aria-label="Share this series"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <ArrowShapeTurnUpRight className="h-4 w-4" />}
      {copied ? "Copied link" : "Share"}
    </button>
  );
}
