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
 * Implemented in reneverse-be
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
 * Catalog / library endpoints.
 *
 * The entities for these modules (Manga, Chapter, Genre, Bookmark,
 * ReadingHistory, ReadingProgress) exist in reneverse-be, but their
 * controllers are not written yet. The paths below are the contract the UI
 * expects; when a route is missing the client raises `kind: "not-implemented"`
 * and the UI shows a friendly notice instead of crashing.
 * ======================================================================== */

export const genresApi = {
  list(): Promise<Genre[]> {
    return apiRequest<unknown>("/genres").then((raw) => normalizeList<Genre>(raw).data);
  },
};

export const mangaApi = {
  /** `GET /api/manga?search=&type=&status=&genre=&sort=&page=&limit=` */
  async list(query: MangaQuery = {}): Promise<Paginated<Manga>> {
    const limit = query.limit ?? 24;
    const raw = await apiRequest<unknown>("/manga", { query: { ...query, limit } });
    return normalizeList<Manga>(raw, limit);
  },

  /** `GET /api/manga/:slug` (with `genres` relation) */
  getBySlug(slug: string): Promise<Manga> {
    return apiRequest<Manga>(`/manga/${encodeURIComponent(slug)}`);
  },

  /** `GET /api/manga/:slug/chapters` – ordered list, `pages` may be omitted. */
  async chapters(slug: string): Promise<Chapter[]> {
    const raw = await apiRequest<unknown>(`/manga/${encodeURIComponent(slug)}/chapters`);
    return normalizeList<Chapter>(raw).data;
  },

  /** `GET /api/manga/:slug/chapters/:chapterNumber` – includes `pages`. */
  chapter(slug: string, chapterNumber: string): Promise<Chapter> {
    return apiRequest<Chapter>(
      `/manga/${encodeURIComponent(slug)}/chapters/${encodeURIComponent(chapterNumber)}`,
    );
  },
};

export const bookmarksApi = {
  /** `GET /api/bookmarks` (with `manga` relation) */
  async list(token: string): Promise<Bookmark[]> {
    const raw = await apiRequest<unknown>("/bookmarks", { token });
    return normalizeList<Bookmark>(raw).data;
  },
  /** `POST /api/bookmarks { mangaId }` */
  add(token: string, mangaId: number): Promise<Bookmark> {
    return apiRequest<Bookmark>("/bookmarks", { method: "POST", token, body: { mangaId } });
  },
  /** `DELETE /api/bookmarks/:mangaId` */
  remove(token: string, mangaId: number): Promise<unknown> {
    return apiRequest<unknown>(`/bookmarks/${mangaId}`, { method: "DELETE", token });
  },
};

export const progressApi = {
  /** `GET /api/reading-progress` – "Continue Reading" list (with manga + chapter). */
  async list(token: string): Promise<ReadingProgress[]> {
    const raw = await apiRequest<unknown>("/reading-progress", { token });
    return normalizeList<ReadingProgress>(raw).data;
  },
  /** `GET /api/reading-progress/:mangaId` – resume point for one series (404/null if none). */
  get(token: string, mangaId: number): Promise<ReadingProgress | null> {
    return apiRequest<ReadingProgress | null>(`/reading-progress/${mangaId}`, { token });
  },
  /** `PUT /api/reading-progress { mangaId, chapterId, currentPage }` – upsert. */
  save(
    token: string,
    payload: { mangaId: number; chapterId: number; currentPage: number },
  ): Promise<ReadingProgress> {
    return apiRequest<ReadingProgress>("/reading-progress", { method: "PUT", token, body: payload });
  },
};

export const historyApi = {
  /** `GET /api/reading-history?mangaId=` */
  async list(token: string, mangaId?: number): Promise<ReadingHistory[]> {
    const raw = await apiRequest<unknown>("/reading-history", { token, query: { mangaId } });
    return normalizeList<ReadingHistory>(raw).data;
  },
  /** `POST /api/reading-history { mangaId, chapterId, isCompleted }` – upsert per chapter. */
  record(
    token: string,
    payload: { mangaId: number; chapterId: number; isCompleted: boolean },
  ): Promise<ReadingHistory> {
    return apiRequest<ReadingHistory>("/reading-history", { method: "POST", token, body: payload });
  },
};
