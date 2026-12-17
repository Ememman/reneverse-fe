import type {
  AuthResponse,
  Bookmark,
  Chapter,
  ChapterComment,
  ChapterFavorite,
  ChapterNavigation,
  ChatHistoryItem,
  ChatResponse,
  DiscussionCategory,
  DiscussionDetail,
  DiscussionReply,
  DiscussionSort,
  DiscussionThread,
  Genre,
  HealthCheckResult,
  LoginPayload,
  Manga,
  MangaQuery,
  MangaRatingSummary,
  Paginated,
  PaginatedChapterComments,
  ProviderInfo,
  ReactionToggleResult,
  ReaderStats,
  ReadingHistory,
  ReadingProgress,
  RegisterPayload,
  Tag,
  User,
  UserContentPreferences,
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

  /** `PATCH /api/auth/me` – updates the authenticated user's profile. */
  updateProfile(token: string, payload: { avatarUrl?: string | null }): Promise<User> {
    return apiRequest<User>("/auth/me", { method: "PATCH", token, body: payload });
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

export const tagsApi = {
  /** `GET /api/tags?group=` */
  list(group?: string): Promise<Tag[]> {
    return apiRequest<unknown>("/tags", { query: { group } }).then((raw) => normalizeList<Tag>(raw).data);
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
  async list(query: MangaQuery = {}, token?: string | null): Promise<Paginated<Manga>> {
    const limit = query.limit ?? 20;
    const raw = await apiRequest<unknown>("/manga", {
      token,
      query: {
        search: query.search,
        genre: query.genre,
        tags: query.tags,
        status: query.status,
        type: query.type,
        contentRating: query.contentRating,
        provider: query.provider,
        year: query.year,
        originalLanguage: query.originalLanguage,
        sort: query.sort,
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
  async related(mangaId: string, limit = 6, token?: string | null): Promise<Manga[]> {
    const raw = await apiRequest<unknown>(`/manga/${encodeURIComponent(mangaId)}/related`, {
      token,
      query: { limit },
    });
    return normalizeList<Manga>(raw, limit).data;
  },

  /** `GET /api/manga/random` – random safe/suggestive MangaDex title */
  random(): Promise<Manga> {
    return apiRequest<Manga>("/manga/random");
  },

  /** `GET /api/manga/:id` (MangaDex UUID) */
  getById(id: string, token?: string | null): Promise<Manga> {
    return apiRequest<Manga>(`/manga/${encodeURIComponent(id)}`, { token });
  },

  /** `GET /api/manga/:id/chapters` (MangaDex UUID) → `{ mangaId, total, chapters }` */
  async chapters(mangaId: string, token?: string | null): Promise<Chapter[]> {
    const raw = await apiRequest<unknown>(`/manga/${encodeURIComponent(mangaId)}/chapters`, { token });
    if (raw && typeof raw === "object" && Array.isArray((raw as { chapters?: unknown }).chapters)) {
      return (raw as { chapters: Chapter[] }).chapters;
    }
    return normalizeList<Chapter>(raw).data;
  },

  /** `GET /api/chapters/:id` (MangaDex Chapter UUID) */
  chapterDetail(chapterId: string, token?: string | null): Promise<Chapter> {
    return apiRequest<Chapter>(`/chapters/${encodeURIComponent(chapterId)}`, { token });
  },

  /** `GET /api/chapters/:id/navigation` (MangaDex Chapter UUID) */
  chapterNavigation(chapterId: string, token?: string | null): Promise<ChapterNavigation> {
    return apiRequest<ChapterNavigation>(`/chapters/${encodeURIComponent(chapterId)}/navigation`, { token });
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

export const providersApi = {
  /** `GET /api/providers` – active content providers & capabilities */
  list(): Promise<ProviderInfo[]> {
    return apiRequest<ProviderInfo[]>("/providers");
  },
};

export const contentPreferencesApi = {
  /** `GET /api/users/content-preferences` */
  get(token: string): Promise<UserContentPreferences> {
    return apiRequest<UserContentPreferences>("/users/content-preferences", { token });
  },
  /** `PATCH /api/users/content-preferences` */
  update(
    token: string,
    payload: Partial<Pick<UserContentPreferences, "maxContentRating" | "showAdultContent" | "blurMatureCovers" | "birthYear">>,
  ): Promise<UserContentPreferences> {
    return apiRequest<UserContentPreferences>("/users/content-preferences", {
      method: "PATCH",
      token,
      body: payload,
    });
  },
};

/* ==========================================================================
 * Chapter Favorites, Chapter Comments & Discussions
 * ======================================================================== */

export const chapterFavoritesApi = {
  async list(token: string, mangaId?: string): Promise<ChapterFavorite[]> {
    const raw = await apiRequest<unknown>("/chapter-favorites", {
      token,
      query: { mangaId, limit: 100 },
    });
    return normalizeList<ChapterFavorite>(raw, 100).data;
  },
  async add(
    token: string,
    chapterId: string,
    meta?: {
      mangaId?: string;
      mangaTitle?: string;
      mangaCover?: string | null;
      chapterNumber?: string;
      chapterTitle?: string | null;
    },
  ): Promise<ChapterFavorite> {
    const res = await apiRequest<{ favorited: true; favorite: ChapterFavorite }>(
      `/chapter-favorites/${encodeURIComponent(chapterId)}`,
      { method: "POST", token, body: meta },
    );
    return res.favorite;
  },
  remove(token: string, chapterId: string): Promise<{ favorited: false; message: string }> {
    return apiRequest<{ favorited: false; message: string }>(
      `/chapter-favorites/${encodeURIComponent(chapterId)}`,
      { method: "DELETE", token },
    );
  },
};

export const chapterCommentsApi = {
  list(
    chapterId: string,
    query: { sort?: "newest" | "oldest" | "top"; page?: number; limit?: number } = {},
  ): Promise<PaginatedChapterComments> {
    return apiRequest<PaginatedChapterComments>(`/chapters/${encodeURIComponent(chapterId)}/comments`, {
      query,
    });
  },
  create(
    token: string,
    chapterId: string,
    payload: { mangaId: string; content: string; parentId?: string; isSpoiler?: boolean },
  ): Promise<ChapterComment> {
    return apiRequest<ChapterComment>(`/chapters/${encodeURIComponent(chapterId)}/comments`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  update(
    token: string,
    commentId: string,
    payload: { content?: string; isSpoiler?: boolean },
  ): Promise<ChapterComment> {
    return apiRequest<ChapterComment>(`/chapters/comments/${encodeURIComponent(commentId)}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  remove(token: string, commentId: string): Promise<{ deleted: true; id: string }> {
    return apiRequest<{ deleted: true; id: string }>(`/chapters/comments/${encodeURIComponent(commentId)}`, {
      method: "DELETE",
      token,
    });
  },
  toggleLike(
    token: string,
    commentId: string,
  ): Promise<{ id: string; liked: boolean; likesCount: number; likes: string[] }> {
    return apiRequest<{ id: string; liked: boolean; likesCount: number; likes: string[] }>(
      `/chapters/comments/${encodeURIComponent(commentId)}/like`,
      { method: "POST", token },
    );
  },
  toggleReaction(token: string, commentId: string, emoji: string): Promise<ReactionToggleResult> {
    return apiRequest<ReactionToggleResult>(
      `/chapters/comments/${encodeURIComponent(commentId)}/reactions`,
      { method: "POST", token, body: { emoji } },
    );
  },
};

export const discussionsApi = {
  list(
    query: {
      mangaId?: string;
      category?: DiscussionCategory;
      tag?: string;
      search?: string;
      sort?: DiscussionSort;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<Paginated<DiscussionThread>> {
    return apiRequest<Paginated<DiscussionThread>>("/discussions", { query });
  },
  getById(id: string): Promise<DiscussionDetail> {
    return apiRequest<DiscussionDetail>(`/discussions/${encodeURIComponent(id)}`);
  },
  create(
    token: string,
    payload: {
      title: string;
      body: string;
      category?: DiscussionCategory;
      tags?: string[];
      mangaId?: string;
      mangaTitle?: string;
      mangaCover?: string | null;
    },
  ): Promise<DiscussionThread> {
    return apiRequest<DiscussionThread>("/discussions", { method: "POST", token, body: payload });
  },
  remove(token: string, id: string): Promise<{ deleted: true; id: string }> {
    return apiRequest<{ deleted: true; id: string }>(`/discussions/${encodeURIComponent(id)}`, {
      method: "DELETE",
      token,
    });
  },
  toggleLike(
    token: string,
    id: string,
  ): Promise<{ id: string; liked: boolean; likesCount: number; likes: string[] }> {
    return apiRequest<{ id: string; liked: boolean; likesCount: number; likes: string[] }>(
      `/discussions/${encodeURIComponent(id)}/like`,
      { method: "POST", token },
    );
  },
  toggleReaction(token: string, id: string, emoji: string): Promise<ReactionToggleResult> {
    return apiRequest<ReactionToggleResult>(`/discussions/${encodeURIComponent(id)}/reactions`, {
      method: "POST",
      token,
      body: { emoji },
    });
  },
  addReply(token: string, id: string, content: string): Promise<DiscussionReply> {
    return apiRequest<DiscussionReply>(`/discussions/${encodeURIComponent(id)}/replies`, {
      method: "POST",
      token,
      body: { content },
    });
  },
  removeReply(token: string, id: string, replyId: string): Promise<{ deleted: true; id: string }> {
    return apiRequest<{ deleted: true; id: string }>(
      `/discussions/${encodeURIComponent(id)}/replies/${encodeURIComponent(replyId)}`,
      { method: "DELETE", token },
    );
  },
  toggleReplyLike(
    token: string,
    id: string,
    replyId: string,
  ): Promise<{ id: string; liked: boolean; likesCount: number; likes: string[] }> {
    return apiRequest<{ id: string; liked: boolean; likesCount: number; likes: string[] }>(
      `/discussions/${encodeURIComponent(id)}/replies/${encodeURIComponent(replyId)}/like`,
      { method: "POST", token },
    );
  },
  toggleReplyReaction(
    token: string,
    id: string,
    replyId: string,
    emoji: string,
  ): Promise<ReactionToggleResult> {
    return apiRequest<ReactionToggleResult>(
      `/discussions/${encodeURIComponent(id)}/replies/${encodeURIComponent(replyId)}/reactions`,
      { method: "POST", token, body: { emoji } },
    );
  },
};

/* ==========================================================================
 * Reading Guide (Kerwin Noha)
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
