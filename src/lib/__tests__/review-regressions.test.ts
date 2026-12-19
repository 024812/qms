import { beforeEach, describe, expect, it, vi } from 'vitest';

const { authMock, routeAuthMock, dalMocks, transactionMock, txMock, revalidateTagMock } =
  vi.hoisted(() => ({
    authMock: vi.fn(),
    routeAuthMock: {
      requireApiAdmin: vi.fn(),
    },
    dalMocks: {
      getExportData: vi.fn(),
      getAntiques: vi.fn(),
      countAntiques: vi.fn(),
    },
    transactionMock: vi.fn(),
    txMock: {
      select: vi.fn(),
      update: vi.fn(),
      insert: vi.fn(),
      delete: vi.fn(),
    },
    revalidateTagMock: vi.fn(),
  }));

vi.mock('@/auth', () => ({ auth: authMock }));
vi.mock('@/lib/api/route-auth', () => routeAuthMock);
vi.mock('@/lib/data/settings', () => ({ getExportData: dalMocks.getExportData }));
vi.mock('@/lib/data/antiques', () => ({
  getAntiques: dalMocks.getAntiques,
  countAntiques: dalMocks.countAntiques,
  createAntique: vi.fn(),
  deleteAntique: vi.fn(),
  getAntiqueById: vi.fn(),
  updateAntique: vi.fn(),
}));
vi.mock('@/db', () => ({
  db: {
    transaction: transactionMock,
    select: vi.fn(),
    delete: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
}));
vi.mock('next/cache', () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: revalidateTagMock,
}));
vi.mock('@/lib/logger', () => ({
  dbLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
  apiLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { getAntiquesAction } from '@/app/actions/antiques';
import { GET as exportSettingsGet } from '@/app/api/settings/export/route';
import { exportToCSV } from '@/lib/export';
import { updateCard } from '@/lib/data/cards';
import { endUsageRecord } from '@/lib/data/usage';
import { createUsagePeriodSchema } from '@/lib/validations/quilt';

function selectChain(rows: unknown[]) {
  const settled = Promise.resolve(rows);
  const chain = {
    limit: () => chain,
    for: () => settled,
    then: settled.then.bind(settled),
    catch: settled.catch.bind(settled),
    finally: settled.finally.bind(settled),
  };

  return { from: () => ({ where: () => chain }) };
}

describe('review regression safeguards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exports full datasets via getExportData in GET /api/settings/export', async () => {
    routeAuthMock.requireApiAdmin.mockResolvedValue({ ok: true, session: { user: { id: 'a1' } } });
    dalMocks.getExportData.mockResolvedValue({
      quilts: Array.from({ length: 25 }, (_, i) => ({ id: `q-${i}` })),
      usageRecords: Array.from({ length: 30 }, (_, i) => ({ id: `u-${i}` })),
    });

    const response = await exportSettingsGet();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(dalMocks.getExportData).toHaveBeenCalledTimes(1);
    expect(body.data.export.quilts).toHaveLength(25);
    expect(body.data.export.usageRecords).toHaveLength(30);
  });

  it('neutralizes CSV formula prefixes while preserving negative numeric cells', () => {
    const csv = exportToCSV(
      [
        {
          formula: '=CMD("calc")',
          plus: '+1+1',
          at: '@SUM(A1:A2)',
          negativeFormula: '-1+cmd()',
          negativeNumber: '-42.5',
          numericValue: -15,
          safe: 'Down Quilt',
        },
      ],
      {
        fields: [
          { key: 'formula', label: 'Formula' },
          { key: 'plus', label: 'Plus' },
          { key: 'at', label: 'At' },
          { key: 'negativeFormula', label: 'NegativeFormula' },
          { key: 'negativeNumber', label: 'NegativeNumber' },
          { key: 'numericValue', label: 'NumericValue' },
          { key: 'safe', label: 'Safe' },
        ],
      }
    );

    const [, row] = csv.split('\n');
    expect(row).toContain('\'=CMD(""calc"")');
    expect(row).toContain("'+1+1");
    expect(row).toContain("'@SUM(A1:A2)");
    expect(row).toContain("'-1+cmd()");
    expect(row).toContain(',-42.5,-15,Down Quilt');
  });

  it('locks and reads card inside transaction before invalidating old and new slices', async () => {
    const prevRow = {
      id: 'card-1',
      userId: 'u1',
      itemNumber: 1,
      playerName: 'Jordan',
      sport: 'BASKETBALL',
      status: 'COLLECTION',
      year: 1996,
      brand: 'Topps',
      gradingCompany: 'PSA',
      isAutographed: false,
      hasMemorabilia: false,
      valuationSources: [],
      attachmentImages: [],
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    };
    const nextRow = { ...prevRow, status: 'SOLD', sport: 'SOCCER' };

    txMock.select.mockReturnValue(selectChain([prevRow]));
    txMock.update.mockReturnValue({
      set: () => ({ where: () => ({ returning: () => Promise.resolve([nextRow]) }) }),
    });
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback(txMock)
    );

    const updated = await updateCard('card-1', { status: 'SOLD', sport: 'SOCCER' });

    expect(updated.status).toBe('SOLD');
    expect(updated.sport).toBe('SOCCER');
    expect(revalidateTagMock).toHaveBeenCalledWith('cards:status:COLLECTION', { expire: 0 });
    expect(revalidateTagMock).toHaveBeenCalledWith('cards:status:SOLD', { expire: 0 });
    expect(revalidateTagMock).toHaveBeenCalledWith('cards:sport:BASKETBALL', { expire: 0 });
    expect(revalidateTagMock).toHaveBeenCalledWith('cards:sport:SOCCER', { expire: 0 });
  });

  it('returns null without invalidating caches when endUsageRecord misses inside transaction', async () => {
    txMock.select.mockReturnValue(selectChain([]));
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback(txMock)
    );

    const result = await endUsageRecord('missing-usage', new Date('2026-10-01'));

    expect(result).toBeNull();
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it('validates getAntiquesAction pagination bounds before querying DAL', async () => {
    authMock.mockResolvedValue({
      user: { id: 'u1', role: 'admin', activeModules: ['antiques'] },
    });

    const result = await getAntiquesAction({ limit: 500 });

    expect(result.success).toBe(false);
    expect(dalMocks.getAntiques).not.toHaveBeenCalled();
  });

  it('evaluates usage date bounds lazily instead of freezing module load time', () => {
    const start = new Date(Date.now() - 10_000);
    expect(createUsagePeriodSchema.safeParse({ quiltId: 'q1', startDate: start }).success).toBe(
      true
    );

    const future = new Date(Date.now() + 86_400_000);
    expect(createUsagePeriodSchema.safeParse({ quiltId: 'q1', startDate: future }).success).toBe(
      false
    );
  });
});
