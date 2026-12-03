import type {
  AuthResponse,
  Bookmark,
  Chapter,
  Genre,
  HealthCheckResult,
  LoginPayload,
  Manga,
  MangaQuery,
  Paginated,
  ReadingHistory,
  ReadingProgress,
  RegisterPayload,
  User,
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
 * Catalog: Genres, Manga & Chapters
 * ======================================================================== */

export const genresApi = {
  /** `GET /api/genres` */
  list(): Promise<Genre[]> {
    return apiRequest<unknown>("/genres").then((raw) => normalizeList<Genre>(raw).data);
  },
};

export interface ChapterPagesResult {
  id: number;
  mangaId: number;
  chapterNumber: string;
  title: string | null;
  pageCount: number;
  pages: string[];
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

  /** `GET /api/manga/:identifier` (slug or numeric id, includes genres + chapters) */
  getBySlug(slug: string): Promise<Manga> {
    return apiRequest<Manga>(`/manga/${encodeURIComponent(slug)}`);
  },

  /** `GET /api/manga/:identifier/chapters` → `{ mangaId, total, chapters }` */
  async chapters(slug: string): Promise<Chapter[]> {
    const raw = await apiRequest<unknown>(`/manga/${encodeURIComponent(slug)}/chapters`);
    if (raw && typeof raw === "object" && Array.isArray((raw as { chapters?: unknown }).chapters)) {
      return (raw as { chapters: Chapter[] }).chapters;
    }
    return normalizeList<Chapter>(raw).data;
  },

  /** `GET /api/chapters/:id` – chapter metadata + prev/next */
  chapterDetail(chapterId: number): Promise<Chapter> {
    return apiRequest<Chapter>(`/chapters/${chapterId}`);
  },

  /** `GET /api/chapters/:id/pages` – protected by JwtAuthGuard */
  chapterPages(chapterId: number, token: string): Promise<ChapterPagesResult> {
    return apiRequest<ChapterPagesResult>(`/chapters/${chapterId}/pages`, { token });
  },
};

/* ==========================================================================
 * User Library: Bookmarks, Progress & History
 * ======================================================================== */

export const bookmarksApi = {
  /** `GET /api/bookmarks` → `{ data, meta }` */
  async list(token: string): Promise<Bookmark[]> {
    const raw = await apiRequest<unknown>("/bookmarks", { token });
    return normalizeList<Bookmark>(raw).data;
  },
  /** `POST /api/bookmarks/:mangaId` */
  async add(token: string, mangaId: number): Promise<Bookmark> {
    const res = await apiRequest<{ bookmarked: true; bookmark: Bookmark }>(`/bookmarks/${mangaId}`, {
      method: "POST",
      token,
    });
    return res.bookmark;
  },
  /** `DELETE /api/bookmarks/:mangaId` */
  remove(token: string, mangaId: number): Promise<unknown> {
    return apiRequest<unknown>(`/bookmarks/${mangaId}`, { method: "DELETE", token });
  },
};

export const progressApi = {
  /** `GET /api/progress` – "Continue Reading" list */
  async list(token: string): Promise<ReadingProgress[]> {
    const raw = await apiRequest<unknown>("/progress", { token });
    return normalizeList<ReadingProgress>(raw).data;
  },
  /** `GET /api/progress/:mangaId` → `{ mangaId, progress: ReadingProgress | null }` */
  async get(token: string, mangaId: number): Promise<ReadingProgress | null> {
    const res = await apiRequest<{ mangaId: number; progress: ReadingProgress | null } | ReadingProgress | null>(
      `/progress/${mangaId}`,
      { token },
    );
    if (res && typeof res === "object" && "progress" in res) return res.progress;
    return res;
  },
  /**
   * `PUT /api/progress { chapterId, currentPage, isCompleted? }`
   * Atomically updates both `reading_progress` and `reading_history`.
   */
  async save(
    token: string,
    payload: { chapterId: number; currentPage: number; isCompleted?: boolean },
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
  /** `GET /api/history?mangaId=` */
  async list(token: string, mangaId?: number): Promise<ReadingHistory[]> {
    const raw = await apiRequest<unknown>("/history", { token, query: { mangaId } });
    return normalizeList<ReadingHistory>(raw).data;
  },
};
