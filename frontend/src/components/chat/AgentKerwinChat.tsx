"use client";

import { ArrowUp, ChevronRight, Sparkles, TrashBin, Xmark } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Cover } from "@/components/manga/Cover";
import { isApiError } from "@/lib/api/client";
import { chatApi, genresApi, mangaApi } from "@/lib/api/endpoints";
import { STATUS_LABELS, STATUS_STYLES, TYPE_LABELS } from "@/lib/format";
import type { ChatHistoryItem, ChatRecommendation, ChatResponse, MangaQuery } from "@/types/api";

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: ChatRecommendation[];
  suggestions?: string[];
}

const STARTER_SUGGESTIONS = [
  "Surprise me!",
  "Recommend action manhwa",
  "Completed fantasy series",
  "What genres are available?",
];

const CHAT_STORAGE_KEY = "reneverse.kerwin.chat";

const WELCOME_MESSAGE: UiMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hey! I'm **Kerwin Noha**, uncle ni Rene, kapatid ni Rovelyn — enjoy reading, guys! Ask me for manhwa recommendations, a *Surprise me* pick, or search any title!",
  suggestions: STARTER_SUGGESTIONS,
};

const KNOWN_GENRES = [
  "action",
  "adventure",
  "comedy",
  "drama",
  "fantasy",
  "horror",
  "isekai",
  "martial arts",
  "mystery",
  "psychological",
  "romance",
  "sci-fi",
  "slice of life",
  "sports",
  "supernatural",
  "thriller",
];

/**
 * Local catalog fallback used if the hosted backend hasn't deployed `POST /api/chat` yet.
 */
async function fallbackChatReply(message: string): Promise<ChatResponse> {
  const lower = message.toLowerCase();

  if (/^(hi|hello|hey|yo|sup|kumusta)\b/.test(lower)) {
    return {
      reply: WELCOME_MESSAGE.content,
      recommendations: [],
      suggestions: STARTER_SUGGESTIONS,
      poweredBy: "assistant",
    };
  }

  if (/\b(who\s+(are|made|built|created)|dev|devs|developer|eman|kurt|danica|kerwin|rene|rovelyn)\b/.test(lower)) {
    return {
      reply:
        "I'm **Kerwin Noha**, uncle ni Rene, kapatid ni Rovelyn — your friendly Reneverse guide! Reneverse was built by **Eman, Kurt, and Danica**. Enjoy reading, guys!",
      recommendations: [],
      suggestions: STARTER_SUGGESTIONS,
      poweredBy: "assistant",
    };
  }

  if (/\b(surprise|random|pick\s+for\s+me|anything)\b/.test(lower)) {
    try {
      const pick = await mangaApi.random();
      return {
        reply: `Feeling adventurous? Here's a random pick from **Kerwin Noha** — check out **${pick.title}** below and enjoy reading!`,
        recommendations: [
          {
            id: pick.id,
            title: pick.title,
            type: pick.type,
            status: pick.status,
            author: pick.author,
            coverImage: pick.coverImage,
          },
        ],
        suggestions: ["Surprise me!", "Recommend action manhwa", "Completed fantasy series"],
        poweredBy: "assistant",
      };
    } catch {
      const list = await mangaApi.list({ limit: 12 });
      const chosen = list.data[Math.floor(Math.random() * list.data.length)];
      return {
        reply: chosen
          ? `Feeling adventurous? Here's a random pick from **Kerwin Noha** — check out **${chosen.title}** below and enjoy reading!`
          : "Couldn't pull a random pick right now — try asking for *action manhwa*!",
        recommendations: chosen
          ? [
              {
                id: chosen.id,
                title: chosen.title,
                type: chosen.type,
                status: chosen.status,
                author: chosen.author,
                coverImage: chosen.coverImage,
              },
            ]
          : [],
        suggestions: STARTER_SUGGESTIONS.slice(0, 3),
        poweredBy: "assistant",
      };
    }
  }

  if (/\b(genres?|categories|tags)\b/.test(lower) && !/\b(recommend|find|search|show|suggest)\b/.test(lower)) {
    const genres = await genresApi.list().catch(() => []);
    const preview = genres.slice(0, 12).map((g) => g.name);
    return {
      reply: preview.length
        ? `Popular genres on Reneverse: ${preview.join(", ")}. Ask me to recommend any of them!`
        : "Try asking for Action, Fantasy, Romance, Comedy, or Adventure series!",
      recommendations: [],
      suggestions: ["Recommend action manhwa", "Recommend romance manhwa", "Completed fantasy series"],
      poweredBy: "assistant",
    };
  }

  const query: MangaQuery = { limit: 4 };
  if (/\bmanhwa\b/.test(lower)) query.type = "manhwa";
  else if (/\bmanhua\b/.test(lower)) query.type = "manhua";
  else if (/\bcomic\b/.test(lower)) query.type = "comic";
  else if (/\bmanga\b/.test(lower)) query.type = "manga";

  if (/\b(completed|finished)\b/.test(lower)) query.status = "completed";
  else if (/\bongoing\b/.test(lower)) query.status = "ongoing";

  const genre = KNOWN_GENRES.find((g) => new RegExp(`\\b${g.replace("-", "[-\\s]?")} \\b|\\b${g}\\b`, "i").test(lower));
  if (genre) query.genre = genre.replace(/\s+/g, "-");

  const cleaned = message
    .replace(/\b(search|find|recommend|suggest|show|for|me|some|good|best|top|series|titles?|please|manhwa|manga|manhua|comic|completed|ongoing)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length >= 2 && (!genre || cleaned.toLowerCase() !== genre)) {
    query.search = cleaned.slice(0, 80);
  }

  const res = await mangaApi.list(query);
  const recommendations: ChatRecommendation[] = res.data.slice(0, 4).map((m) => ({
    id: m.id,
    title: m.title,
    type: m.type,
    status: m.status,
    author: m.author,
    coverImage: m.coverImage,
  }));

  return {
    reply:
      recommendations.length > 0
        ? `Here are ${recommendations.length} picks I found on Reneverse — tap any card to start reading!`
        : `I couldn't find exact matches for "${message}". Try a shorter title or a genre like action manhwa!`,
    recommendations,
    suggestions: STARTER_SUGGESTIONS.slice(0, 3),
    poweredBy: "assistant",
  };
}

/** Renders simple **bold** and *italic* emphasis cleanly without raw HTML injection. */
function FormattedReply({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={idx} className="font-semibold text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return (
            <em key={idx} className="italic text-violet-200">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

export function AgentKerwinChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([WELCOME_MESSAGE]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgSeqRef = useRef(1);
  const hydratedRef = useRef(false);

  const nextId = (prefix: string) => `${prefix}-${msgSeqRef.current++}`;

  function toggleChat() {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      try {
        const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as UiMessage[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            msgSeqRef.current = parsed.length + 1;
          }
        }
      } catch {
        /* ignore storage errors */
      }
    }
    setOpen((v) => !v);
  }

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      /* ignore */
    }
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  async function handleSend(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;

    const userMsg: UiMessage = {
      id: nextId("u"),
      role: "user",
      content: text,
    };

    const history: ChatHistoryItem[] = messages
      .filter((m) => m.id !== "welcome")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      let res: ChatResponse;
      try {
        res = await chatApi.send(text, history);
      } catch (err) {
        if (isApiError(err) && err.kind === "not-implemented") {
          res = await fallbackChatReply(text);
        } else {
          throw err;
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextId("a"),
          role: "assistant",
          content: res.reply,
          recommendations: res.recommendations,
          suggestions: res.suggestions,
        },
      ]);
    } catch (err) {
      const msg = isApiError(err) ? err.message : "Could not reach Agent Kerwin right now. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("e"),
          role: "assistant",
          content: msg,
          suggestions: STARTER_SUGGESTIONS.slice(0, 2),
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open ? (
          <motion.section
            role="dialog"
            aria-label="Agent Kerwin Chat"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="flex h-[min(560px,calc(100vh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line/90 bg-[#11111a]/95 shadow-2xl shadow-black/70 backdrop-blur-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-line/80 bg-gradient-to-r from-violet-600/20 via-fuchsia-600/10 to-transparent px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="relative h-10 w-10 shrink-0">
                  <Image
                    src="/agent_kerwin.png"
                    alt="Agent Kerwin"
                    fill
                    sizes="40px"
                    className="rounded-full object-cover ring-2 ring-violet-400/60"
                  />
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#11111a]" />
                </div>
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
                    Kerwin Noha
                    <Sparkles className="h-3.5 w-3.5 text-violet-300" />
                  </h2>
                  <p className="text-[11px] text-zinc-400">Uncle ni Rene · Reading Guide</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMessages([WELCOME_MESSAGE]);
                    try {
                      window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
                    } catch {
                      /* ignore */
                    }
                  }}
                  title="Clear chat"
                  aria-label="Clear chat"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  <TrashBin className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  <Xmark className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col gap-2 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                  <div className={`flex max-w-[88%] items-end gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    {msg.role === "assistant" ? (
                      <div className="relative h-7 w-7 shrink-0">
                        <Image
                          src="/agent_kerwin.png"
                          alt="Agent Kerwin"
                          fill
                          sizes="28px"
                          className="rounded-full object-cover ring-1 ring-violet-400/40"
                        />
                      </div>
                    ) : null}
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "rounded-br-sm bg-gradient-to-r from-violet-600 to-pink-600 text-white"
                          : "rounded-bl-sm border border-line bg-surface-2 text-zinc-200"
                      }`}
                    >
                      <FormattedReply text={msg.content} />
                    </div>
                  </div>

                  {/* Clickable manga recommendations */}
                  {msg.recommendations?.length ? (
                    <div className="w-full space-y-2 pl-9">
                      {msg.recommendations.map((rec) => (
                        <Link
                          key={rec.id}
                          href={`/manga/${encodeURIComponent(rec.id)}`}
                          onClick={() => setOpen(false)}
                          className="group flex items-center gap-3 rounded-xl border border-line bg-surface/90 p-2 transition hover:border-violet-500/50 hover:bg-surface-2"
                        >
                          <Cover
                            src={rec.coverImage}
                            title={rec.title}
                            resolution={256}
                            sizes="44px"
                            className="h-14 w-10 shrink-0 rounded-md"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-zinc-100 group-hover:text-violet-300">
                              {rec.title}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                              <span className="rounded bg-white/10 px-1.5 py-0.5 uppercase text-zinc-300">
                                {TYPE_LABELS[rec.type] ?? rec.type}
                              </span>
                              <span className={`rounded px-1.5 py-0.5 ring-1 ${STATUS_STYLES[rec.status] ?? ""}`}>
                                {STATUS_LABELS[rec.status] ?? rec.status}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-violet-300" />
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {/* Quick suggestion chips */}
                  {msg.suggestions?.length ? (
                    <div className="flex flex-wrap gap-1.5 pl-9">
                      {msg.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          disabled={sending}
                          onClick={() => handleSend(s)}
                          className="cursor-pointer rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/20 disabled:opacity-50"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}

              {/* Typing indicator */}
              {sending ? (
                <div className="flex items-end gap-2">
                  <div className="relative h-7 w-7 shrink-0">
                    <Image
                      src="/agent_kerwin.png"
                      alt="Agent Kerwin"
                      fill
                      sizes="28px"
                      className="rounded-full object-cover ring-1 ring-violet-400/40"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-line bg-surface-2 px-4 py-3">
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        className="h-1.5 w-1.5 rounded-full bg-violet-400"
                        animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                        transition={{ duration: 0.75, repeat: Infinity, delay: i * 0.14 }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Input bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 border-t border-line/80 bg-surface/80 p-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Agent Kerwin for manhwa…"
                maxLength={1000}
                className="input !py-2.5"
                aria-label="Message Agent Kerwin"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="btn btn-primary h-10 w-10 shrink-0 cursor-pointer !p-0"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Floating launcher button using agent_kerwin.png */}
      <motion.button
        type="button"
        onClick={toggleChat}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        aria-label={open ? "Close Agent Kerwin chat" : "Chat with Agent Kerwin"}
        aria-expanded={open}
        className="group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-2 border-violet-400/70 bg-surface shadow-2xl shadow-violet-900/50 transition hover:border-pink-400"
      >
        <span className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-violet-500/40 to-pink-500/40 opacity-75 blur-md transition group-hover:opacity-100" />
        <div className="relative h-full w-full overflow-hidden rounded-full">
          <Image
            src="/agent_kerwin.png"
            alt="Agent Kerwin"
            fill
            sizes="56px"
            priority
            className="object-cover"
          />
        </div>
        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-background" />
      </motion.button>
    </div>
  );
}
