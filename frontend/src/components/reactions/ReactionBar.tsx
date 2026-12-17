"use client";

import { Magnifier, Plus, ThumbsUp, ThumbsUpFill } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatedNumber } from "@/components/HighCraftMotion";
import { EMOJI_CATEGORIES, QUICK_REACTIONS, getEmojiLabel } from "./emoji-data";

interface ReactionBarProps {
  reactions?: Record<string, string[]>;
  legacyLikes?: string[];
  currentUserId: string | null;
  disabled?: boolean;
  onToggleReaction: (emoji: string) => void | Promise<void>;
}

/**
 * Mirrors backend single-reaction-per-user logic for instant optimistic feedback.
 */
function applySingleUserReaction(
  current: Record<string, string[]>,
  emoji: string,
  userId: string,
): Record<string, string[]> {
  const next: Record<string, string[]> = {};
  let sameAsCurrent = false;

  for (const [key, users] of Object.entries(current)) {
    if (!Array.isArray(users) || users.length === 0) continue;
    if (key === emoji && users.includes(userId)) {
      sameAsCurrent = true;
    }
    const filtered = users.filter((id) => id !== userId);
    if (filtered.length > 0) next[key] = filtered;
  }

  if (!sameAsCurrent) {
    next[emoji] = [...(next[emoji] ?? []), userId];
  }
  return next;
}

/**
 * White pill tooltip with a centered downward-pointing diamond caret,
 * shown smoothly above hovered icons/reactions.
 */
function HoverPillTooltip({ label, visible }: { label: string; visible: boolean }) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.span
          role="tooltip"
          initial={{ opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.92 }}
          transition={{ type: "spring", stiffness: 520, damping: 28 }}
          className="pointer-events-none absolute -top-10 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#f4f4f6] px-3 py-1 text-xs font-semibold text-zinc-900 shadow-lg shadow-black/45"
        >
          <span className="relative z-10">{label}</span>
          <span
            aria-hidden
            className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-[#f4f4f6]"
          />
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

export function ReactionBar({
  reactions,
  legacyLikes,
  currentUserId,
  disabled = false,
  onToggleReaction,
}: ReactionBarProps) {
  const [dockOpen, setDockOpen] = useState(false);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [hoveredGridEmoji, setHoveredGridEmoji] = useState<{ emoji: string; label: string } | null>(null);
  const [activeCategory, setActiveCategory] = useState(EMOJI_CATEGORIES[0].id);
  const [search, setSearch] = useState("");
  const [burst, setBurst] = useState<{ id: number; emoji: string } | null>(null);
  const [optimistic, setOptimistic] = useState<{
    baseRef: Record<string, string[]> | undefined;
    legacyRef: string[] | undefined;
    map: Record<string, string[]>;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const burstSeqRef = useRef(0);

  // Merge legacy `likes` into `👍` if reactions record doesn't have it yet
  const serverReactions = useMemo(() => {
    const map: Record<string, string[]> = {};
    if (reactions) {
      for (const [emoji, users] of Object.entries(reactions)) {
        if (Array.isArray(users) && users.length > 0) map[emoji] = users;
      }
    }
    if (!map["👍"] && legacyLikes && legacyLikes.length > 0) {
      map["👍"] = legacyLikes;
    }
    return map;
  }, [reactions, legacyLikes]);

  const normalizedReactions =
    optimistic && optimistic.baseRef === reactions && optimistic.legacyRef === legacyLikes
      ? optimistic.map
      : serverReactions;

  const reactionEntries = useMemo(
    () =>
      Object.entries(normalizedReactions)
        .filter(([, users]) => users.length > 0)
        .sort((a, b) => b[1].length - a[1].length),
    [normalizedReactions],
  );

  // Single active reaction for the current user (at most 1 emoji per message)
  const userActiveEmoji = useMemo(() => {
    if (!currentUserId) return null;
    for (const [emoji, users] of reactionEntries) {
      if (users.includes(currentUserId)) return emoji;
    }
    return null;
  }, [currentUserId, reactionEntries]);

  const totalReactions = useMemo(
    () => reactionEntries.reduce((sum, [, users]) => sum + users.length, 0),
    [reactionEntries],
  );

  // Close emoji browser on outside click or Escape
  useEffect(() => {
    if (!browserOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setBrowserOpen(false);
        setDockOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBrowserOpen(false);
        setDockOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [browserOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  function openDock() {
    if (disabled) return;
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDockOpen(true);
  }

  function scheduleCloseDock() {
    if (browserOpen) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setDockOpen(false);
      setHoveredKey(null);
    }, 180);
  }

  function triggerReaction(emoji: string) {
    if (disabled || !currentUserId) return;
    const isRemoving = userActiveEmoji === emoji;

    // Optimistic single-reaction update
    setOptimistic({
      baseRef: reactions,
      legacyRef: legacyLikes,
      map: applySingleUserReaction(normalizedReactions, emoji, currentUserId),
    });

    if (!isRemoving) {
      burstSeqRef.current += 1;
      setBurst({ id: burstSeqRef.current, emoji });
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = window.setTimeout(() => setBurst(null), 650);
    }

    setDockOpen(false);
    setBrowserOpen(false);
    setHoveredKey(null);
    setHoveredGridEmoji(null);

    Promise.resolve(onToggleReaction(emoji)).catch(() => {
      setOptimistic(null);
    });
  }

  const filteredEmojis = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      const seen = new Set<string>();
      const matches = [];
      for (const cat of EMOJI_CATEGORIES) {
        for (const item of cat.items) {
          if (seen.has(item.emoji)) continue;
          if (
            item.label.toLowerCase().includes(q) ||
            item.keywords.some((k) => k.toLowerCase().includes(q)) ||
            item.emoji === q
          ) {
            seen.add(item.emoji);
            matches.push(item);
          }
        }
      }
      return matches;
    }
    return EMOJI_CATEGORIES.find((c) => c.id === activeCategory)?.items ?? EMOJI_CATEGORIES[0].items;
  }, [search, activeCategory]);

  const reactedByMe = Boolean(userActiveEmoji);

  function tooltipForEmoji(emoji: string, label: string): string {
    if (userActiveEmoji === emoji) return `Remove ${label}`;
    if (userActiveEmoji) return `Switch to ${label}`;
    return label;
  }

  return (
    <div ref={containerRef} className="relative flex flex-wrap items-center gap-1.5">
      {/* Main Like / React button + hover dock */}
      <div
        className="relative"
        onMouseEnter={openDock}
        onMouseLeave={scheduleCloseDock}
      >
        {/* Floating reaction dock */}
        <AnimatePresence>
          {dockOpen && !disabled ? (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 460, damping: 28 }}
              onMouseEnter={openDock}
              onMouseLeave={scheduleCloseDock}
              className="absolute bottom-full left-0 z-40 mb-2 flex items-center gap-1 rounded-full border border-white/15 bg-[#161624]/95 px-2 py-1.5 shadow-2xl shadow-black/70 backdrop-blur-xl"
            >
              {QUICK_REACTIONS.map((item, idx) => {
                const isSelected = userActiveEmoji === item.emoji;
                const key = `dock:${item.emoji}`;
                return (
                  <motion.button
                    key={item.emoji}
                    type="button"
                    initial={{ opacity: 0, y: 8, scale: 0.6 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      delay: idx * 0.025,
                      type: "spring",
                      stiffness: 520,
                      damping: 22,
                    }}
                    whileHover={{ scale: 1.38, y: -5 }}
                    whileTap={{ scale: 0.9 }}
                    onMouseEnter={() => setHoveredKey(key)}
                    onMouseLeave={() => setHoveredKey((k) => (k === key ? null : k))}
                    onClick={() => triggerReaction(item.emoji)}
                    aria-label={tooltipForEmoji(item.emoji, item.label)}
                    aria-pressed={isSelected}
                    className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-xl transition-colors ${
                      isSelected ? "bg-violet-500/25 ring-1 ring-violet-400/70" : "hover:bg-white/10"
                    }`}
                  >
                    <HoverPillTooltip
                      label={tooltipForEmoji(item.emoji, item.label)}
                      visible={hoveredKey === key}
                    />
                    <span className="leading-none">{item.emoji}</span>
                    {isSelected ? (
                      <span
                        aria-hidden
                        className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-violet-300"
                      />
                    ) : null}
                  </motion.button>
                );
              })}

              <span className="mx-0.5 h-5 w-px bg-white/10" aria-hidden />

              {/* Browse more emojis button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.15, y: -2 }}
                whileTap={{ scale: 0.92 }}
                onMouseEnter={() => setHoveredKey("dock:more")}
                onMouseLeave={() => setHoveredKey((k) => (k === "dock:more" ? null : k))}
                onClick={() => {
                  setBrowserOpen((v) => !v);
                  setSearch("");
                }}
                aria-label={reactedByMe ? "Change reaction" : "Browse emojis"}
                className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                  browserOpen
                    ? "border-violet-400 bg-violet-500/25 text-white"
                    : "border-white/15 bg-white/5 text-zinc-300 hover:border-violet-400/60 hover:bg-white/15 hover:text-white"
                }`}
              >
                <HoverPillTooltip
                  label={reactedByMe ? "Change reaction" : "Browse emojis"}
                  visible={hoveredKey === "dock:more"}
                />
                <Plus className="h-4 w-4" />
              </motion.button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Full Emoji Browser popover */}
        <AnimatePresence>
          {browserOpen && !disabled ? (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute bottom-full left-0 z-50 mb-14 w-72 overflow-hidden rounded-2xl border border-white/15 bg-[#141422]/98 p-3 shadow-2xl shadow-black/80 backdrop-blur-xl sm:w-80"
            >
              <div className="relative">
                <Magnifier className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search emojis…"
                  autoFocus
                  className="input !py-1.5 !pl-8 text-xs"
                  aria-label="Search emojis"
                />
              </div>

              {!search.trim() ? (
                <div className="mt-2 flex gap-1 overflow-x-auto pb-1 text-[11px]">
                  {EMOJI_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 font-medium transition ${
                        activeCategory === cat.id
                          ? "bg-violet-500/25 text-white"
                          : "text-zinc-400 hover:bg-white/8 hover:text-zinc-200"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="mt-2 grid max-h-48 grid-cols-6 gap-1 overflow-y-auto pr-1">
                {filteredEmojis.length === 0 ? (
                  <p className="col-span-6 py-6 text-center text-xs text-zinc-500">No emojis match.</p>
                ) : (
                  filteredEmojis.map((item) => {
                    const isSelected = userActiveEmoji === item.emoji;
                    return (
                      <motion.button
                        key={item.emoji}
                        type="button"
                        whileHover={{ scale: 1.25 }}
                        whileTap={{ scale: 0.9 }}
                        onMouseEnter={() => setHoveredGridEmoji({ emoji: item.emoji, label: item.label })}
                        onMouseLeave={() => setHoveredGridEmoji(null)}
                        onClick={() => triggerReaction(item.emoji)}
                        aria-label={tooltipForEmoji(item.emoji, item.label)}
                        aria-pressed={isSelected}
                        className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-lg transition ${
                          isSelected ? "bg-violet-500/25 ring-1 ring-violet-400/60" : "hover:bg-white/10"
                        }`}
                      >
                        <span>{item.emoji}</span>
                      </motion.button>
                    );
                  })
                )}
              </div>

              <div className="mt-2 flex h-7 items-center gap-2 border-t border-white/10 pt-2 text-xs text-zinc-400">
                {hoveredGridEmoji ? (
                  <>
                    <span className="text-base leading-none">{hoveredGridEmoji.emoji}</span>
                    <span className="rounded-full bg-[#f4f4f6] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-900">
                      {tooltipForEmoji(hoveredGridEmoji.emoji, hoveredGridEmoji.label)}
                    </span>
                  </>
                ) : userActiveEmoji ? (
                  <span className="truncate">
                    Reacted with <span className="text-sm">{userActiveEmoji}</span> · Pick another to switch
                  </span>
                ) : (
                  <span>Pick an emoji to react</span>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Reaction floating burst */}
        <AnimatePresence>
          {burst ? (
            <motion.span
              key={burst.id}
              initial={{ opacity: 1, y: 0, scale: 0.7 }}
              animate={{ opacity: 0, y: -28, scale: 1.45 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              aria-hidden
              className="pointer-events-none absolute -top-2 left-3 z-40 text-lg"
            >
              {burst.emoji}
            </motion.span>
          ) : null}
        </AnimatePresence>

        {/* Main Like / React Trigger Button */}
        <motion.button
          type="button"
          whileTap={disabled ? undefined : { scale: 0.92 }}
          onClick={() => triggerReaction(userActiveEmoji ?? "👍")}
          onMouseEnter={() => setHoveredKey("trigger")}
          onMouseLeave={() => setHoveredKey((k) => (k === "trigger" ? null : k))}
          disabled={disabled}
          aria-pressed={reactedByMe}
          className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition disabled:cursor-default disabled:opacity-60 ${
            reactedByMe
              ? "bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/40"
              : "text-zinc-400 hover:bg-white/8 hover:text-white"
          }`}
        >
          <HoverPillTooltip
            label={
              disabled
                ? "Sign in to react"
                : reactedByMe
                  ? `Remove ${getEmojiLabel(userActiveEmoji!)}`
                  : "Like"
            }
            visible={hoveredKey === "trigger" && !dockOpen}
          />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={userActiveEmoji ?? "none"}
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.65, opacity: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 24 }}
              className="inline-flex items-center"
            >
              {userActiveEmoji && userActiveEmoji !== "👍" ? (
                <span className="text-sm leading-none">{userActiveEmoji}</span>
              ) : reactedByMe ? (
                <ThumbsUpFill className="h-3.5 w-3.5 text-violet-300" />
              ) : (
                <ThumbsUp className="h-3.5 w-3.5" />
              )}
            </motion.span>
          </AnimatePresence>
          <span>{reactedByMe ? getEmojiLabel(userActiveEmoji!) : "Like"}</span>
          {totalReactions > 0 && reactionEntries.length === 0 ? <span>{totalReactions}</span> : null}
        </motion.button>
      </div>

      {/* Inline active reaction pills */}
      <AnimatePresence initial={false}>
        {reactionEntries.map(([emoji, users]) => {
          const isMine = userActiveEmoji === emoji;
          const key = `pill:${emoji}`;
          const pillTooltip = isMine
            ? `${getEmojiLabel(emoji)} · ${users.length} (click to remove)`
            : reactedByMe
              ? `Switch to ${getEmojiLabel(emoji)} · ${users.length}`
              : `${getEmojiLabel(emoji)} · ${users.length}`;

          return (
            <motion.button
              key={emoji}
              type="button"
              layout
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              whileHover={disabled ? undefined : { scale: 1.08, y: -1 }}
              whileTap={disabled ? undefined : { scale: 0.92 }}
              onMouseEnter={() => setHoveredKey(key)}
              onMouseLeave={() => setHoveredKey((k) => (k === key ? null : k))}
              onClick={() => triggerReaction(emoji)}
              disabled={disabled}
              aria-pressed={isMine}
              className={`relative inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition disabled:cursor-default ${
                isMine
                  ? "border-violet-400/60 bg-violet-500/20 text-violet-100"
                  : "border-line bg-surface-2/80 text-zinc-300 hover:border-violet-500/40 hover:text-white"
              }`}
            >
              <HoverPillTooltip label={pillTooltip} visible={hoveredKey === key} />
              <span className="text-sm leading-none">{emoji}</span>
              <AnimatedNumber value={users.length} className="text-[11px]" />
            </motion.button>
          );
        })}
      </AnimatePresence>

      {/* Quick inline + button to browse/change emoji directly */}
      {!disabled ? (
        <motion.button
          type="button"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.92 }}
          onMouseEnter={() => setHoveredKey("inline:more")}
          onMouseLeave={() => setHoveredKey((k) => (k === "inline:more" ? null : k))}
          onClick={() => {
            setBrowserOpen((v) => !v);
            setDockOpen(false);
            setSearch("");
          }}
          aria-label={reactedByMe ? "Change reaction" : "Add emoji reaction"}
          className="relative inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-line/80 bg-surface-2/60 text-zinc-400 transition hover:border-violet-400/60 hover:bg-white/10 hover:text-white"
        >
          <HoverPillTooltip
            label={reactedByMe ? "Change reaction" : "Add reaction"}
            visible={hoveredKey === "inline:more"}
          />
          <Plus className="h-3 w-3" />
        </motion.button>
      ) : null}
    </div>
  );
}
