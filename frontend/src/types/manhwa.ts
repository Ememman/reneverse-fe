export type ManhwaStatus = "ONGOING" | "COMPLETED" | "HIATUS";

export interface ChapterSummary {
  number: number;
  title: string;
  releasedAt: string;
}

export interface Manhwa {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  author: string;
  artist: string;
  status: ManhwaStatus;
  genres: string[];
  rating: number;
  coverAccent: string;
  chapters: ChapterSummary[];
}
