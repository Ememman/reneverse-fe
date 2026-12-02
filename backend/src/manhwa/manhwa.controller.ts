import { Controller, Get, Param, Query } from '@nestjs/common';
import type { QueryManhwaDto } from './dto/query-manhwa.dto.js';
import type { Manhwa } from './entities/manhwa.entity.js';
import { ManhwaService } from './manhwa.service.js';

@Controller('manhwa')
export class ManhwaController {
  constructor(private readonly manhwaService: ManhwaService) {}

  @Get()
  findAll(@Query() query: QueryManhwaDto): Manhwa[] {
    return this.manhwaService.findAll(query);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string): Manhwa {
    return this.manhwaService.findBySlug(slug);
  }
}
