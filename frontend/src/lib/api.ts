import type { Manhwa } from "@/types/manhwa";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export interface ManhwaFetchResult<T> {
  data: T;
  apiOnline: boolean;
}

export async function getManhwaList(): Promise<ManhwaFetchResult<Manhwa[]>> {
  try {
    const response = await fetch(`${API_BASE_URL}/manhwa`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return { data: [], apiOnline: false };
    }
    const data = (await response.json()) as Manhwa[];
    return { data, apiOnline: true };
  } catch {
    return { data: [], apiOnline: false };
  }
}

export async function getManhwaBySlug(
  slug: string,
): Promise<ManhwaFetchResult<Manhwa | null>> {
  try {
    const response = await fetch(`${API_BASE_URL}/manhwa/${slug}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return { data: null, apiOnline: response.status === 404 };
    }
    const data = (await response.json()) as Manhwa;
    return { data, apiOnline: true };
  } catch {
    return { data: null, apiOnline: false };
  }
}
