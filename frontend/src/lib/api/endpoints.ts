import type {
  AuthResponse,
  Bookmark,
  Chapter,
  ChapterNavigation,
  ChatHistoryItem,
  ChatResponse,
  Genre,
  HealthCheckResult,
  LoginPayload,
  Manga,
  MangaQuery,
  MangaRatingSummary,
  Paginated,
  ReaderStats,
  ReadingHistory,
  ReadingProgress,
  RegisterPayload,
  User,
  UserMangaRating,
} from "@/types/api";
import { apiRequest, normalizeList } from "./client";

/* ==========================================================================
 * Health & Auth
 * ======================================================================== */

/** `GET /api/health` – pings MySQL via `SELECT 1`. */
export function getHealth(): Promise<HealthCheckResult> {
  return apiRequest<HealthCheckResult>("/health");
}

export const authApi = {
  /** `POST /api/auth/register` → 201 AuthResponse | 409 conflict | 400 validation */
  register(payload: RegisterPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/register", { method: "POST", body: payload });
  },

  /** `POST /api/auth/login` → 200 AuthResponse | 401 invalid credentials */
  login(payload: LoginPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/login", { method: "POST", body: payload });
  },

  /** `POST /api/auth/logout` – bumps `tokenVersion`, revoking every issued JWT. */
  logout(token: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/auth/logout", { method: "POST", token });
  },

  /** `GET /api/auth/me` – validates the token and returns the safe user. */
  me(token: string): Promise<User> {
    return apiRequest<User>("/auth/me", { token });
  },
};

/* ==========================================================================
 * Catalog: Genres, Manga & Chapters (live MangaDex, UUID IDs)
 * ======================================================================== */

export const genresApi = {
  /** `GET /api/genres` */
  list(): Promise<Genre[]> {
    return apiRequest<unknown>("/genres").then((raw) => normalizeList<Genre>(raw).data);
  },
};

export interface ChapterPagesResult {
  id: string;
  mangaId: string;
  chapterNumber: string;
  title: string | null;
  pageCount: number;
  pages: string[];
  prevChapter?: { id: string; chapterNumber: string; title: string | null } | null;
  nextChapter?: { id: string; chapterNumber: string; title: string | null } | null;
}

export const mangaApi = {
  /**
   * `GET /api/manga?search=&type=&status=&genre=&page=&limit=`
   * Only sends whitelisted `MangaQueryDto` params (`forbidNonWhitelisted: true`).
   */
  async list(query: MangaQuery = {}): Promise<Paginated<Manga>> {
    const limit = query.limit ?? 20;
    const raw = await apiRequest<unknown>("/manga", {
      query: {
        search: query.search,
        genre: query.genre,
        status: query.status,
        type: query.type,
        page: query.page,
        limit,
      },
    });
    return normalizeList<Manga>(raw, limit);
  },

  /** `GET /api/manga/trending` – top followed MangaDex series */
  async trending(limit = 10): Promise<Manga[]> {
    const raw = await apiRequest<unknown>("/manga/trending", { query: { limit } });
    return normalizeList<Manga>(raw, limit).data;
  },

  /** `GET /api/manga/:id/related` – similar genre recommendations */
  async related(mangaId: string, limit = 6): Promise<Manga[]> {
    const raw = await apiRequest<unknown>(`/manga/${encodeURIComponent(mangaId)}/related`, { query: { limit } });
    return normalizeList<Manga>(raw, limit).data;
  },

  /** `GET /api/manga/random` – random safe/suggestive MangaDex title */
  random(): Promise<Manga> {
    return apiRequest<Manga>("/manga/random");
  },

  /** `GET /api/manga/:id` (MangaDex UUID) */
  getById(id: string): Promise<Manga> {
    return apiRequest<Manga>(`/manga/${encodeURIComponent(id)}`);
  },

  /** `GET /api/manga/:id/chapters` (MangaDex UUID) → `{ mangaId, total, chapters }` */
  async chapters(mangaId: string): Promise<Chapter[]> {
    const raw = await apiRequest<unknown>(`/manga/${encodeURIComponent(mangaId)}/chapters`);
    if (raw && typeof raw === "object" && Array.isArray((raw as { chapters?: unknown }).chapters)) {
      return (raw as { chapters: Chapter[] }).chapters;
    }
    return normalizeList<Chapter>(raw).data;
  },

  /** `GET /api/chapters/:id` (MangaDex Chapter UUID) */
  chapterDetail(chapterId: string): Promise<Chapter> {
    return apiRequest<Chapter>(`/chapters/${encodeURIComponent(chapterId)}`);
  },

  /** `GET /api/chapters/:id/navigation` (MangaDex Chapter UUID) */
  chapterNavigation(chapterId: string): Promise<ChapterNavigation> {
    return apiRequest<ChapterNavigation>(`/chapters/${encodeURIComponent(chapterId)}/navigation`);
  },

  /** `GET /api/chapters/:id/pages` (public or authenticated) */
  chapterPages(chapterId: string, token?: string | null): Promise<ChapterPagesResult> {
    return apiRequest<ChapterPagesResult>(`/chapters/${encodeURIComponent(chapterId)}/pages`, { token });
  },
};

/* ==========================================================================
 * User Library: Bookmarks, Progress & History (UUID mangaId / chapterId)
 * ======================================================================== */

export const bookmarksApi = {
  /** `GET /api/bookmarks` → `{ data, meta }` */
  async list(token: string): Promise<Bookmark[]> {
    const raw = await apiRequest<unknown>("/bookmarks", { token });
    return normalizeList<Bookmark>(raw).data;
  },
  /** `POST /api/bookmarks/:mangaId` (UUID) */
  async add(token: string, mangaId: string): Promise<Bookmark> {
    const res = await apiRequest<{ bookmarked: true; bookmark: Bookmark }>(
      `/bookmarks/${encodeURIComponent(mangaId)}`,
      { method: "POST", token },
    );
    return res.bookmark;
  },
  /** `DELETE /api/bookmarks/:mangaId` (UUID) */
  remove(token: string, mangaId: string): Promise<unknown> {
    return apiRequest<unknown>(`/bookmarks/${encodeURIComponent(mangaId)}`, {
      method: "DELETE",
      token,
    });
  },
};

export const progressApi = {
  /** `GET /api/progress` – "Continue Reading" list */
  async list(token: string): Promise<ReadingProgress[]> {
    const raw = await apiRequest<unknown>("/progress", { token });
    return normalizeList<ReadingProgress>(raw).data;
  },
  /** `GET /api/progress/:mangaId` (UUID) → `{ mangaId, progress: ReadingProgress | null }` */
  async get(token: string, mangaId: string): Promise<ReadingProgress | null> {
    const res = await apiRequest<{ mangaId: string; progress: ReadingProgress | null } | ReadingProgress | null>(
      `/progress/${encodeURIComponent(mangaId)}`,
      { token },
    );
    if (res && typeof res === "object" && "progress" in res) return res.progress;
    return res;
  },
  /**
   * `PUT /api/progress { chapterId (UUID), currentPage, isCompleted? }`
   * Atomically updates both `reading_progress` and `reading_history`.
   */
  async save(
    token: string,
    payload: { chapterId: string; currentPage: number; isCompleted?: boolean },
  ): Promise<ReadingProgress> {
    const res = await apiRequest<{ progress: ReadingProgress; history: ReadingHistory }>("/progress", {
      method: "PUT",
      token,
      body: payload,
    });
    return res.progress;
  },
};

export const historyApi = {
  /** `GET /api/history?mangaId=` (optional UUID) */
  async list(token: string, mangaId?: string): Promise<ReadingHistory[]> {
    const raw = await apiRequest<unknown>("/history", { token, query: { mangaId } });
    return normalizeList<ReadingHistory>(raw).data;
  },
  /** `DELETE /api/history/:chapterId` */
  remove(token: string, chapterId: string): Promise<{ deleted: boolean }> {
    return apiRequest<{ deleted: boolean }>(`/history/${encodeURIComponent(chapterId)}`, {
      method: "DELETE",
      token,
    });
  },
  /** `DELETE /api/history` */
  clear(token: string): Promise<{ deletedCount: number }> {
    return apiRequest<{ deletedCount: number }>("/history", {
      method: "DELETE",
      token,
    });
  },
};

/* ==========================================================================
 * Ratings & Reader Stats
 * ======================================================================== */

export const ratingsApi = {
  summary(mangaId: string): Promise<MangaRatingSummary> {
    return apiRequest<MangaRatingSummary>(`/ratings/${encodeURIComponent(mangaId)}`);
  },
  mine(token: string, mangaId: string): Promise<{ mangaId: string; score: number | null }> {
    return apiRequest<{ mangaId: string; score: number | null }>(`/ratings/${encodeURIComponent(mangaId)}/me`, { token });
  },
  rate(token: string, mangaId: string, score: number): Promise<UserMangaRating> {
    return apiRequest<UserMangaRating>(`/ratings/${encodeURIComponent(mangaId)}`, {
      method: "PUT",
      token,
      body: { score },
    });
  },
  remove(token: string, mangaId: string): Promise<UserMangaRating> {
    return apiRequest<UserMangaRating>(`/ratings/${encodeURIComponent(mangaId)}`, {
      method: "DELETE",
      token,
    });
  },
};

export const statsApi = {
  /** `GET /api/users/stats` – bookmarks, chapters read, streak, and reader rank */
  mine(token: string): Promise<ReaderStats> {
    return apiRequest<ReaderStats>("/users/stats", { token });
  },
};

/* ==========================================================================
 * Chat Agent (Agent Kerwin)
 * ======================================================================== */

export const chatApi = {
  /** `POST /api/chat` – public assistant grounded in live MangaDex catalog */
  send(message: string, history?: ChatHistoryItem[]): Promise<ChatResponse> {
    return apiRequest<ChatResponse>("/chat", {
      method: "POST",
      body: history?.length ? { message, history } : { message },
    });
  },
};
