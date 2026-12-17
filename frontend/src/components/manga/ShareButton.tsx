"use client";

import { ArrowShapeTurnUpRight } from "@gravity-ui/icons";
import { motion } from "framer-motion";
import { useState } from "react";
import { IconSwap, SuccessCheck, TextSwap } from "@/components/HighCraftMotion";
import { useToast } from "@/components/ToastProvider";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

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
      showToast("Link copied to clipboard");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={handleShare}
      className={`btn cursor-pointer !px-4 !py-3 ${
        copied ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-200" : "btn-ghost"
      }`}
      aria-label="Share this series"
    >
      <IconSwap activeKey={copied ? "copied" : "share"}>
        {copied ? (
          <SuccessCheck className="h-4 w-4 text-emerald-400" />
        ) : (
          <ArrowShapeTurnUpRight className="h-4 w-4" />
        )}
      </IconSwap>
      <TextSwap text={copied ? "Copied link" : "Share"} />
    </motion.button>
  );
}
