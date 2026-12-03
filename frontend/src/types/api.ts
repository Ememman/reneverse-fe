/**
 * Domain types mirroring the entities/DTOs in `reneverse-be`.
 * Dates are ISO strings once serialized over JSON.
 */

/* ----------------------------------------------------------------- Users */

export type UserRole = "user" | "admin";

/** `AuthenticatedUser` from `auth.types.ts` (never contains password/tokenVersion). */
export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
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
  id: number;
  name: string;
  slug: string;
  createdAt?: string;
}

/* ----------------------------------------------------------------- Manga */

export type MangaType = "manga" | "manhwa" | "manhua" | "comic";
export type MangaStatus = "ongoing" | "completed" | "hiatus" | "cancelled";

export const MANGA_TYPES: MangaType[] = ["manga", "manhwa", "manhua", "comic"];
export const MANGA_STATUSES: MangaStatus[] = [
  "ongoing",
  "completed",
  "hiatus",
  "cancelled",
];

export interface Manga {
  id: number;
  title: string;
  slug: string;
  type: MangaType;
  status: MangaStatus;
  author: string | null;
  artist: string | null;
  description: string | null;
  coverImage: string | null;
  releaseYear: number | null;
  createdAt: string;
  updatedAt: string;
  genres?: Genre[];
  chapters?: Chapter[];
}

/* -------------------------------------------------------------- Chapters */

export interface Chapter {
  id: number;
  mangaId: number;
  /** Display label, e.g. "10.5" or "Prologue". */
  chapterNumber: string;
  /** Decimal serialized as string; controls ordering. */
  sortOrder: string;
  title: string | null;
  /** Ordered image URLs (may be omitted in list responses). */
  pages?: string[];
  pageCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  manga?: Manga;
}

/* ------------------------------------------------------ User library data */

export interface Bookmark {
  id: number;
  userId: number;
  mangaId: number;
  createdAt: string;
  manga?: Manga;
}

/** One row per user + chapter: which chapters were read/completed. */
export interface ReadingHistory {
  id: number;
  userId: number;
  mangaId: number;
  chapterId: number;
  isCompleted: boolean;
  lastReadAt: string;
  createdAt: string;
  updatedAt: string;
  manga?: Manga;
  chapter?: Chapter;
}

/** One row per user + manga: the "Continue Reading" resume position. */
export interface ReadingProgress {
  id: number;
  userId: number;
  mangaId: number;
  chapterId: number;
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
  sort?: "latest" | "title" | "newest";
  page?: number;
  limit?: number;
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
