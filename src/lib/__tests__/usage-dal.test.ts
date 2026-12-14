import { beforeEach, describe, expect, it, vi } from 'vitest';

const { transactionMock, txMock, revalidateTagMock } = vi.hoisted(() => ({
  transactionMock: vi.fn(),
  revalidateTagMock: vi.fn(),
  txMock: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/db', () => ({
  db: {
    transaction: transactionMock,
    select: vi.fn(),
  },
}));

vi.mock('next/cache', () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: revalidateTagMock,
}));

vi.mock('@/lib/logger', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/logger')>()),
  dbLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { ConflictError } from '@/lib/data/errors';
import { updateUsageRecord } from '@/lib/data/usage';

function lockSelectChain(rows: unknown[]) {
  const forMock = vi.fn(() => Promise.resolve(rows));
  return {
    forMock,
    chain: {
      from: () => ({
        where: () => ({
          limit: () => ({
            for: forMock,
          }),
        }),
      }),
    },
  };
}

describe('updateUsageRecord conflict guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback(txMock)
    );
  });

  it('throws ConflictError when reopening a closed record while another active record exists', async () => {
    const currentRow = {
      id: 'usage-old',
      quiltId: 'quilt-1',
      startDate: new Date('2026-11-01T00:00:00.000Z'),
      endDate: new Date('2026-11-15T00:00:00.000Z'),
      usageType: 'REGULAR',
      notes: null,
    };

    const firstSelect = lockSelectChain([currentRow]);
    const secondSelect = lockSelectChain([{ id: 'usage-active' }]);

    txMock.select.mockReturnValueOnce(firstSelect.chain).mockReturnValueOnce(secondSelect.chain);

    await expect(updateUsageRecord('usage-old', { endDate: null })).rejects.toBeInstanceOf(
      ConflictError
    );

    expect(secondSelect.forMock).toHaveBeenCalledWith('update');
    expect(txMock.update).not.toHaveBeenCalled();
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });
});
