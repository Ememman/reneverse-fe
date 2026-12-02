import type { ManhwaStatus } from '../entities/manhwa.entity.js';

export interface QueryManhwaDto {
  search?: string;
  genre?: string;
  status?: ManhwaStatus;
}
