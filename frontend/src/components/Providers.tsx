"use client";

import { MotionConfig } from "framer-motion";
import { SkeletonTheme } from "react-loading-skeleton";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ToastProvider } from "@/components/ToastProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SkeletonTheme baseColor="#161624" highlightColor="#2c2c44" borderRadius="0.75rem">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </SkeletonTheme>
    </MotionConfig>
  );
}
