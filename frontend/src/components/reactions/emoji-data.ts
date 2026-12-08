export interface EmojiItem {
  emoji: string;
  label: string;
  keywords: string[];
}

export interface EmojiCategory {
  id: string;
  label: string;
  items: EmojiItem[];
}

export const QUICK_REACTIONS: EmojiItem[] = [
  { emoji: "👍", label: "Like", keywords: ["thumbs up", "yes", "agree", "good", "nice"] },
  { emoji: "❤️", label: "Love", keywords: ["heart", "love", "favorite"] },
  { emoji: "😂", label: "Haha", keywords: ["laugh", "funny", "lol", "haha"] },
  { emoji: "😮", label: "Wow", keywords: ["surprised", "shock", "omg", "wow"] },
  { emoji: "😢", label: "Sad", keywords: ["cry", "tear", "sad", "feels"] },
  { emoji: "🔥", label: "Fire", keywords: ["lit", "peak", "hot", "hype", "fire"] },
];

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "smileys",
    label: "Smileys",
    items: [
      { emoji: "😀", label: "Grin", keywords: ["smile", "happy", "grin"] },
      { emoji: "😂", label: "Haha", keywords: ["laugh", "lol", "funny"] },
      { emoji: "🤣", label: "ROFL", keywords: ["laugh", "rolling", "hilarious"] },
      { emoji: "🥹", label: "Touched", keywords: ["emotional", "cute", "tears"] },
      { emoji: "😍", label: "Heart Eyes", keywords: ["love", "crush", "simp"] },
      { emoji: "🤩", label: "Starstruck", keywords: ["amazed", "hyped", "awesome"] },
      { emoji: "😎", label: "Cool", keywords: ["sunglasses", "badass", "chill"] },
      { emoji: "🤔", label: "Thinking", keywords: ["theory", "hmm", "curious"] },
      { emoji: "😮", label: "Wow", keywords: ["surprised", "shock", "gasp"] },
      { emoji: "🤯", label: "Mind Blown", keywords: ["plot twist", "crazy", "shock"] },
      { emoji: "😱", label: "Shocked", keywords: ["scream", "cliffhanger", "scared"] },
      { emoji: "😭", label: "Sobbing", keywords: ["cry", "sad", "heartbreak", "peak"] },
      { emoji: "😢", label: "Sad", keywords: ["tear", "sad"] },
      { emoji: "😤", label: "Hmph", keywords: ["triumph", "fired up", "angry"] },
      { emoji: "😡", label: "Angry", keywords: ["mad", "rage", "villain"] },
      { emoji: "🫠", label: "Melting", keywords: ["embarrassed", "blush", "melt"] },
      { emoji: "🫣", label: "Peeking", keywords: ["shy", "nervous", "spoiler"] },
      { emoji: "🫡", label: "Salute", keywords: ["respect", "o7", "salute"] },
      { emoji: "🤡", label: "Clown", keywords: ["clown", "copium", "funny"] },
      { emoji: "💀", label: "Dead", keywords: ["skull", "rip", "dying", "lmao"] },
    ],
  },
  {
    id: "gestures",
    label: "Gestures",
    items: [
      { emoji: "👍", label: "Like", keywords: ["thumbs up", "yes", "agree"] },
      { emoji: "👎", label: "Dislike", keywords: ["thumbs down", "no", "disagree"] },
      { emoji: "👏", label: "Clap", keywords: ["applause", "bravo", "peak"] },
      { emoji: "🙌", label: "Praise", keywords: ["celebrate", "hooray", "hands"] },
      { emoji: "🔥", label: "Fire", keywords: ["lit", "peak", "hype"] },
      { emoji: "💯", label: "100", keywords: ["facts", "perfect", "agree"] },
      { emoji: "🤝", label: "Handshake", keywords: ["deal", "agree", "respect"] },
      { emoji: "🙏", label: "Please", keywords: ["pray", "hope", "thanks"] },
      { emoji: "💪", label: "Strong", keywords: ["flex", "power", "op"] },
      { emoji: "🫶", label: "Heart Hands", keywords: ["love", "support", "cute"] },
      { emoji: "✌️", label: "Peace", keywords: ["victory", "peace"] },
      { emoji: "👀", label: "Eyes", keywords: ["looking", "suspicious", "foreshadowing"] },
    ],
  },
  {
    id: "hearts",
    label: "Hearts",
    items: [
      { emoji: "❤️", label: "Love", keywords: ["red heart", "love"] },
      { emoji: "🩷", label: "Pink Heart", keywords: ["pink", "cute", "romance"] },
      { emoji: "💜", label: "Purple Heart", keywords: ["purple", "violet", "reneverse"] },
      { emoji: "💙", label: "Blue Heart", keywords: ["blue", "chill"] },
      { emoji: "🖤", label: "Black Heart", keywords: ["dark", "edgy"] },
      { emoji: "💔", label: "Broken Heart", keywords: ["sad", "tragic", "pain"] },
      { emoji: "❤️‍🔥", label: "Heart on Fire", keywords: ["passion", "hype", "ship"] },
      { emoji: "💘", label: "Cupid", keywords: ["romance", "ship", "arrow"] },
    ],
  },
  {
    id: "vibes",
    label: "Manga & Vibes",
    items: [
      { emoji: "👑", label: "Crown", keywords: ["king", "queen", "goat", "monarch"] },
      { emoji: "🐐", label: "GOAT", keywords: ["greatest", "goat", "legend"] },
      { emoji: "⚔️", label: "Fight", keywords: ["sword", "battle", "action"] },
      { emoji: "💥", label: "Boom", keywords: ["impact", "explosion", "action"] },
      { emoji: "⚡", label: "Lightning", keywords: ["fast", "power", "hype"] },
      { emoji: "🎉", label: "Party", keywords: ["celebrate", "congrats", "win"] },
      { emoji: "🍿", label: "Popcorn", keywords: ["drama", "watching", "excited"] },
      { emoji: "📚", label: "Reading", keywords: ["books", "manga", "binge"] },
      { emoji: "🧠", label: "Big Brain", keywords: ["theory", "smart", "iq"] },
      { emoji: "💎", label: "Gem", keywords: ["masterpiece", "hidden gem", "peak"] },
      { emoji: "🏆", label: "Trophy", keywords: ["winner", "best", "champion"] },
      { emoji: "🎵", label: "Vibe", keywords: ["music", "vibe", "chill"] },
    ],
  },
];

const LABEL_MAP = new Map<string, string>();
for (const item of QUICK_REACTIONS) LABEL_MAP.set(item.emoji, item.label);
for (const cat of EMOJI_CATEGORIES) {
  for (const item of cat.items) {
    if (!LABEL_MAP.has(item.emoji)) LABEL_MAP.set(item.emoji, item.label);
  }
}

export function getEmojiLabel(emoji: string): string {
  return LABEL_MAP.get(emoji) ?? "React";
}
