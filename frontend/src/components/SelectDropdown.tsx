"use client";

import { Check, ChevronDown } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SelectDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  ariaLabel: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  menuClassName?: string;
  align?: "left" | "right";
}

export function SelectDropdown({
  value,
  onChange,
  options,
  placeholder = "Select…",
  ariaLabel,
  icon,
  disabled = false,
  className = "",
  menuClassName = "",
  align = "left",
}: SelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle() {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
      }
      return next;
    });
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      toggle();
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % Math.max(1, options.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + options.length) % Math.max(1, options.length));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const target = options[activeIndex];
      if (target) {
        onChange(target.value);
        setOpen(false);
      }
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={toggle}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-surface-2 px-3.5 py-2.5 text-left text-sm transition-all duration-150 ${
          open
            ? "border-violet-500/80 ring-2 ring-violet-500/25"
            : "border-line hover:border-violet-500/40 hover:bg-[#1f1f2e]"
        } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon ? <span className="shrink-0 text-zinc-400">{icon}</span> : null}
          <span className={`truncate ${selected ? "text-zinc-100" : "text-zinc-500"}`}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${open ? "rotate-180 text-violet-300" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: -8, scaleY: 0.88, scaleX: 0.96, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scaleY: 1, scaleX: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, scaleY: 0.9, scaleX: 0.97, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 480, damping: 30 }}
            style={{ transformOrigin: "top center" }}
            className={`absolute z-50 mt-2 max-h-64 min-w-full overflow-y-auto rounded-xl border border-line/90 bg-[#141420]/95 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl ${
              align === "right" ? "right-0" : "left-0"
            } ${menuClassName}`}
          >
            {options.map((option, idx) => {
              const isSelected = option.value === value;
              const isActive = idx === activeIndex;
              return (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isSelected
                      ? "bg-violet-500/20 font-medium text-violet-200"
                      : isActive
                        ? "bg-white/8 text-white"
                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="min-w-0 truncate">
                    {option.label}
                    {option.sublabel ? (
                      <span className="ml-1.5 text-xs text-zinc-500">{option.sublabel}</span>
                    ) : null}
                  </span>
                  {isSelected ? <Check className="h-4 w-4 shrink-0 text-violet-300" /> : null}
                </li>
              );
            })}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
