"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ApiError, isApiError } from "@/lib/api/client";

interface QueryState<T> {
  key: string;
  data?: T;
  error?: ApiError;
}

export interface AuthedQuery<T> {
  data: T | undefined;
  error: ApiError | undefined;
  loading: boolean;
  /** True when no session exists (query was skipped). */
  anonymous: boolean;
  reload: () => void;
}

/**
 * Runs `fetcher(token)` whenever the session token or `key` changes.
 * Pass `key = null` to skip. Automatically clears the session on 401.
 */
export function useAuthedQuery<T>(key: string | null, fetcher: (token: string) => Promise<T>): AuthedQuery<T> {
  const { token, status, clearSession } = useAuth();
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<QueryState<T> | null>(null);

  const requestKey = token && key ? `${key}::${nonce}::${token.slice(-12)}` : null;

  const run = useEffectEvent((activeToken: string, onDone: (s: Omit<QueryState<T>, "key">) => void) => {
    fetcher(activeToken).then(
      (data) => onDone({ data }),
      (error: unknown) => {
        const apiError = isApiError(error) ? error : new ApiError(500, "server", [String(error)]);
        if (apiError.kind === "unauthorized") clearSession();
        onDone({ error: apiError });
      },
    );
  });

  useEffect(() => {
    if (!requestKey || !token) return;
    let cancelled = false;
    run(token, (result) => {
      if (!cancelled) setState({ key: requestKey, ...result });
    });
    return () => {
      cancelled = true;
    };
  }, [requestKey, token]);

  const settled = state !== null && state.key === requestKey;

  return {
    data: requestKey ? state?.data : undefined,
    error: settled ? state?.error : undefined,
    loading: status === "loading" || (requestKey !== null && !settled),
    anonymous: status === "anonymous",
    reload: () => setNonce((n) => n + 1),
  };
}
