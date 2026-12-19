import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const {
  authMock,
  cardMocks,
  spiritMocks,
  paddleMocks,
  antiqueMocks,
  mapMocks,
  quiltMocks,
  statsMocks,
  dbSelectMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  cardMocks: {
    getCards: vi.fn(),
  },
  spiritMocks: {
    getSpirits: vi.fn(),
    countSpirits: vi.fn(),
  },
  paddleMocks: {
    getPaddles: vi.fn(),
    countPaddles: vi.fn(),
    createPaddle: vi.fn(),
  },
  antiqueMocks: {
    getAntiques: vi.fn(),
    countAntiques: vi.fn(),
    createAntique: vi.fn(),
  },
  mapMocks: {
    getMaps: vi.fn(),
    countMaps: vi.fn(),
  },
  quiltMocks: {
    getQuilts: vi.fn(),
    countQuilts: vi.fn(),
  },
  statsMocks: {
    getStatusCounts: vi.fn(),
    getSeasonalCounts: vi.fn(),
    getUsageStats: vi.fn(),
    getUsageBySeason: vi.fn(),
    getSimpleUsageStats: vi.fn(),
  },
  dbSelectMock: vi.fn(),
}));

vi.mock('@/auth', () => ({ auth: authMock }));

vi.mock('@/lib/data/cards', () => ({
  getCards: cardMocks.getCards,
  createCard: vi.fn(),
}));

vi.mock('@/lib/data/spirits', () => ({
  getSpirits: spiritMocks.getSpirits,
  countSpirits: spiritMocks.countSpirits,
  getSpiritById: vi.fn(),
  createSpirit: vi.fn(),
  updateSpirit: vi.fn(),
  deleteSpirit: vi.fn(),
}));

vi.mock('@/lib/data/paddles', () => ({
  getPaddles: paddleMocks.getPaddles,
  countPaddles: paddleMocks.countPaddles,
  getPaddleById: vi.fn(),
  createPaddle: paddleMocks.createPaddle,
  updatePaddle: vi.fn(),
  deletePaddle: vi.fn(),
}));

vi.mock('@/lib/data/antiques', () => ({
  getAntiques: antiqueMocks.getAntiques,
  countAntiques: antiqueMocks.countAntiques,
  getAntiqueById: vi.fn(),
  createAntique: antiqueMocks.createAntique,
  updateAntique: vi.fn(),
  deleteAntique: vi.fn(),
}));

vi.mock('@/lib/data/maps', () => ({
  getMaps: mapMocks.getMaps,
  countMaps: mapMocks.countMaps,
  getMapById: vi.fn(),
  createMap: vi.fn(),
  updateMap: vi.fn(),
  deleteMap: vi.fn(),
}));

vi.mock('@/lib/data/quilts', () => ({
  getQuilts: quiltMocks.getQuilts,
  countQuilts: quiltMocks.countQuilts,
  getQuiltById: vi.fn(),
  saveQuilt: vi.fn(),
  deleteQuilt: vi.fn(),
}));

vi.mock('@/lib/data/stats', () => statsMocks);

vi.mock('@/lib/data/usage', () => ({
  countUsageRecords: vi.fn().mockResolvedValue(4),
  getAllUsageRecords: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/db', () => ({
  db: {
    select: dbSelectMock,
  },
}));

vi.mock('next/cache', () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock('@/lib/logger', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/logger')>()),
  dbLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  apiLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { GET as getCardsRoute } from '@/app/api/cards/route';
import { GET as getSpiritsRoute } from '@/app/api/spirits/route';
import { GET as getPaddlesRoute } from '@/app/api/paddles/route';
import { GET as getAntiquesRoute } from '@/app/api/antiques/route';
import { GET as getMapsRoute } from '@/app/api/maps/route';
import { GET as getQuiltsRoute } from '@/app/api/quilts/route';
import { createAntiqueAction, getAntiquesAction } from '@/app/actions/antiques';
import { getMapsAction } from '@/app/actions/maps';
import { createPaddleAction } from '@/app/actions/paddles';
import { getAnalyticsReport, getInventoryReport, getStatusReport } from '@/lib/data/reports';
import { getDatabaseStats } from '@/lib/data/settings';

function createRowsChain(rows: unknown[]) {
  const settled = Promise.resolve(rows);
  const chain = {
    from: vi.fn(() => chain),
    where: vi.fn(() => chain),
    orderBy: vi.fn(() => chain),
    leftJoin: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    then: settled.then.bind(settled),
    catch: settled.catch.bind(settled),
    finally: settled.finally.bind(settled),
  };
  return chain;
}

describe('Default status filtering across API routes, actions, and reports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({
      user: {
        id: 'admin-1',
        role: 'admin',
        activeModules: ['quilts', 'cards', 'spirits', 'paddles', 'antiques', 'maps'],
      },
    });
    cardMocks.getCards.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    });
    spiritMocks.getSpirits.mockResolvedValue([]);
    spiritMocks.countSpirits.mockResolvedValue(0);
    paddleMocks.getPaddles.mockResolvedValue([]);
    paddleMocks.countPaddles.mockResolvedValue(0);
    antiqueMocks.getAntiques.mockResolvedValue([]);
    antiqueMocks.countAntiques.mockResolvedValue(0);
    mapMocks.getMaps.mockResolvedValue([]);
    mapMocks.countMaps.mockResolvedValue(0);
    quiltMocks.getQuilts.mockResolvedValue([]);
    quiltMocks.countQuilts.mockResolvedValue(0);
  });

  it('keeps GET /api/cards default includeSold consistent whether query params are present or omitted', async () => {
    await getCardsRoute(new NextRequest('http://localhost:3000/api/cards'));
    expect(cardMocks.getCards).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ includeSold: true })
    );

    await getCardsRoute(new NextRequest('http://localhost:3000/api/cards?page=1'));
    expect(cardMocks.getCards).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ includeSold: true })
    );

    await getCardsRoute(new NextRequest('http://localhost:3000/api/cards?includeSold=true'));
    expect(cardMocks.getCards).toHaveBeenLastCalledWith(
      expect.objectContaining({ includeSold: true })
    );
  });

  it('forwards includeInactive, includeSold, and includeLost query params to DALs', async () => {
    await getSpiritsRoute(
      new NextRequest('http://localhost:3000/api/spirits?includeInactive=true')
    );
    expect(spiritMocks.getSpirits).toHaveBeenCalledWith(
      expect.objectContaining({ includeInactive: true })
    );

    await getPaddlesRoute(new NextRequest('http://localhost:3000/api/paddles?includeSold=true'));
    expect(paddleMocks.getPaddles).toHaveBeenCalledWith(
      expect.objectContaining({ includeSold: true })
    );

    await getAntiquesRoute(new NextRequest('http://localhost:3000/api/antiques?includeSold=true'));
    expect(antiqueMocks.getAntiques).toHaveBeenCalledWith(
      expect.objectContaining({ includeSold: true })
    );

    await getMapsRoute(new NextRequest('http://localhost:3000/api/maps?includeSold=true'));
    expect(mapMocks.getMaps).toHaveBeenCalledWith(expect.objectContaining({ includeSold: true }));

    await getQuiltsRoute(new NextRequest('http://localhost:3000/api/quilts?includeLost=true'));
    expect(quiltMocks.getQuilts).toHaveBeenCalledWith(
      expect.objectContaining({ includeLost: true })
    );
  });

  it('calculates hasMore accurately in getAntiquesAction and getMapsAction when offset/limit are omitted', async () => {
    antiqueMocks.getAntiques.mockResolvedValue([{ id: 'a-1' }, { id: 'a-2' }]);
    antiqueMocks.countAntiques.mockResolvedValue(5);

    const antiquesRes = await getAntiquesAction();
    expect(antiquesRes.success).toBe(true);
    if (antiquesRes.success) {
      expect(antiquesRes.data.hasMore).toBe(true);
    }

    mapMocks.getMaps.mockResolvedValue([{ id: 'm-1' }, { id: 'm-2' }]);
    mapMocks.countMaps.mockResolvedValue(2);

    const mapsRes = await getMapsAction();
    expect(mapsRes.success).toBe(true);
    if (mapsRes.success) {
      expect(mapsRes.data.hasMore).toBe(false);
    }
  });

  it('normalizes string soldDate values to Date in paddle and antique create actions', async () => {
    paddleMocks.createPaddle.mockResolvedValue({ id: 'p-1', name: 'Viscaria' });
    antiqueMocks.createAntique.mockResolvedValue({ id: 'a-1', name: 'Jade' });

    const paddleRes = await createPaddleAction({
      name: 'Viscaria',
      status: 'SOLD',
      soldDate: '2026-05-01' as unknown as Date,
    });
    expect(paddleRes.success).toBe(true);
    expect(paddleMocks.createPaddle).toHaveBeenCalledWith(
      expect.objectContaining({ soldDate: expect.any(Date) })
    );

    const antiqueRes = await createAntiqueAction({
      name: 'Jade',
      category: 'JADE',
      status: 'SOLD',
      soldDate: '2026-05-02' as unknown as Date,
    });
    expect(antiqueRes.success).toBe(true);
    expect(antiqueMocks.createAntique).toHaveBeenCalledWith(
      expect.objectContaining({ soldDate: expect.any(Date) })
    );
  });

  it('includes LOST quilts in report status summaries and database statistics', async () => {
    statsMocks.getStatusCounts.mockResolvedValue({
      inUse: 3,
      storage: 5,
      maintenance: 1,
      lost: 2,
      total: 11,
    });
    statsMocks.getSeasonalCounts.mockResolvedValue({
      WINTER: 4,
      SPRING_AUTUMN: 4,
      SUMMER: 3,
    });
    statsMocks.getUsageStats.mockResolvedValue({
      total: 10,
      active: 3,
      completed: 7,
      totalDays: 140,
      averageDays: 20,
    });
    statsMocks.getUsageBySeason.mockResolvedValue({
      WINTER: 5,
      SPRING_AUTUMN: 3,
      SUMMER: 2,
    });
    statsMocks.getSimpleUsageStats.mockResolvedValue({
      total: 10,
      active: 3,
    });
    dbSelectMock.mockImplementation(() => createRowsChain([]));

    const inventory = await getInventoryReport();
    expect(inventory.summary.byStatus.lost).toBe(2);

    const status = await getStatusReport();
    expect(status.summary.lost).toBe(2);

    const analytics = await getAnalyticsReport();
    expect(analytics.inventory.statusDistribution.lost).toBe(2);

    quiltMocks.countQuilts.mockResolvedValue(11);
    const dbStats = await getDatabaseStats();
    expect(quiltMocks.countQuilts).toHaveBeenCalledWith({ includeLost: true });
    expect(dbStats.totalQuilts).toBe(11);
  });
});
