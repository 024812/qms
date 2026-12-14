import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireAgent: vi.fn(),
  recordAgentAudit: vi.fn(),
  rateLimitCheck: vi.fn(),
  saveQuilt: vi.fn(),
  getUsageRecordById: vi.fn(),
  updateUsageRecord: vi.fn(),
  deleteUsageRecord: vi.fn(),
  createUsageRecord: vi.fn(),
  getActiveUsageRecord: vi.fn(),
  getUsageRecordsWithQuilts: vi.fn(),
  dbInsert: vi.fn(),
  dbUpdate: vi.fn(),
  dbSelect: vi.fn(),
}));

vi.mock('@/lib/agent/auth', () => ({
  requireAgent: mocks.requireAgent,
}));

vi.mock('@/lib/agent/audit', () => ({
  recordAgentAudit: mocks.recordAgentAudit,
}));

vi.mock('@/lib/rate-limit', () => ({
  rateLimiters: {
    agent: { check: mocks.rateLimitCheck },
  },
}));

vi.mock('@/db', () => ({
  db: {
    insert: mocks.dbInsert,
    update: mocks.dbUpdate,
    select: mocks.dbSelect,
  },
}));

vi.mock('@/lib/data/quilts', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/data/quilts')>();
  return {
    ...actual,
    saveQuilt: mocks.saveQuilt,
  };
});

vi.mock('@/lib/data/usage', () => ({
  createUsageRecord: mocks.createUsageRecord,
  deleteUsageRecord: mocks.deleteUsageRecord,
  getActiveUsageRecord: mocks.getActiveUsageRecord,
  getUsageRecordById: mocks.getUsageRecordById,
  getUsageRecordsWithQuilts: mocks.getUsageRecordsWithQuilts,
  updateUsageRecord: mocks.updateUsageRecord,
}));

import { POST } from '@/app/api/agent/tools/route';
import { ConflictError } from '@/lib/data/errors';

function makeRequest(body: unknown) {
  return new NextRequest('http://localhost/api/agent/tools', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer qms_test_token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

const existingRecord = {
  id: 'usage-1',
  quiltId: 'quilt-1',
  startDate: new Date('2026-11-19T00:00:00.000Z'),
  endDate: new Date('2026-12-14T00:00:00.000Z'),
  usageType: 'REGULAR' as const,
  notes: 'old note',
  createdAt: new Date('2026-11-19T00:00:00.000Z'),
  updatedAt: new Date('2026-12-14T00:00:00.000Z'),
};

describe('agent usage tools and quilt partial updates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimitCheck.mockResolvedValue({ allowed: true });
    mocks.requireAgent.mockResolvedValue({
      ok: true,
      agent: {
        id: 'agent-key-1',
        userId: 'user-1',
        userName: 'Admin',
        userEmail: 'admin@example.com',
        scopes: ['*'],
      },
    });
    mocks.dbInsert.mockReturnValue({
      values: () => ({
        onConflictDoNothing: () => ({
          returning: async () => [{ id: 'idem-1' }],
        }),
      }),
    });
    mocks.dbUpdate.mockReturnValue({
      set: () => ({
        where: async () => [],
      }),
    });
  });

  it('fetches a single usage record via usage.get', async () => {
    mocks.getUsageRecordById.mockResolvedValue(existingRecord);

    const response = await POST(makeRequest({ tool: 'usage.get', input: { id: 'usage-1' } }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.requireAgent).toHaveBeenCalledWith(expect.any(NextRequest), 'read:usage');
    expect(payload.data.result.record.id).toBe('usage-1');
  });

  it('previews a historical usage record edit in dryRun without mutating', async () => {
    mocks.getUsageRecordById.mockResolvedValue(existingRecord);

    const response = await POST(
      makeRequest({
        tool: 'usage.update',
        input: {
          id: 'usage-1',
          startDate: '2026-12-01T00:00:00.000Z',
          notes: 'corrected note',
        },
        dryRun: true,
      })
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data.dryRun).toBe(true);
    expect(payload.data.result.existing.id).toBe('usage-1');
    expect(mocks.updateUsageRecord).not.toHaveBeenCalled();

    // Audit metadata should serialize Date objects as ISO strings rather than `{}`.
    expect(mocks.recordAgentAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          input: expect.objectContaining({
            startDate: '2026-12-01T00:00:00.000Z',
          }),
        }),
      })
    );
  });

  it('rejects usage.update when no updatable fields are supplied', async () => {
    const response = await POST(
      makeRequest({
        tool: 'usage.update',
        input: { id: 'usage-1' },
        dryRun: true,
      })
    );

    expect(response.status).toBe(400);
    expect(mocks.updateUsageRecord).not.toHaveBeenCalled();
  });

  it('rejects usage.update when the new endDate precedes the stored startDate', async () => {
    mocks.getUsageRecordById.mockResolvedValue(existingRecord);

    const response = await POST(
      makeRequest({
        tool: 'usage.update',
        input: { id: 'usage-1', endDate: '2026-11-01T00:00:00.000Z' },
        dryRun: true,
      })
    );

    expect(response.status).toBe(400);
    expect(mocks.updateUsageRecord).not.toHaveBeenCalled();
  });

  it('returns 404 when usage.update targets a non-existent record', async () => {
    mocks.getUsageRecordById.mockResolvedValue(null);

    const response = await POST(
      makeRequest({
        tool: 'usage.update',
        input: { id: 'missing-id', notes: 'x' },
        dryRun: true,
      })
    );

    expect(response.status).toBe(404);
  });

  it('executes usage.update with confirm + idempotencyKey and maps ConflictError to 409', async () => {
    mocks.getUsageRecordById.mockResolvedValue(existingRecord);
    mocks.updateUsageRecord.mockResolvedValueOnce({
      ...existingRecord,
      notes: 'corrected note',
    });

    const okRes = await POST(
      makeRequest({
        tool: 'usage.update',
        input: { id: 'usage-1', notes: 'corrected note' },
        confirm: true,
        idempotencyKey: 'agent-usage-update-0001',
      })
    );
    expect(okRes.status).toBe(200);
    expect(mocks.updateUsageRecord).toHaveBeenCalledWith('usage-1', { notes: 'corrected note' });

    mocks.updateUsageRecord.mockRejectedValueOnce(
      new ConflictError('UsageRecord', 'Quilt already has an active usage record')
    );
    const conflictRes = await POST(
      makeRequest({
        tool: 'usage.update',
        input: { id: 'usage-1', endDate: null },
        confirm: true,
        idempotencyKey: 'agent-usage-update-0002',
      })
    );
    expect(conflictRes.status).toBe(409);
  });

  it('supports usage.delete with dryRun preview and confirmed execution', async () => {
    mocks.getUsageRecordById.mockResolvedValue(existingRecord);
    mocks.deleteUsageRecord.mockResolvedValue(true);

    const previewRes = await POST(
      makeRequest({
        tool: 'usage.delete',
        input: { id: 'usage-1' },
        dryRun: true,
      })
    );
    expect(previewRes.status).toBe(200);
    expect(mocks.deleteUsageRecord).not.toHaveBeenCalled();

    const execRes = await POST(
      makeRequest({
        tool: 'usage.delete',
        input: { id: 'usage-1' },
        confirm: true,
        idempotencyKey: 'agent-usage-delete-0001',
      })
    );
    const execPayload = await execRes.json();

    expect(execRes.status).toBe(200);
    expect(execPayload.data.result).toEqual({ deleted: true, id: 'usage-1' });
    expect(mocks.deleteUsageRecord).toHaveBeenCalledWith('usage-1');
  });

  it('does not inject currentStatus=STORAGE on a notes-only quilts.update call', async () => {
    mocks.saveQuilt.mockResolvedValue({
      quilt: { id: 'quilt-1', currentStatus: 'IN_USE', notes: 'updated note' },
    });

    const response = await POST(
      makeRequest({
        tool: 'quilts.update',
        input: { id: 'quilt-1', notes: 'updated note' },
        confirm: true,
        idempotencyKey: 'agent-quilt-note-only-0001',
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.saveQuilt).toHaveBeenCalledWith({
      id: 'quilt-1',
      notes: 'updated note',
    });
    expect(mocks.saveQuilt.mock.calls[0][0]).not.toHaveProperty('currentStatus');
  });
});
