/**
 * Usage Data Access Layer
 *
 * Functional data access layer following Next.js 16 best practices.
 * Replaces the class-based UsageRepository pattern.
 *
 * Architecture:
 * - Standalone async functions
 * - Runtime database reads for user-specific operational data
 * - React cache() wrappers available for request deduplication
 * - Cache invalidation with revalidateTag(, 'max')
 *
 * Cache Strategy:
 * - Client-side React Query handles freshness for UI reads
 * - Server-side writes invalidate related tags for any cached consumers
 */

import { cacheLife, cacheTag, revalidateTag } from 'next/cache';
import { db, type Tx } from '@/db';
import { usageRecords, quilts } from '@/db/schema';
import { eq, desc, and, isNull, ne, sql } from 'drizzle-orm';
import { dbLogger } from '@/lib/logger';
import { ConflictError } from '@/lib/data/errors';
import { type UsageRecord } from '@/lib/database/types';
import { UsageType } from '@/lib/validations/quilt';
import {
  globalCacheTags,
  quiltsCacheTags,
  statsCacheTags,
  usageCacheTags,
} from '@/modules/core/cache-tags';

// ============================================================================
// Types
// ============================================================================

export interface CreateUsageRecordData {
  quiltId: string;
  startDate: Date;
  endDate?: Date | null;
  usageType: UsageType;
  notes?: string | null;
}

export interface UpdateUsageRecordData {
  startDate?: Date;
  endDate?: Date | null;
  usageType?: UsageType;
  notes?: string | null;
}

function assertValidUsageDates(startDate: Date, endDate?: Date | null) {
  if (Number.isNaN(startDate.getTime()) || (endDate && Number.isNaN(endDate.getTime()))) {
    throw new Error('Usage dates must be valid dates');
  }

  if (endDate && endDate < startDate) {
    throw new Error('Usage end date cannot be before the start date');
  }
}

async function syncQuiltStatusForUsage(tx: Tx, quiltId: string) {
  const [activeRecord] = await tx
    .select({ id: usageRecords.id })
    .from(usageRecords)
    .where(and(eq(usageRecords.quiltId, quiltId), isNull(usageRecords.endDate)))
    .limit(1);

  if (activeRecord) {
    await tx
      .update(quilts)
      .set({ currentStatus: 'IN_USE', updatedAt: new Date() })
      .where(eq(quilts.id, quiltId));
    return;
  }

  await tx
    .update(quilts)
    .set({ currentStatus: 'STORAGE', updatedAt: new Date() })
    .where(and(eq(quilts.id, quiltId), eq(quilts.currentStatus, 'IN_USE')));
}

function invalidateUsageTags(id: string | undefined, quiltId: string, active?: boolean) {
  const tags = [
    usageCacheTags.root,
    usageCacheTags.list,
    usageCacheTags.slice('quilt', quiltId),
    statsCacheTags.root,
    statsCacheTags.slice('usage', 'all'),
    statsCacheTags.slice('analytics', 'main'),
    statsCacheTags.slice('dashboard', 'main'),
    globalCacheTags.dashboard,
    quiltsCacheTags.root,
    quiltsCacheTags.list,
    quiltsCacheTags.item(quiltId),
  ];

  if (id) tags.push(usageCacheTags.item(id));
  if (active !== undefined) {
    tags.push(usageCacheTags.slice('active', String(active)));
    tags.push(usageCacheTags.slice('active', String(!active)));
  }

  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}

// ============================================================================
// READ OPERATIONS
// ============================================================================

/**
 * Get usage record by ID
 *
 * Cache: `moduleItem` profile (revalidate 5 minutes)
 * Tags: 'usage', 'usage-{id}'
 */
export async function getUsageRecordById(id: string): Promise<UsageRecord | null> {
  'use cache';
  cacheLife('moduleItem');
  cacheTag(usageCacheTags.root, usageCacheTags.item(id));

  try {
    const result = await db.select().from(usageRecords).where(eq(usageRecords.id, id));
    return result[0] ? (result[0] as unknown as UsageRecord) : null;
  } catch (error) {
    dbLogger.error('Error fetching usage record by ID', { id, error });
    throw error;
  }
}

/**
 * Get usage history for a quilt
 *
 * Cache: `moduleList` profile (revalidate 2 minutes)
 * Tags: 'usage', 'usage-quilt-{quiltId}'
 */
export async function getUsageHistory(quiltId: string): Promise<UsageRecord[]> {
  'use cache';
  cacheLife('moduleList');
  cacheTag(usageCacheTags.root, usageCacheTags.list, usageCacheTags.slice('quilt', quiltId));

  try {
    const result = await db
      .select()
      .from(usageRecords)
      .where(eq(usageRecords.quiltId, quiltId))
      .orderBy(desc(usageRecords.startDate), desc(usageRecords.id));

    return result as unknown as UsageRecord[];
  } catch (error) {
    dbLogger.error('Error fetching usage history for quilt', { quiltId, error });
    throw error;
  }
}

/**
 * Get currently active usage record for a quilt
 *
 * Cache: `moduleItem` profile (revalidate 5 minutes)
 * Tags: 'usage', 'usage-quilt-{quiltId}'
 */
export async function getActiveUsageRecord(quiltId: string): Promise<UsageRecord | null> {
  'use cache';
  cacheLife('moduleItem');
  cacheTag(
    usageCacheTags.root,
    usageCacheTags.slice('active', 'true'),
    usageCacheTags.slice('quilt', quiltId)
  );

  try {
    const result = await db
      .select()
      .from(usageRecords)
      .where(and(eq(usageRecords.quiltId, quiltId), isNull(usageRecords.endDate)));

    return result[0] ? (result[0] as unknown as UsageRecord) : null;
  } catch (error) {
    dbLogger.error('Error fetching active usage record', { quiltId, error });
    throw error;
  }
}

/**
 * Get ALL active usage records
 *
 * Cache: `moduleList` profile (revalidate 2 minutes)
 * Tags: 'usage', 'usage-active'
 */
export async function getAllActiveUsageRecords(): Promise<UsageRecord[]> {
  'use cache';
  cacheLife('moduleList');
  cacheTag(usageCacheTags.root, usageCacheTags.list, usageCacheTags.slice('active', 'true'));

  try {
    const result = await db
      .select()
      .from(usageRecords)
      .where(isNull(usageRecords.endDate))
      .orderBy(desc(usageRecords.startDate), desc(usageRecords.id));

    return result as unknown as UsageRecord[];
  } catch (error) {
    dbLogger.error('Error fetching all active usage records', { error });
    throw error;
  }
}

/**
 * Get ALL usage records
 *
 * Cache: `moduleList` profile (revalidate 2 minutes)
 * Tags: 'usage', 'usage-list'
 */
export async function getUsageRecords(): Promise<UsageRecord[]> {
  'use cache';
  cacheLife('moduleList');
  cacheTag(usageCacheTags.root, usageCacheTags.list);

  try {
    const result = await db
      .select()
      .from(usageRecords)
      .orderBy(desc(usageRecords.startDate), desc(usageRecords.id));

    return result as unknown as UsageRecord[];
  } catch (error) {
    dbLogger.error('Error fetching all usage records', { error });
    throw error;
  }
}

/**
 * Usage record with joined quilt information
 */
export interface UsageRecordWithQuilt {
  id: string;
  quiltId: string;
  quiltName: string | null;
  itemNumber: number | null;
  color: string | null;
  season: string | null;
  currentStatus: string | null;
  startedAt: Date;
  endedAt: Date | null;
  usageType: string | null;
  notes: string | null;
  isActive: boolean;
  duration: number | null;
}

/**
 * Get ALL usage records with quilt information
 *
 * Cache: `moduleList` profile (revalidate 2 minutes)
 * Tags: 'usage', 'usage-list'
 */
export async function getUsageRecordsWithQuilts(
  filters: { quiltId?: string; limit?: number; offset?: number } = {}
): Promise<UsageRecordWithQuilt[]> {
  'use cache';
  cacheLife('moduleList');
  const tags = [usageCacheTags.root, usageCacheTags.list, quiltsCacheTags.root];
  if (filters.quiltId) {
    tags.push(
      usageCacheTags.slice('quilt', filters.quiltId),
      quiltsCacheTags.item(filters.quiltId)
    );
  }
  cacheTag(...tags);

  try {
    const { quiltId, limit = 50, offset = 0 } = filters;

    let query = db
      .select({
        id: usageRecords.id,
        quiltId: usageRecords.quiltId,
        startDate: usageRecords.startDate,
        endDate: usageRecords.endDate,
        usageType: usageRecords.usageType,
        notes: usageRecords.notes,
        quiltName: quilts.name,
        itemNumber: quilts.itemNumber,
        color: quilts.color,
        season: quilts.season,
        currentStatus: quilts.currentStatus,
      })
      .from(usageRecords)
      .leftJoin(quilts, sql`${usageRecords.quiltId} = ${quilts.id}`)
      .orderBy(desc(usageRecords.startDate), desc(usageRecords.id))
      .limit(limit)
      .offset(offset);

    if (quiltId) {
      query = query.where(sql`${usageRecords.quiltId} = ${quiltId}`) as typeof query;
    }

    const rows = await query;

    // Transform to expected format
    return rows.map(row => {
      const endDate = row.endDate ? new Date(row.endDate) : null;
      const startDate = new Date(row.startDate);
      let duration: number | null = null;

      if (endDate) {
        const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
        duration = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      return {
        id: row.id,
        quiltId: row.quiltId,
        quiltName: row.quiltName,
        itemNumber: row.itemNumber,
        color: row.color,
        season: row.season,
        currentStatus: row.currentStatus,
        startedAt: startDate,
        endedAt: endDate,
        usageType: row.usageType,
        notes: row.notes,
        isActive: !endDate,
        duration: duration,
      };
    });
  } catch (error) {
    dbLogger.error('Error fetching usage records with quilts', { error });
    throw error;
  }
}

/**
 * Get usage stats for a specific quilt
 *
 * Cache: `moduleItem` profile (revalidate 5 minutes)
 * Tags: 'usage', 'usage-quilt-{quiltId}'
 */
export async function getUsageStats(
  quiltId: string
): Promise<{ totalDays: number; usageCount: number }> {
  'use cache';
  cacheLife('moduleItem');
  cacheTag(usageCacheTags.root, usageCacheTags.slice('quilt', quiltId), statsCacheTags.root);

  try {
    const result = await db
      .select({
        count: sql<number>`count(*)::int`,
        days: sql<number>`COALESCE(SUM(
        CASE
          WHEN ${usageRecords.endDate} IS NOT NULL
          THEN EXTRACT(DAY FROM (${usageRecords.endDate} - ${usageRecords.startDate}))
          ELSE 0
        END
      ), 0)::int`,
      })
      .from(usageRecords)
      .where(eq(usageRecords.quiltId, quiltId));

    return {
      usageCount: result[0]?.count || 0,
      totalDays: result[0]?.days || 0,
    };
  } catch (error) {
    dbLogger.error('Error fetching usage stats for quilt', { quiltId, error });
    throw error;
  }
}

// ============================================================================
// WRITE OPERATIONS
// ============================================================================

/**
 * Create a new usage record
 *
 * Invalidates: 'usage', 'usage-quilt-{quiltId}'
 */
export async function createUsageRecord(data: CreateUsageRecordData): Promise<UsageRecord> {
  try {
    assertValidUsageDates(data.startDate, data.endDate);
    dbLogger.info('Creating usage record', { quiltId: data.quiltId });

    const record = await db.transaction(async tx => {
      if (data.endDate == null) {
        const [existingActive] = await tx
          .select({ id: usageRecords.id })
          .from(usageRecords)
          .where(and(eq(usageRecords.quiltId, data.quiltId), isNull(usageRecords.endDate)))
          .limit(1)
          .for('update');

        if (existingActive) {
          throw new ConflictError('UsageRecord', 'Quilt already has an active usage record');
        }
      }

      const [created] = await tx
        .insert(usageRecords)
        .values({
          quiltId: data.quiltId,
          startDate: data.startDate,
          endDate: data.endDate,
          usageType: data.usageType,
          notes: data.notes,
        })
        .returning();

      await syncQuiltStatusForUsage(tx, data.quiltId);
      return created as unknown as UsageRecord;
    });

    invalidateUsageTags(record.id, data.quiltId, data.endDate == null);

    dbLogger.info('Usage record created', { id: record.id });
    return record;
  } catch (error) {
    dbLogger.error('Error creating usage record', { data, error });
    throw error;
  }
}

/**
 * Update a usage record
 *
 * Invalidates: 'usage', 'usage-{id}', 'usage-quilt-{quiltId}'
 */
export async function updateUsageRecord(
  id: string,
  data: UpdateUsageRecordData
): Promise<UsageRecord | null> {
  try {
    dbLogger.info('Updating usage record', { id });

    const updated = await db.transaction(async tx => {
      const [current] = await tx
        .select()
        .from(usageRecords)
        .where(eq(usageRecords.id, id))
        .limit(1)
        .for('update');

      if (!current) return null;

      const nextStartDate = data.startDate ?? current.startDate;
      const nextEndDate = data.endDate === undefined ? current.endDate : data.endDate;
      assertValidUsageDates(nextStartDate, nextEndDate);

      if (nextEndDate == null && current.endDate !== null) {
        const [existingActive] = await tx
          .select({ id: usageRecords.id })
          .from(usageRecords)
          .where(
            and(
              eq(usageRecords.quiltId, current.quiltId),
              isNull(usageRecords.endDate),
              ne(usageRecords.id, id)
            )
          )
          .limit(1)
          .for('update');

        if (existingActive) {
          throw new ConflictError('UsageRecord', 'Quilt already has an active usage record');
        }
      }

      const [record] = await tx
        .update(usageRecords)
        .set({
          ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
          ...(data.endDate !== undefined ? { endDate: data.endDate } : {}),
          ...(data.usageType !== undefined ? { usageType: data.usageType } : {}),
          ...(data.notes !== undefined ? { notes: data.notes } : {}),
          updatedAt: new Date(),
        })
        .where(eq(usageRecords.id, id))
        .returning();

      if (!record) return null;
      await syncQuiltStatusForUsage(tx, current.quiltId);
      return { record: record as unknown as UsageRecord, quiltId: current.quiltId };
    });

    if (!updated) return null;

    invalidateUsageTags(updated.record.id, updated.quiltId, updated.record.endDate == null);

    dbLogger.info('Usage record updated', { id });
    return updated.record;
  } catch (error) {
    dbLogger.error('Error updating usage record', { id, data, error });
    throw error;
  }
}

/**
 * End an active usage record
 */
export async function endUsageRecord(
  id: string,
  endDate: Date = new Date()
): Promise<UsageRecord | null> {
  try {
    dbLogger.info('Ending usage record', { id });

    const updated = await db.transaction(async tx => {
      const [current] = await tx
        .select()
        .from(usageRecords)
        .where(eq(usageRecords.id, id))
        .limit(1)
        .for('update');

      if (!current) return null;

      assertValidUsageDates(current.startDate, endDate);

      const [record] = await tx
        .update(usageRecords)
        .set({
          endDate,
          updatedAt: new Date(),
        })
        .where(eq(usageRecords.id, id))
        .returning();

      if (!record) return null;
      await syncQuiltStatusForUsage(tx, current.quiltId);
      return { record: record as unknown as UsageRecord, quiltId: current.quiltId };
    });

    if (!updated) return null;

    invalidateUsageTags(updated.record.id, updated.quiltId, false);

    dbLogger.info('Usage record ended', { id });
    return updated.record;
  } catch (error) {
    dbLogger.error('Error ending usage record', { id, error });
    throw error;
  }
}

/**
 * Delete a usage record
 */
export async function deleteUsageRecord(id: string): Promise<boolean> {
  try {
    dbLogger.info('Deleting usage record', { id });

    const deleted = await db.transaction(async tx => {
      const [current] = await tx
        .select()
        .from(usageRecords)
        .where(eq(usageRecords.id, id))
        .limit(1)
        .for('update');

      if (!current) return null;

      await tx.delete(usageRecords).where(eq(usageRecords.id, id));
      await syncQuiltStatusForUsage(tx, current.quiltId);
      return current;
    });

    if (!deleted) return false;

    invalidateUsageTags(id, deleted.quiltId, deleted.endDate == null);

    return true;
  } catch (error) {
    dbLogger.error('Error deleting usage record', { id, error });
    throw error;
  }
}

// ============================================================================
// Compatibility exports. The primary functions use Next.js persistent caching.
// ============================================================================

export const getUsageRecordByIdCached = getUsageRecordById;
export const getUsageHistoryCached = getUsageHistory;
export const getActiveUsageRecordCached = getActiveUsageRecord;
export const getAllActiveUsageRecordsCached = getAllActiveUsageRecords;
export const getUsageRecordsCached = getUsageRecords;
export const getUsageStatsCached = getUsageStats;
