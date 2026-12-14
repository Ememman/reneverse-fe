import type { ApiErrorBody, Paginated, PaginationMeta } from "@/types/api";

const DEFAULT_API_BASE_URL = "http://localhost:3001/api";

/** Backend base URL (NestJS uses the global `/api` prefix, default port 3001). */
function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_API_BASE_URL;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  return withScheme.endsWith("/api") ? withScheme : `${withScheme}/api`;
}

export const API_BASE_URL = normalizeApiBaseUrl(
  process.env.NEXT_PUBLIC_API_URL ?? "https://reneverse-be.onrender.com/api",
);

/**
 * Routes MangaDex image URLs through the backend's `GET /api/mangadex/image?url=...`
 * proxy to avoid hotlink/CORS blocks, and resolves relative `/api/...` paths.
 */
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Already a relative backend proxy path like `/api/mangadex/image?url=...`
  if (trimmed.startsWith("/api/")) {
    const origin = API_BASE_URL.replace(/\/api$/, "");
    return `${origin}${trimmed}`;
  }

  // Already pointing at our backend proxy
  if (trimmed.includes("/mangadex/image?")) {
    return trimmed;
  }

  // MangaDex CDN images need the backend image proxy
  if (/^https?:\/\/[^/]*mangadex\.(org|network)\//i.test(trimmed)) {
    return `${API_BASE_URL}/mangadex/image?url=${encodeURIComponent(trimmed)}`;
  }

  return trimmed;
}

export type CoverResolution = 256 | 512 | "original";

const MANGADEX_COVER_RE = /^(https?:\/\/uploads\.mangadex\.org\/covers\/[^/]+\/[^/?#]+?)(?:\.(?:256|512)\.jpg)?$/i;

function withMangaDexCoverSize(targetUrl: string, size: 256 | 512): string {
  const match = targetUrl.match(MANGADEX_COVER_RE);
  if (!match) return targetUrl;
  return `${match[1]}.${size}.jpg`;
}

/**
 * Resolves a manga cover URL and downscales MangaDex covers to a cleaner
 * pre-rendered thumbnail size (`.512.jpg` or `.256.jpg`) so browser downscaling
 * doesn't produce overly sharp/distorted artifacts.
 */
export function resolveCoverUrl(
  url: string | null | undefined,
  resolution: CoverResolution = 512,
): string | null {
  const resolved = resolveImageUrl(url);
  if (!resolved || resolution === "original") return resolved;

  try {
    const parsed = new URL(resolved);
    if (parsed.pathname.endsWith("/mangadex/image")) {
      const inner = parsed.searchParams.get("url");
      if (inner) {
        parsed.searchParams.set("url", withMangaDexCoverSize(inner, resolution));
        return parsed.toString();
      }
    }
  } catch {
    /* fall through to direct check */
  }

  return withMangaDexCoverSize(resolved, resolution);
}

export type ApiErrorKind =
  | "network" // backend unreachable
  | "unauthorized" // 401 – missing/invalid/revoked JWT
  | "forbidden" // 403
  | "not-found" // 404 for a real resource
  | "not-implemented" // 404 because the route doesn't exist yet on the backend
  | "conflict" // 409 – e.g. email already registered
  | "validation" // 400 – class-validator errors
  | "server"; // 5xx / anything else

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly messages: string[];
  readonly body: ApiErrorBody | null;

  constructor(status: number, kind: ApiErrorKind, messages: string[], body: ApiErrorBody | null = null) {
    super(messages[0] ?? "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
    this.messages = messages;
    this.body = body;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function classify(status: number, body: ApiErrorBody | null): ApiErrorKind {
  if (status === 400) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 409) return "conflict";
  if (status === 404) {
    // Nest's default "route not found" message looks like "Cannot GET /api/manga".
    const msg = Array.isArray(body?.message) ? body?.message[0] : body?.message;
    return typeof msg === "string" && /^Cannot (GET|POST|PUT|PATCH|DELETE) /.test(msg)
      ? "not-implemented"
      : "not-found";
  }
  return "server";
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

/**
 * Thin typed wrapper around `fetch` that speaks the backend's conventions:
 * Bearer JWT auth, JSON bodies, and the `AllExceptionsFilter` error shape.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, body, query, headers, ...init } = options;

  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");
  if (body !== undefined) finalHeaders.set("Content-Type", "application/json");
  if (token) finalHeaders.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      cache: "no-store",
      ...init,
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network", [`Cannot reach the API at ${API_BASE_URL}`]);
  }

  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!response.ok) {
    const errorBody = (json && typeof json === "object" ? json : null) as ApiErrorBody | null;
    const raw = errorBody?.message ?? response.statusText ?? "Request failed";
    const messages = (Array.isArray(raw) ? raw : [raw]).map(String);
    throw new ApiError(response.status, classify(response.status, errorBody), messages, errorBody);
  }

  return json as T;
}

/**
 * Accepts either a bare array or a `{ data, meta }` / `{ items, total }` envelope
 * so the UI keeps working whichever pagination style the backend settles on.
 */
export function normalizeList<T>(raw: unknown, fallbackLimit = 24): Paginated<T> {
  if (Array.isArray(raw)) {
    return {
      data: raw as T[],
      meta: { total: raw.length, page: 1, limit: raw.length || fallbackLimit, totalPages: 1 },
    };
  }

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const data = (Array.isArray(obj.data) ? obj.data : Array.isArray(obj.items) ? obj.items : []) as T[];
    const metaSrc = (obj.meta && typeof obj.meta === "object" ? obj.meta : obj) as Record<string, unknown>;
    const total = Number(metaSrc.total ?? data.length);
    const limit = Number(metaSrc.limit ?? fallbackLimit) || fallbackLimit;
    const page = Number(metaSrc.page ?? 1) || 1;
    const totalPages = Number(metaSrc.totalPages ?? Math.max(1, Math.ceil(total / limit)));
    const meta: PaginationMeta = { total, page, limit, totalPages };
    return { data, meta };
  }

  return { data: [], meta: { total: 0, page: 1, limit: fallbackLimit, totalPages: 1 } };
}

/** Result wrapper for server components: never throws, so pages can render graceful states. */
export type Loadable<T> =
  | { ok: true; data: T }
  | { ok: false; error: { kind: ApiErrorKind; status: number; message: string } };

export async function load<T>(fn: () => Promise<T>): Promise<Loadable<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    if (isApiError(error)) {
      return { ok: false, error: { kind: error.kind, status: error.status, message: error.message } };
    }
    return {
      ok: false,
      error: { kind: "server", status: 500, message: error instanceof Error ? error.message : "Unknown error" },
    };
  }
}
