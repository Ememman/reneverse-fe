/**
 * Domain types mirroring `reneverse-be` (live MangaDex UUID IDs + MySQL auth/library).
 * Dates are ISO strings once serialized over JSON.
 */

/* ----------------------------------------------------------------- Users */

export type UserRole = "user" | "admin";

export type ContentRating = "safe" | "teen" | "mature_17_plus" | "adult_18_plus";
export type MangaProvider = "mangadex" | "anilist" | "all";

export const CONTENT_RATINGS: ContentRating[] = [
  "safe",
  "teen",
  "mature_17_plus",
  "adult_18_plus",
];

export interface UserContentPreferences {
  maxContentRating: ContentRating;
  showAdultContent: boolean;
  blurMatureCovers: boolean;
  birthYear: number | null;
  adultVerifiedAt: string | null;
}

export interface ProviderCapabilities {
  metadataDiscovery: boolean;
  coverImages: boolean;
  chapterMetadata: boolean;
  authorizedPages: boolean;
  officialOutboundLinks: boolean;
}

export interface ProviderInfo {
  key: string;
  name: string;
  attribution: string;
  websiteUrl: string;
  enabled: boolean;
  capabilities: ProviderCapabilities;
}

/** `AuthenticatedUser` from `auth.types.ts` (never contains password/tokenVersion). */
export interface User {
  id: string | number;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  contentPreferences?: UserContentPreferences;
  createdAt: string;
  updatedAt: string;
}

/** `AuthResponse` returned by `POST /auth/register` and `POST /auth/login`. */
export interface AuthResponse {
  accessToken: string;
  user: User;
}

/** `RegisterDto` */
export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

/** `LoginDto` */
export interface LoginPayload {
  email: string;
  password: string;
}

/* ---------------------------------------------------------------- Health */

export interface HealthCheckResult {
  status: "ok";
  database: "up";
  timestamp: string;
}

/* ---------------------------------------------------------------- Genres */

export interface Genre {
  id: string | number;
  name: string;
  slug: string;
  group?: string;
  createdAt?: string;
}

export type Tag = Genre;

/* ----------------------------------------------------------------- Manga */

export type MangaType =
  | "manga"
  | "manhwa"
  | "manhua"
  | "webtoon"
  | "comic"
  | "graphic_novel"
  | "doujinshi"
  | "one_shot";
export type MangaStatus = "ongoing" | "completed" | "hiatus" | "cancelled";

export const MANGA_TYPES: MangaType[] = [
  "manga",
  "manhwa",
  "manhua",
  "webtoon",
  "comic",
  "graphic_novel",
  "doujinshi",
  "one_shot",
];
export const MANGA_STATUSES: MangaStatus[] = [
  "ongoing",
  "completed",
  "hiatus",
  "cancelled",
];

export interface Manga {
  /** MangaDex UUID */
  id: string;
  title: string;
  slug?: string;
  type: MangaType;
  status: MangaStatus;
  author: string | null;
  artist: string | null;
  description: string | null;
  coverImage: string | null;
  bannerImage?: string | null;
  releaseYear: number | null;
  contentRating?: ContentRating;
  originalLanguage?: string | null;
  countryOfOrigin?: string | null;
  nativeTitle?: string | null;
  altTitles?: string[];
  provider?: string;
  externalUrl?: string | null;
  averageScore?: number | null;
  createdAt: string;
  updatedAt: string;
  genres?: Genre[];
  tags?: Tag[];
  chapters?: Chapter[];
}

/* -------------------------------------------------------------- Chapters */

export interface ChapterNavItem {
  /** MangaDex Chapter UUID */
  id: string;
  chapterNumber: string;
  title: string | null;
}

export interface ChapterNavigation {
  prevChapter: ChapterNavItem | null;
  nextChapter: ChapterNavItem | null;
}

export interface Chapter {
  /** MangaDex Chapter UUID */
  id: string;
  /** MangaDex Manga UUID */
  mangaId: string;
  /** Display label, e.g. "10.5" or "Prologue". */
  chapterNumber: string;
  /** Decimal serialized as string; controls ordering. */
  sortOrder?: string;
  title: string | null;
  /** Ordered image URLs (fetched from GET /api/chapters/:id/pages). */
  pages?: string[];
  pageCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  manga?: Manga;
  prevChapter?: ChapterNavItem | null;
  nextChapter?: ChapterNavItem | null;
}

/* ------------------------------------------------------ User library data */

export interface Bookmark {
  id: string | number;
  userId: string | number;
  /** MangaDex Manga UUID */
  mangaId: string;
  createdAt: string;
  manga?: Manga;
}

export interface ChapterFavorite {
  id: string;
  userId: string;
  mangaId: string;
  chapterId: string;
  createdAt: string;
  manga: {
    id: string;
    title: string;
    coverImage: string | null;
  };
  chapter: {
    id: string;
    chapterNumber: string;
    title: string | null;
  };
}

export interface ChapterComment {
  id: string;
  chapterId: string;
  mangaId: string;
  userId: string;
  username: string;
  avatarUrl?: string | null;
  content: string;
  parentId: string | null;
  likes: string[];
  likesCount: number;
  reactions?: Record<string, string[]>;
  isSpoiler: boolean;
  createdAt: string;
  updatedAt: string;
  replies?: ChapterComment[];
}

export interface PaginatedChapterComments extends Paginated<ChapterComment> {
  totalCount: number;
}

export type DiscussionCategory = "general" | "theory" | "recommendation" | "review" | "question";
export type DiscussionSort = "latest" | "popular" | "most-replied";

export const DISCUSSION_CATEGORIES: DiscussionCategory[] = [
  "general",
  "theory",
  "recommendation",
  "review",
  "question",
];

export interface DiscussionThread {
  id: string;
  title: string;
  body: string;
  category: DiscussionCategory;
  tags: string[];
  mangaId: string | null;
  mangaTitle: string | null;
  mangaCover: string | null;
  userId: string;
  username: string;
  avatarUrl?: string | null;
  likes: string[];
  likesCount: number;
  reactions?: Record<string, string[]>;
  replyCount: number;
  isPinned: boolean;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiscussionReply {
  id: string;
  threadId: string;
  userId: string;
  username: string;
  avatarUrl?: string | null;
  content: string;
  likes: string[];
  likesCount: number;
  reactions?: Record<string, string[]>;
  createdAt: string;
  updatedAt: string;
}

export interface ReactionToggleResult {
  id: string;
  emoji: string;
  reacted: boolean;
  previousEmoji?: string | null;
  reactions: Record<string, string[]>;
  likes: string[];
  likesCount: number;
}

export interface DiscussionDetail extends DiscussionThread {
  replies: DiscussionReply[];
}

/** One row per user + chapter: which chapters were read/completed. */
export interface ReadingHistory {
  id: string | number;
  userId: string | number;
  /** MangaDex Manga UUID */
  mangaId: string;
  /** MangaDex Chapter UUID */
  chapterId: string;
  isCompleted: boolean;
  lastReadAt: string;
  createdAt: string;
  updatedAt: string;
  manga?: Manga;
  chapter?: Chapter;
}

/** One row per user + manga: the "Continue Reading" resume position. */
export interface ReadingProgress {
  id: string | number;
  userId: string | number;
  /** MangaDex Manga UUID */
  mangaId: string;
  /** MangaDex Chapter UUID */
  chapterId: string;
  currentPage: number;
  updatedAt: string;
  manga?: Manga;
  chapter?: Chapter;
}

/* ------------------------------------------------------------ Pagination */

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface MangaQuery {
  search?: string;
  type?: MangaType;
  status?: MangaStatus;
  genre?: string;
  tags?: string;
  contentRating?: ContentRating;
  provider?: MangaProvider;
  year?: number;
  originalLanguage?: string;
  sort?: "relevance" | "latest" | "title" | "newest" | "popular" | "rating";
  page?: number;
  limit?: number;
}

/* ------------------------------------------------------------------ Chat */

export type ChatRole = "user" | "assistant";

export interface ChatHistoryItem {
  role: ChatRole;
  content: string;
}

export interface ChatRecommendation {
  id: string;
  title: string;
  type: MangaType;
  status: MangaStatus;
  author: string | null;
  coverImage: string | null;
}

export interface ChatResponse {
  reply: string;
  recommendations: ChatRecommendation[];
  suggestions: string[];
  poweredBy: "ai" | "assistant";
}

/* ------------------------------------------------------ Ratings & Stats */

export interface MangaRatingSummary {
  mangaId: string;
  average: number;
  count: number;
}

export interface UserMangaRating extends MangaRatingSummary {
  score: number | null;
}

export interface ReaderStats {
  bookmarksCount: number;
  chaptersRead: number;
  chaptersCompleted: number;
  seriesInProgress: number;
  currentStreakDays: number;
  readerRank: string;
  nextRankAt: number | null;
}

/* ---------------------------------------------------------------- Errors */

/** Shape produced by `AllExceptionsFilter`. */
export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp?: string;
  path?: string;
  [key: string]: unknown;
}
