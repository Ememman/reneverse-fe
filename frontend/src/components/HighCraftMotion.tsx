"use client";

import { ArrowRight, Plus, Xmark } from "@gravity-ui/icons";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { UserAvatar } from "@/components/UserAvatar";

/* ============================================================================
 * 1. 3D Tilt Card
 * ========================================================================== */
export function TiltCard({
  children,
  className = "",
  maxTilt = 8,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 320,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 320,
    damping: 26,
  });

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function onMouseLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: "preserve-3d" }}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ============================================================================
 * 2. Number Pop-in
 * ========================================================================== */
export function AnimatedNumber({
  value,
  className = "",
}: {
  value: number | string;
  className?: string;
}) {
  return (
    <span className={`inline-flex overflow-hidden align-baseline tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ y: 10, opacity: 0, scale: 0.8 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -10, opacity: 0, scale: 0.8 }}
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ============================================================================
 * 3. Text State Swaps
 * ========================================================================== */
export function TextSwap({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex overflow-hidden ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text}
          initial={{ y: 12, opacity: 0, filter: "blur(3px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -12, opacity: 0, filter: "blur(3px)" }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ============================================================================
 * 4. Confetti Burst
 * ========================================================================== */
const CONFETTI_PARTICLES = [
  { angle: -85, dist: 38, color: "#a855f7", size: 5 },
  { angle: -60, dist: 44, color: "#ec4899", size: 6 },
  { angle: -35, dist: 36, color: "#38bdf8", size: 5 },
  { angle: -15, dist: 42, color: "#fbbf24", size: 5 },
  { angle: 15, dist: 38, color: "#34d399", size: 6 },
  { angle: 40, dist: 44, color: "#f472b6", size: 5 },
  { angle: 70, dist: 36, color: "#818cf8", size: 5 },
  { angle: 110, dist: 34, color: "#fb7185", size: 4 },
  { angle: -115, dist: 34, color: "#c084fc", size: 4 },
  { angle: -145, dist: 32, color: "#60a5fa", size: 5 },
];

export function ConfettiBurst({ burstKey }: { burstKey: number }) {
  return (
    <AnimatePresence>
      {burstKey > 0 ? (
        <span
          key={burstKey}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 z-40"
        >
          {CONFETTI_PARTICLES.map((p, idx) => {
            const rad = (p.angle * Math.PI) / 180;
            const x = Math.cos(rad) * p.dist;
            const y = Math.sin(rad) * p.dist;
            return (
              <motion.span
                key={idx}
                initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                animate={{ x, y: y + 8, scale: [1.1, 0.9, 0], opacity: [1, 1, 0], rotate: p.angle * 2 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  backgroundColor: p.color,
                  width: p.size,
                  height: p.size,
                }}
                className="absolute -left-1 -top-1 rounded-[2px]"
              />
            );
          })}
        </span>
      ) : null}
    </AnimatePresence>
  );
}

/* ============================================================================
 * 5. Gooey Plus Reveal
 * ========================================================================== */
export interface GooeyAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

export function GooeyPlusMenu({
  actions,
  ariaLabel = "Quick actions",
}: {
  actions: GooeyAction[];
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const filterId = useId().replace(/:/g, "");

  return (
    <div className="relative inline-flex items-center">
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden>
        <defs>
          <filter id={`gooey-${filterId}`}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        className="flex items-center gap-2"
        style={{ filter: open ? `url(#gooey-${filterId})` : undefined }}
      >
        <motion.button
          type="button"
          onClick={() => setOpen((v) => !v)}
          whileTap={{ scale: 0.92 }}
          aria-label={ariaLabel}
          aria-expanded={open}
          className="relative z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-lg shadow-violet-900/40"
        >
          <motion.span
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
            className="inline-flex"
          >
            <Plus className="h-4 w-4" />
          </motion.span>
        </motion.button>

        <AnimatePresence>
          {open
            ? actions.map((action, idx) => (
                <motion.button
                  key={action.id}
                  type="button"
                  title={action.label}
                  aria-label={action.label}
                  initial={{ opacity: 0, x: -24, scale: 0.5 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -20, scale: 0.4 }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 24,
                    delay: idx * 0.04,
                  }}
                  onClick={() => {
                    setOpen(false);
                    action.onClick();
                  }}
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-violet-400/40 bg-violet-600/90 px-3 text-xs font-semibold text-white shadow-md hover:bg-violet-500"
                >
                  {action.icon}
                  <span className="hidden sm:inline">{action.label}</span>
                </motion.button>
              ))
            : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. Icon Swap
 * ========================================================================== */
export function IconSwap({
  activeKey,
  children,
}: {
  activeKey: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={activeKey}
        initial={{ scale: 0.5, rotate: -35, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        exit={{ scale: 0.5, rotate: 35, opacity: 0 }}
        transition={{ type: "spring", stiffness: 520, damping: 24 }}
        className="inline-flex items-center justify-center"
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/* ============================================================================
 * 7. Success Check (self-drawing SVG checkmark)
 * ========================================================================== */
export function SuccessCheck({ className = "h-4 w-4 text-emerald-400" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <motion.path
        d="M5 13l4 4L19 7"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/* ============================================================================
 * 8. Avatar Group Hover
 * ========================================================================== */
export function AvatarGroupHover({
  users,
  max = 5,
}: {
  users: Array<{ id: string; username: string; avatarUrl?: string | null }>;
  max?: number;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const shown = users.slice(0, max);
  const extra = Math.max(0, users.length - shown.length);

  if (shown.length === 0) return null;

  return (
    <div className="group/avatars flex items-center">
      <div className="flex -space-x-2 transition-all duration-200 group-hover/avatars:space-x-0.5">
        {shown.map((u) => (
          <motion.div
            key={u.id}
            whileHover={{ y: -4, scale: 1.18, zIndex: 20 }}
            transition={{ type: "spring", stiffness: 460, damping: 22 }}
            onMouseEnter={() => setHovered(u.id)}
            onMouseLeave={() => setHovered((cur) => (cur === u.id ? null : cur))}
            className="relative rounded-md ring-2 ring-surface"
          >
            <AnimatePresence>
              {hovered === u.id ? (
                <motion.span
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 500, damping: 28 }}
                  className="pointer-events-none absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#f4f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-900 shadow-lg"
                >
                  {u.username}
                  <span
                    aria-hidden
                    className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#f4f4f6]"
                  />
                </motion.span>
              ) : null}
            </AnimatePresence>
            <UserAvatar username={u.username} avatarUrl={u.avatarUrl} size="sm" />
          </motion.div>
        ))}
      </div>
      {extra > 0 ? <span className="ml-2 text-xs text-zinc-500">+{extra}</span> : null}
    </div>
  );
}

/* ============================================================================
 * 9. Card Stack Hover
 * ========================================================================== */
export function CardStackHover({
  cards,
}: {
  cards: Array<{ id: string; title: string; subtitle?: string; accent: string }>;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative h-28 w-44 cursor-pointer select-none"
    >
      {cards.slice(0, 3).map((card, idx) => {
        const restRotate = (idx - 1) * 4;
        const hoverRotate = (idx - 1) * 11;
        const hoverX = (idx - 1) * 26;
        const hoverY = idx === 1 ? -10 : -2;
        return (
          <motion.div
            key={card.id}
            animate={{
              rotate: hovered ? hoverRotate : restRotate,
              x: hovered ? hoverX : idx * 3,
              y: hovered ? hoverY : idx * -2,
              scale: hovered && idx === 1 ? 1.04 : 1,
            }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className={`absolute inset-0 flex flex-col justify-between rounded-2xl border border-white/15 p-3 shadow-xl backdrop-blur-md ${card.accent}`}
            style={{ zIndex: idx === 1 ? 10 : idx }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">
              {card.subtitle ?? "Reneverse"}
            </span>
            <p className="line-clamp-2 text-xs font-extrabold text-white">{card.title}</p>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 10. Error State Shake
 * ========================================================================== */
export function ErrorShake({
  shakeKey,
  children,
  className = "",
}: {
  shakeKey: number | string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      key={shakeKey}
      initial={{ x: 0 }}
      animate={{ x: [0, -8, 8, -6, 6, -3, 3, 0] }}
      transition={{ duration: 0.42, ease: "easeInOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ============================================================================
 * 11. Input Clear with Dissolve
 * ========================================================================== */
export function DissolveClearButton({
  visible,
  onClear,
  ariaLabel = "Clear input",
}: {
  visible: boolean;
  onClear: () => void;
  ariaLabel?: string;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          type="button"
          onClick={onClear}
          aria-label={ariaLabel}
          initial={{ opacity: 0, scale: 0.6, filter: "blur(4px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.5, filter: "blur(4px)" }}
          transition={{ duration: 0.16 }}
          className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-white/10 text-zinc-400 transition hover:bg-white/20 hover:text-white"
        >
          <Xmark className="h-3 w-3" />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}

/* ============================================================================
 * 12. Skeleton Loader and Reveal
 * ========================================================================== */
export function SkeletonReveal({
  loading,
  skeleton,
  children,
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait">
      {loading ? (
        <motion.div
          key="skeleton"
          initial={{ opacity: 0.7 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.18 }}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
 * 13. Text Reveal
 * ========================================================================== */
export function TextReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}

/* ============================================================================
 * 19. Learn More Hover
 * ========================================================================== */
export function LearnMoreLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`group relative inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 transition-colors hover:text-violet-200 ${className}`}
    >
      <span className="relative">
        {children}
        <span className="absolute -bottom-0.5 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-gradient-to-r from-violet-400 to-pink-400 transition-transform duration-300 ease-out group-hover:scale-x-100" />
      </span>
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1" />
    </Link>
  );
}

/* ============================================================================
 * 20. Checkbox Check (self-drawing SVG checkmark)
 * ========================================================================== */
export function AnimatedCheckbox({
  checked,
  onChange,
  label,
  description,
  className = "",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  className?: string;
}) {
  return (
    <label className={`inline-flex cursor-pointer select-none items-center gap-2.5 ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <motion.span
        whileTap={{ scale: 0.88 }}
        animate={{
          backgroundColor: checked ? "#8b5cf6" : "rgba(255,255,255,0.04)",
          borderColor: checked ? "#a78bfa" : "rgba(255,255,255,0.2)",
        }}
        transition={{ duration: 0.16 }}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5 text-white" aria-hidden>
          <motion.path
            d="M5 13l4 4L19 7"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0,
            }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      </motion.span>
      {label || description ? (
        <span className="min-w-0">
          {label ? <span className="block text-xs font-medium text-zinc-200">{label}</span> : null}
          {description ? <span className="block text-[11px] text-zinc-400">{description}</span> : null}
        </span>
      ) : null}
    </label>
  );
}
