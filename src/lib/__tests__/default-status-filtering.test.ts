import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';

const { dbSelectMock, capturedWheres } = vi.hoisted(() => ({
  dbSelectMock: vi.fn(),
  capturedWheres: [] as (SQL | undefined)[],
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
}));

vi.mock('@/i18n/routing', () => ({
  Link: () => null,
  redirect: vi.fn(),
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  getPathname: () => '/',
}));

import { getSpirits, resolveSyncedSpiritStatuses } from '@/lib/data/spirits';
import { getPaddles } from '@/lib/data/paddles';
import { getAntiques } from '@/lib/data/antiques';
import { getMaps } from '@/lib/data/maps';
import { getQuilts } from '@/lib/data/quilts';
import { spiritModule } from '@/modules/spirits/config';
import { paddleModule } from '@/modules/paddles/config';
import { antiqueModule } from '@/modules/antiques/config';
import { mapsModule } from '@/modules/maps/config';
import { formatCurrency as formatMapCurrency } from '@/modules/maps/schema';
import type { SpiritItem } from '@/modules/spirits/schema';
import type { PaddleItem } from '@/modules/paddles/schema';
import type { AntiqueItem } from '@/modules/antiques/schema';
import type { MapItem } from '@/modules/maps/schema';

const dialect = new PgDialect();

function createInspectableSelectChain() {
  const resultPromise = Promise.resolve([]);
  const chain = {
    from: vi.fn(() => chain),
    where: vi.fn((condition: SQL | undefined) => {
      capturedWheres.push(condition);
      return chain;
    }),
    orderBy: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    offset: vi.fn(() => chain),
    then: resultPromise.then.bind(resultPromise),
    catch: resultPromise.catch.bind(resultPromise),
    finally: resultPromise.finally.bind(resultPromise),
  };
  return chain;
}

function compileLastWhere(): { sql: string; params: unknown[] } | null {
  const condition = capturedWheres.at(-1);
  if (!condition) return null;
  return dialect.sqlToQuery(condition);
}

describe('resolveSyncedSpiritStatuses', () => {
  it('syncs bottleStatus to EMPTY when creating an EMPTY spirit', () => {
    expect(resolveSyncedSpiritStatuses({ status: 'EMPTY' })).toEqual({
      status: 'EMPTY',
      bottleStatus: 'EMPTY',
    });
  });

  it('syncs status to EMPTY when creating a spirit with bottleStatus EMPTY', () => {
    expect(resolveSyncedSpiritStatuses({ bottleStatus: 'EMPTY' })).toEqual({
      status: 'EMPTY',
      bottleStatus: 'EMPTY',
    });
  });

  it('preserves SOLD status with SEALED bottleStatus for gifted/unopened sales', () => {
    expect(resolveSyncedSpiritStatuses({ status: 'SOLD', bottleStatus: 'SEALED' })).toEqual({
      status: 'SOLD',
      bottleStatus: 'SEALED',
    });
  });

  it('syncs OPENED across status and bottleStatus', () => {
    expect(resolveSyncedSpiritStatuses({ status: 'OPENED' })).toEqual({
      status: 'OPENED',
      bottleStatus: 'OPENED',
    });
    expect(resolveSyncedSpiritStatuses({ bottleStatus: 'OPENED' })).toEqual({
      status: 'OPENED',
      bottleStatus: 'OPENED',
    });
  });

  it('resets bottleStatus to SEALED when restoring an EMPTY spirit back to COLLECTION', () => {
    expect(
      resolveSyncedSpiritStatuses({
        status: 'COLLECTION',
        previousStatus: 'EMPTY',
        previousBottleStatus: 'EMPTY',
      })
    ).toEqual({
      status: 'COLLECTION',
      bottleStatus: 'SEALED',
    });
  });

  it('transitions status to EMPTY when updating bottleStatus to EMPTY on an active bottle', () => {
    expect(
      resolveSyncedSpiritStatuses({
        bottleStatus: 'EMPTY',
        previousStatus: 'OPENED',
        previousBottleStatus: 'OPENED',
      })
    ).toEqual({
      status: 'EMPTY',
      bottleStatus: 'EMPTY',
    });
  });

  it('leaves status and bottleStatus untouched on unrelated updates', () => {
    expect(
      resolveSyncedSpiritStatuses({
        previousStatus: 'AGING',
        previousBottleStatus: 'SEALED',
      })
    ).toEqual({
      status: 'AGING',
      bottleStatus: 'SEALED',
    });
  });
});

describe('DAL default terminal status exclusion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedWheres.length = 0;
    dbSelectMock.mockImplementation(() => createInspectableSelectChain());
  });

  describe('spirits', () => {
    it('excludes EMPTY, SOLD, and bottleStatus=EMPTY by default', async () => {
      await getSpirits({});
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).toContain('not in');
      expect(query!.sql).toContain('"bottle_status" <>');
      expect(query!.params).toEqual(expect.arrayContaining(['EMPTY', 'SOLD']));
    });

    it('shows EMPTY bottles when status=EMPTY is explicitly requested', async () => {
      await getSpirits({ status: 'EMPTY' });
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).not.toContain('not in');
      expect(query!.sql).not.toContain('"bottle_status" <>');
      expect(query!.params).toEqual(['EMPTY']);
    });

    it('shows EMPTY bottles when bottleStatus=EMPTY is explicitly requested', async () => {
      await getSpirits({ bottleStatus: 'EMPTY' });
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).not.toContain('not in');
      expect(query!.params).toEqual(['EMPTY']);
    });

    it('does not apply default exclusion when includeInactive=true', async () => {
      await getSpirits({ includeInactive: true });
      expect(compileLastWhere()).toBeNull();
    });
  });

  describe('paddles', () => {
    it('excludes SOLD by default', async () => {
      await getPaddles({});
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).toContain('"status" <>');
      expect(query!.params).toEqual(['SOLD']);
    });

    it('allows explicit status=SOLD', async () => {
      await getPaddles({ status: 'SOLD' });
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).toContain('"status" =');
      expect(query!.sql).not.toContain('<>');
      expect(query!.params).toEqual(['SOLD']);
    });

    it('does not exclude SOLD when includeSold=true', async () => {
      await getPaddles({ includeSold: true });
      expect(compileLastWhere()).toBeNull();
    });
  });

  describe('antiques', () => {
    it('excludes SOLD by default', async () => {
      await getAntiques({});
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).toContain('"status" <>');
      expect(query!.params).toEqual(['SOLD']);
    });

    it('allows explicit status=SOLD and includeSold=true', async () => {
      await getAntiques({ status: 'SOLD' });
      const explicit = compileLastWhere();
      expect(explicit?.sql).toContain('"status" =');
      expect(explicit?.sql).not.toContain('<>');

      capturedWheres.length = 0;
      await getAntiques({ includeSold: true });
      expect(compileLastWhere()).toBeNull();
    });
  });

  describe('maps', () => {
    it('excludes SOLD by default', async () => {
      await getMaps({});
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).toContain('"status" <>');
      expect(query!.params).toEqual(['SOLD']);
    });

    it('allows explicit status=SOLD and includeSold=true', async () => {
      await getMaps({ status: 'SOLD' });
      const explicit = compileLastWhere();
      expect(explicit?.sql).toContain('"status" =');
      expect(explicit?.sql).not.toContain('<>');

      capturedWheres.length = 0;
      await getMaps({ includeSold: true });
      expect(compileLastWhere()).toBeNull();
    });
  });

  describe('quilts', () => {
    it('excludes LOST by default', async () => {
      await getQuilts({});
      const query = compileLastWhere();
      expect(query).not.toBeNull();
      expect(query!.sql).toContain('"current_status" <>');
      expect(query!.params).toEqual(['LOST']);
    });

    it('allows explicit status=LOST, multi-status statuses=[LOST], and includeLost=true', async () => {
      await getQuilts({ status: 'LOST' });
      const single = compileLastWhere();
      expect(single?.sql).toContain('"current_status" =');
      expect(single?.sql).not.toContain('<>');

      capturedWheres.length = 0;
      await getQuilts({ statuses: ['LOST', 'STORAGE'] });
      const multi = compileLastWhere();
      expect(multi?.sql).toContain('in');
      expect(multi?.sql).not.toContain('<>');

      capturedWheres.length = 0;
      await getQuilts({ includeLost: true });
      expect(compileLastWhere()).toBeNull();
    });
  });
});

describe('Module configs & schema helpers', () => {
  it('excludes EMPTY/SOLD spirits from totalValue valuation', () => {
    const totalValueMetric = spiritModule.statsConfig!.metrics.find(m => m.key === 'totalValue')!;
    const items = [
      { status: 'COLLECTION', bottleStatus: 'SEALED', currentValue: '1000' },
      { status: 'EMPTY', bottleStatus: 'EMPTY', currentValue: '500' },
      { status: 'SOLD', bottleStatus: 'SEALED', currentValue: '800' },
      { status: 'OPENED', bottleStatus: 'EMPTY', currentValue: '300' },
    ] as unknown as SpiritItem[];

    expect(totalValueMetric.calculate(items)).toBe('¥1,000');
  });

  it('excludes SOLD paddles from totalValue valuation', () => {
    const totalValueMetric = paddleModule.statsConfig!.metrics.find(m => m.key === 'totalValue')!;
    const items = [
      { status: 'ACTIVE', currentValue: 1200 },
      { status: 'SOLD', currentValue: 900 },
    ] as unknown as PaddleItem[];

    expect(totalValueMetric.calculate(items)).toBe('¥1200.00');
  });

  it('excludes SOLD antiques from valuation and labels TOOL category', () => {
    const totalValueMetric = antiqueModule.statsConfig!.metrics.find(m => m.key === 'totalValue')!;
    const avgValueMetric = antiqueModule.statsConfig!.metrics.find(m => m.key === 'avgValue')!;
    const byCategoryMetric = antiqueModule.statsConfig!.metrics.find(m => m.key === 'byCategory')!;
    const categoryColumn = antiqueModule.listColumns!.find(c => c.key === 'category')!;
    const items = [
      { status: 'COLLECTION', category: 'TOOL', currentValue: '600' },
      { status: 'SOLD', category: 'JADE', currentValue: '4000' },
    ] as unknown as AntiqueItem[];

    expect(totalValueMetric.calculate(items)).toBe('¥600');
    expect(avgValueMetric.calculate(items)).toBe('¥600');
    expect(byCategoryMetric.calculate(items)).toContain('工具/折刀:1');
    expect(categoryColumn.render?.('TOOL', items[0])).toBe('工具/折刀');
  });

  it('excludes SOLD maps from valuation, labels ATLAS, and formats currency in RMB', () => {
    const totalValueMetric = mapsModule.statsConfig!.metrics.find(m => m.key === 'totalValue')!;
    const avgValueMetric = mapsModule.statsConfig!.metrics.find(m => m.key === 'avgValue')!;
    const byTypeMetric = mapsModule.statsConfig!.metrics.find(m => m.key === 'byType')!;
    const typeColumn = mapsModule.listColumns!.find(c => c.key === 'mapType')!;
    const items = [
      { status: 'COLLECTION', mapType: 'ATLAS', currentValue: 200 },
      { status: 'SOLD', mapType: 'CITY', currentValue: 1000 },
    ] as unknown as MapItem[];

    expect(totalValueMetric.calculate(items)).toBe('¥200.00');
    expect(avgValueMetric.calculate(items)).toBe('¥200.00');
    expect(byTypeMetric.calculate(items)).toContain('地图集:1');
    expect(typeColumn.render?.('ATLAS', items[0])).toBe('地图集');
    expect(formatMapCurrency(200)).toBe('¥200.00');
  });
});
