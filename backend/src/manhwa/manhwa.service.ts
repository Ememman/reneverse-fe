import { Injectable, NotFoundException } from '@nestjs/common';
import type { QueryManhwaDto } from './dto/query-manhwa.dto.js';
import type { Manhwa } from './entities/manhwa.entity.js';

const SEED_MANHWA: Manhwa[] = [
  {
    id: '1',
    slug: 'chronicles-of-the-azure-blade',
    title: 'Chronicles of the Azure Blade',
    synopsis:
      'A disgraced swordsmith discovers a fractured spirit blade that unlocks memories of ancient martial sects.',
    author: 'Han Seo-jun',
    artist: 'Kim Da-eun',
    status: 'ONGOING',
    genres: ['Action', 'Martial Arts', 'Fantasy'],
    rating: 9.4,
    coverAccent: '#2563eb',
    chapters: [
      { number: 3, title: 'Echoes in the Forge', releasedAt: '2026-11-28' },
      { number: 2, title: 'The Broken Crest', releasedAt: '2026-11-21' },
      { number: 1, title: 'Ashes of the Northern Sect', releasedAt: '2026-11-14' },
    ],
  },
  {
    id: '2',
    slug: 'tower-of-glass-horizons',
    title: 'Tower of Glass Horizons',
    synopsis:
      'Every floor of the sky-piercing spire rewrites the laws of gravity, forcing climbers to forge fragile alliances.',
    author: 'Park Ji-hoon',
    artist: 'Lee Min-ji',
    status: 'ONGOING',
    genres: ['Adventure', 'Fantasy', 'Sci-Fi'],
    rating: 9.1,
    coverAccent: '#7c3aed',
    chapters: [
      { number: 2, title: 'Mirrored Staircase', releasedAt: '2026-11-25' },
      { number: 1, title: 'First Ascent', releasedAt: '2026-11-18' },
    ],
  },
  {
    id: '3',
    slug: 'midnight-tea-house-in-seoul',
    title: 'Midnight Tea House in Seoul',
    synopsis:
      'Hidden down an unmarked alley in Bukchon, a quiet tea master brews blends that let visitors revisit one forgotten memory.',
    author: 'Choi Yu-na',
    artist: 'Jung Ha-rin',
    status: 'COMPLETED',
    genres: ['Slice of Life', 'Drama', 'Supernatural'],
    rating: 9.6,
    coverAccent: '#0d9488',
    chapters: [
      { number: 2, title: 'Steeping in Winter Rain', releasedAt: '2026-10-12' },
      { number: 1, title: 'The Paper Lantern Sign', releasedAt: '2026-10-05' },
    ],
  },
];

@Injectable()
export class ManhwaService {
  private readonly items: Manhwa[] = SEED_MANHWA;

  findAll(query: QueryManhwaDto = {}): Manhwa[] {
    const search = query.search?.trim().toLowerCase();
    const genre = query.genre?.trim().toLowerCase();
    const status = query.status?.trim().toUpperCase();

    return this.items.filter((item) => {
      if (
        search &&
        !item.title.toLowerCase().includes(search) &&
        !item.author.toLowerCase().includes(search)
      ) {
        return false;
      }
      if (
        genre &&
        !item.genres.some((itemGenre) => itemGenre.toLowerCase() === genre)
      ) {
        return false;
      }
      if (status && item.status !== status) {
        return false;
      }
      return true;
    });
  }

  findBySlug(slug: string): Manhwa {
    const manhwa = this.items.find((item) => item.slug === slug);
    if (!manhwa) {
      throw new NotFoundException(`Manhwa with slug "${slug}" not found`);
    }
    return manhwa;
  }
}
