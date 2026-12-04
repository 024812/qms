import { describe, expect, it, vi } from 'vitest';

const { authMock, transactionMock, txMock, revalidateTagMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  transactionMock: vi.fn(),
  revalidateTagMock: vi.fn(),
  txMock: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/auth', () => ({ auth: authMock }));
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

import { updateCardSettingsAction } from '@/app/actions/cards';
import { getDashboardStatsAction } from '@/app/actions/dashboard';
import { createUsageRecord } from '@/lib/data/usage';
import { ConflictError } from '@/lib/data/errors';
import { createAntiqueSchema } from '@/modules/antiques/schema';
import { CreateMapInputSchema } from '@/modules/maps/schema';
import { createPaddleSchema } from '@/modules/paddles/schema';
import { createSpiritSchema } from '@/modules/spirits/schema';
import { createModuleCacheTags as blueprintCreateTags } from '@/modules/core/blueprint';
import { createModuleCacheTags as runtimeCreateTags } from '@/modules/core/cache-tags';

describe('2026-12-04 review security and architecture regressions', () => {
  it('blocks non-Azure or non-HTTPS endpoints in updateCardSettingsAction (SSRF hardening)', async () => {
    authMock.mockResolvedValue({
      user: { id: 'admin-1', role: 'admin', activeModules: ['cards'] },
    });

    const metadataAttempt = await updateCardSettingsAction({
      azureOpenAIEndpoint: 'http://169.254.169.254/latest/meta-data/',
    });
    expect(metadataAttempt.success).toBe(false);

    const attackerHostAttempt = await updateCardSettingsAction({
      azureOpenAIEndpoint: 'https://evil.example.com',
    });
    expect(attackerHostAttempt.success).toBe(false);

    const pathTraversalDeployment = await updateCardSettingsAction({
      azureOpenAIEndpoint: 'https://my-resource.openai.azure.com',
      azureOpenAIDeployment: '../../evil',
    });
    expect(pathTraversalDeployment.success).toBe(false);
  });

  it('rejects javascript: and SVG data URLs in antiques, maps, paddles, and spirits schemas', () => {
    const jsPayload = ['javascript', 'alert(1)'].join(':');
    expect(
      createAntiqueSchema.safeParse({
        name: 'Jade Pendant',
        category: 'JADE',
        mainImage: jsPayload,
      }).success
    ).toBe(false);

    expect(
      CreateMapInputSchema.safeParse({
        name: 'Historic Map',
        mapType: 'HISTORICAL',
        mainImage: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      }).success
    ).toBe(false);

    expect(
      createPaddleSchema.safeParse({
        name: 'Viscaria',
        mainImage: 'file:///etc/passwd',
      }).success
    ).toBe(false);

    expect(
      createSpiritSchema.safeParse({
        name: 'Single Malt',
        spiritType: 'WHISKY',
        attachmentImages: [jsPayload],
      }).success
    ).toBe(false);

    expect(
      CreateMapInputSchema.safeParse({
        name: 'Historic Map',
        mapType: 'HISTORICAL',
        mainImage: 'https://i.ebayimg.com/images/g/test/s-l1600.jpg',
      }).success
    ).toBe(true);
  });

  it('enforces quilts module access on getDashboardStatsAction', async () => {
    authMock.mockResolvedValue({
      user: { id: 'member-1', role: 'member', activeModules: ['cards'] },
    });

    const result = await getDashboardStatsAction();
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('throws ConflictError when createUsageRecord detects an existing active usage record under lock', async () => {
    const forMock = vi.fn(() => Promise.resolve([{ id: 'active-1' }]));
    const limitMock = vi.fn(() => ({ for: forMock }));
    const whereMock = vi.fn(() => ({ limit: limitMock }));
    const fromMock = vi.fn(() => ({ where: whereMock }));
    txMock.select.mockReturnValue({ from: fromMock });
    transactionMock.mockImplementation(async (callback: (tx: unknown) => unknown) =>
      callback(txMock)
    );

    await expect(
      createUsageRecord({
        quiltId: 'q-1',
        startDate: new Date('2026-12-01'),
        endDate: null,
        usageType: 'REGULAR',
      })
    ).rejects.toBeInstanceOf(ConflictError);

    expect(forMock).toHaveBeenCalledWith('update');
    expect(txMock.insert).not.toHaveBeenCalled();
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it('keeps blueprint createModuleCacheTags identical to runtime cache-tags factory', () => {
    expect(blueprintCreateTags('quilts').root).toBe(runtimeCreateTags('quilts').root);
    expect(blueprintCreateTags('quilts').list).toBe(runtimeCreateTags('quilts').list);
    expect(blueprintCreateTags('quilts').item('1')).toBe(runtimeCreateTags('quilts').item('1'));
  });
});
