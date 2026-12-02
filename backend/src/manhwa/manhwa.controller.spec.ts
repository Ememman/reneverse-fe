import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ManhwaController } from './manhwa.controller.js';
import { ManhwaService } from './manhwa.service.js';

describe('ManhwaController', () => {
  let controller: ManhwaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ManhwaController],
      providers: [ManhwaService],
    }).compile();

    controller = module.get<ManhwaController>(ManhwaController);
  });

  it('returns the seeded manhwa catalog', () => {
    const catalog = controller.findAll({});
    expect(catalog.length).toBeGreaterThan(0);
  });

  it('filters catalog by genre', () => {
    const fantasy = controller.findAll({ genre: 'Fantasy' });
    expect(fantasy.length).toBeGreaterThan(0);
    expect(fantasy.every((item) => item.genres.includes('Fantasy'))).toBe(true);
  });

  it('returns a single manhwa by slug', () => {
    const item = controller.findOne('chronicles-of-the-azure-blade');
    expect(item.title).toBe('Chronicles of the Azure Blade');
  });

  it('throws NotFoundException for an unknown slug', () => {
    expect(() => controller.findOne('non-existent-series')).toThrow(
      NotFoundException,
    );
  });
});
