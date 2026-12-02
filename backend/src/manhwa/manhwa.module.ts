import { Module } from '@nestjs/common';
import { ManhwaController } from './manhwa.controller.js';
import { ManhwaService } from './manhwa.service.js';

@Module({
  controllers: [ManhwaController],
  providers: [ManhwaService],
  exports: [ManhwaService],
})
export class ManhwaModule {}
