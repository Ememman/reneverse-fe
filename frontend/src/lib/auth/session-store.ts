import type { User } from "@/types/api";

/**
 * Tiny localStorage-backed session store for the backend's Bearer JWT.
 * Designed for `useSyncExternalStore`, so it stays in sync across tabs too.
 */

const STORAGE_KEY = "reneverse.session";

export interface Session {
  token: string;
  user: User;
}

export interface SessionSnapshot {
  hydrated: boolean;
  session: Session | null;
}

const SERVER_SNAPSHOT: SessionSnapshot = { hydrated: false, session: null };

let cachedRaw: string | null | undefined;
let cachedSnapshot: SessionSnapshot = { hydrated: true, session: null };
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Session>;
    const hasValidId =
      (typeof value.user?.id === "string" && value.user.id.length > 0) ||
      typeof value.user?.id === "number";
    if (typeof value.token === "string" && value.user && hasValidId) {
      return value as Session;
    }
  } catch {
    /* ignore corrupted storage */
  }
  return null;
}

function emit() {
  for (const listener of listeners) listener();
}

export const sessionStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },

  getSnapshot(): SessionSnapshot {
    const raw = read();
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedSnapshot = { hydrated: true, session: parse(raw) };
    }
    return cachedSnapshot;
  },

  getServerSnapshot(): SessionSnapshot {
    return SERVER_SNAPSHOT;
  },

  set(session: Session | null) {
    try {
      if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable (private mode) – session lives only in memory */
    }
    emit();
  },

  updateUser(user: User) {
    const current = parse(read());
    if (current) this.set({ ...current, user });
  },

  /** Read the token outside React (e.g. inside event handlers). */
  getToken(): string | null {
    return parse(read())?.token ?? null;
  },
};
