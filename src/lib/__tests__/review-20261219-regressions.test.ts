/**
 * Regression suite for the 2026-12-19 full-project review improvements (Phases A, B, C).
 *
 * Pins the contracts for:
 * - Antiques nullable attachmentImages on update
 * - Cards empty-string numeric/image normalization (never coercing "" to 0)
 * - ActionClientError HTTP status propagation in unwrapActionResult
 * - 401 UNAUTHORIZED vs 403 FORBIDDEN across module & admin Server Actions
 * - Agent cards.update partial updates and maps.search province/city forwarding
 * - Explicit UUID generation in setSetting (replacing SystemSettingsRepository)
 * - Canonical formatOptionalCurrency preserving 0 values
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const {
  authMock,
  findUserByApiKeyMock,
  saveCardDataMock,
  updateCardDataMock,
  getMapsMock,
  countMapsMock,
  dbInsertValuesMock,
  dbInsertMock,
} = vi.hoisted(() => {
  const dbInsertValuesMock = vi.fn().mockReturnValue({
    onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
    onConflictDoNothing: vi.fn().mockReturnValue({
      returning: vi.fn().mockResolvedValue([{ id: 'idem-1' }]),
    }),
  });
  const dbInsertMock = vi.fn().mockReturnValue({ values: dbInsertValuesMock });

  return {
    authMock: vi.fn(),
    findUserByApiKeyMock: vi.fn(),
    saveCardDataMock: vi.fn(),
    updateCardDataMock: vi.fn(),
    getMapsMock: vi.fn(),
    countMapsMock: vi.fn(),
    dbInsertValuesMock,
    dbInsertMock,
  };
});

vi.mock('next/cache', () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock('@/auth', () => ({ auth: authMock }));

vi.mock('@/lib/data/user-api-keys', () => ({
  findUserByApiKey: findUserByApiKeyMock,
}));

vi.mock('@/lib/rate-limit', () => ({
  rateLimiters: {
    agent: { check: vi.fn().mockResolvedValue({ allowed: true }) },
    api: { check: vi.fn().mockResolvedValue({ allowed: true }) },
  },
  withRateLimit: vi.fn(
    async (_request: unknown, _limiter: unknown, handler: () => Promise<Response>) => handler()
  ),
}));

vi.mock('@/lib/agent/audit', () => ({
  recordAgentAudit: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/db', () => ({
  db: {
    insert: dbInsertMock,
    update: vi.fn().mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    }),
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
    delete: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue([]),
    }),
  },
  systemSettings: { key: 'key', value: 'value' },
  authAccount: {},
  authSession: {},
  users: {},
  quilts: {},
  usageRecords: {},
}));

vi.mock('@/lib/data/cards', () => ({
  getCards: vi
    .fn()
    .mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 }),
  getCardById: vi.fn().mockResolvedValue(null),
  saveCard: saveCardDataMock,
  updateCard: updateCardDataMock,
  deleteCard: vi.fn().mockResolvedValue(true),
  getCardStats: vi.fn(),
  getMonthlyBuySellData: vi.fn(),
  getRecentActivity: vi.fn(),
  getCardSettings: vi.fn(),
  updateCardSettings: vi.fn(),
}));

vi.mock('@/lib/data/maps', () => ({
  getMaps: getMapsMock,
  countMaps: countMapsMock,
  getMapById: vi.fn().mockResolvedValue(null),
  createMap: vi.fn(),
  updateMap: vi.fn(),
  deleteMap: vi.fn(),
}));

import { updateAntiqueSchema } from '@/modules/antiques/schema';
import { ActionClientError, unwrapActionResult } from '@/lib/api/action-result';
import { formatOptionalCurrency } from '@/lib/formatters';
import { saveCardAction, getCardsAction } from '@/app/actions/cards';
import { getQuiltsAction } from '@/app/actions/quilts';
import { getSpiritsAction } from '@/app/actions/spirits';
import { getPaddlesAction } from '@/app/actions/paddles';
import { getAntiquesAction } from '@/app/actions/antiques';
import { getMapsAction } from '@/app/actions/maps';
import { getDatabaseStatsAction } from '@/app/actions/settings';
import { setSetting } from '@/lib/data/settings';
import { POST as agentToolsPost } from '@/app/api/agent/tools/route';

const UUID_1 = '11111111-1111-4111-8111-111111111111';

describe('2026-12-19 review regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saveCardDataMock.mockImplementation(async data => ({ id: UUID_1, ...data }));
    updateCardDataMock.mockImplementation(async (id, patch) => ({
      id,
      playerName: 'Existing Player',
      sport: 'BASKETBALL',
      year: 2024,
      brand: 'Panini',
      ...patch,
    }));
    getMapsMock.mockResolvedValue([]);
    countMapsMock.mockResolvedValue(0);
    findUserByApiKeyMock.mockResolvedValue({
      id: 'key-1',
      userId: 'admin-1',
      name: 'Admin Agent',
      role: 'admin',
      activeModules: ['quilts', 'cards', 'spirits', 'paddles', 'antiques', 'maps'],
    });
  });

  it('allows attachmentImages: null when editing antiques', () => {
    const parsed = updateAntiqueSchema.safeParse({
      id: UUID_1,
      name: 'Qing Jade Pendant',
      attachmentImages: null,
    });
    expect(parsed.success).toBe(true);
  });

  it('normalizes empty string images and prices to null in saveCardAction without coercing to 0', async () => {
    authMock.mockResolvedValue({
      user: { id: 'user-1', role: 'admin', activeModules: ['cards'] },
    });

    const result = await saveCardAction({
      playerName: 'LeBron James',
      sport: 'BASKETBALL',
      year: 2003,
      brand: 'Topps',
      grade: '',
      purchasePrice: '',
      currentValue: 0,
      estimatedValue: '',
      soldPrice: '',
      frontImage: '',
      backImage: '',
      mainImage: '',
    });

    expect(result.success).toBe(true);
    expect(saveCardDataMock).toHaveBeenCalledWith(
      expect.objectContaining({
        grade: null,
        purchasePrice: null,
        currentValue: 0,
        estimatedValue: null,
        soldPrice: null,
        frontImage: null,
        backImage: null,
        mainImage: null,
      })
    );
  });

  it('propagates HTTP status and code from unwrapActionResult via ActionClientError', () => {
    let caught: unknown;
    try {
      unwrapActionResult({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied' },
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ActionClientError);
    expect((caught as ActionClientError).status).toBe(403);
    expect((caught as ActionClientError).code).toBe('FORBIDDEN');
  });

  it('returns UNAUTHORIZED when signed out and FORBIDDEN when signed in without access', async () => {
    authMock.mockResolvedValue(null);
    const unauthResults = await Promise.all([
      getQuiltsAction(),
      getCardsAction(),
      getSpiritsAction(),
      getPaddlesAction(),
      getAntiquesAction(),
      getMapsAction(),
      getDatabaseStatsAction(),
    ]);
    for (const res of unauthResults) {
      expect(res.success).toBe(false);
      if (!res.success) expect(res.error.code).toBe('UNAUTHORIZED');
    }

    authMock.mockResolvedValue({
      user: { id: 'member-1', role: 'member', activeModules: [] },
    });
    const forbiddenResults = await Promise.all([
      getQuiltsAction(),
      getCardsAction(),
      getSpiritsAction(),
      getPaddlesAction(),
      getAntiquesAction(),
      getMapsAction(),
      getDatabaseStatsAction(),
    ]);
    for (const res of forbiddenResults) {
      expect(res.success).toBe(false);
      if (!res.success) expect(res.error.code).toBe('FORBIDDEN');
    }
  });

  it('uses partial updateCard in Agent cards.update instead of overwriting via saveCard', async () => {
    const request = new NextRequest('http://localhost:3000/api/agent/tools', {
      method: 'POST',
      headers: {
        authorization: 'Bearer qms_test_token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tool: 'cards.update',
        confirm: true,
        idempotencyKey: 'idem-card-partial-update-001',
        input: {
          id: UUID_1,
          notes: 'Updated notes only',
        },
      }),
    });

    const response = await agentToolsPost(request);
    expect(response.status).toBe(200);
    expect(updateCardDataMock).toHaveBeenCalledWith(UUID_1, { notes: 'Updated notes only' });
    expect(saveCardDataMock).not.toHaveBeenCalled();
  });

  it('forwards province and city filters in Agent maps.search', async () => {
    const request = new NextRequest('http://localhost:3000/api/agent/tools', {
      method: 'POST',
      headers: {
        authorization: 'Bearer qms_test_token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tool: 'maps.search',
        input: {
          province: 'Jiangsu',
          city: 'Nanjing',
        },
      }),
    });

    const response = await agentToolsPost(request);
    expect(response.status).toBe(200);
    expect(getMapsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        province: 'Jiangsu',
        city: 'Nanjing',
      })
    );
  });

  it('returns 400 validation error when quilts.create includes an id', async () => {
    const request = new NextRequest('http://localhost:3000/api/agent/tools', {
      method: 'POST',
      headers: {
        authorization: 'Bearer qms_test_token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tool: 'quilts.create',
        confirm: true,
        idempotencyKey: 'idem-quilt-invalid-id-001',
        input: {
          id: 'should-not-exist',
          season: 'WINTER',
        },
      }),
    });

    const response = await agentToolsPost(request);
    expect(response.status).toBe(400);
  });

  it('generates an explicit UUID id when inserting into system_settings via setSetting', async () => {
    await setSetting('app_name', 'QMS Test', 'App display name');

    expect(dbInsertValuesMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/i),
        key: 'app_name',
        value: 'QMS Test',
      })
    );
  });

  it('preserves explicit zero prices in formatOptionalCurrency', () => {
    expect(formatOptionalCurrency(0, { currency: 'CNY' })).toBe('¥0.00');
    expect(formatOptionalCurrency(0, { currency: 'USD' })).toBe('$0.00');
    expect(formatOptionalCurrency(null, { currency: 'CNY' })).toBe('-');
    expect(formatOptionalCurrency('', { currency: 'CNY' })).toBe('-');
    expect(formatOptionalCurrency(-12.5, { currency: 'CNY' })).toBe('-¥12.50');
  });
});
