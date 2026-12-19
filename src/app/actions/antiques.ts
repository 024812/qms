'use server';

import { z } from 'zod';
import { auth } from '@/auth';
import { ModuleAccessError, requireModuleAccess } from '@/lib/module-access';
import {
  countAntiques,
  createAntique as createAntiqueData,
  deleteAntique as deleteAntiqueData,
  getAntiqueById,
  getAntiques,
  updateAntique as updateAntiqueData,
} from '@/lib/data/antiques';
import { sanitizeApiInput } from '@/lib/sanitization';
import {
  antiqueFiltersSchema,
  createAntiqueSchema,
  updateAntiqueSchema,
  type AntiqueItem,
  type AntiqueCategory,
  type AntiqueStatus,
} from '@/modules/antiques/schema';
import type { AntiqueSortField, SortOrder } from '@/lib/data/antiques';
import { RecordNotFoundError } from '@/lib/data/errors';
import {
  internalErrorResult,
  notFoundErrorResult,
  unauthorizedErrorResult,
  validationErrorResult,
  zodFieldErrors,
  type ActionResult,
} from '@/lib/api/action-result';

function normalizeAntiqueInputDates<
  T extends Record<string, unknown> & {
    appraisalDate?: unknown;
    acquiredDate?: unknown;
    soldDate?: unknown;
  },
>(input: T): T {
  const normalized = { ...input };

  if (typeof normalized.appraisalDate === 'string') {
    normalized.appraisalDate = new Date(normalized.appraisalDate);
  }

  if (typeof normalized.acquiredDate === 'string') {
    normalized.acquiredDate = new Date(normalized.acquiredDate);
  }

  if (typeof normalized.soldDate === 'string') {
    normalized.soldDate = new Date(normalized.soldDate);
  }

  return normalized;
}

const getAntiquesFiltersSchema = antiqueFiltersSchema.extend({
  minValue: z.coerce.number().nonnegative().optional(),
  maxValue: z.coerce.number().nonnegative().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  sortBy: z
    .enum(['itemNumber', 'name', 'category', 'currentValue', 'createdAt', 'updatedAt'])
    .optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

/**
 * Get antiques with filtering, sorting, and pagination
 */
export async function getAntiquesAction(filters?: {
  category?: AntiqueCategory;
  status?: AntiqueStatus;
  includeSold?: boolean;
  era?: string;
  dynasty?: string;
  search?: string;
  minValue?: number;
  maxValue?: number;
  limit?: number;
  offset?: number;
  sortBy?: AntiqueSortField;
  sortOrder?: SortOrder;
}): Promise<ActionResult<{ antiques: AntiqueItem[]; total: number; hasMore: boolean }>> {
  try {
    const session = await auth();
    requireModuleAccess(session, 'antiques');

    let validatedFilters = filters;
    if (filters !== undefined) {
      const sanitized = sanitizeApiInput(filters);
      const parsed = getAntiquesFiltersSchema.safeParse(sanitized);
      if (!parsed.success) {
        return validationErrorResult('查询参数无效', zodFieldErrors(parsed.error));
      }
      validatedFilters = parsed.data;
    }

    const antiques = await getAntiques(validatedFilters);
    const total = await countAntiques(validatedFilters);
    const hasMore = (validatedFilters?.offset ?? 0) + antiques.length < total;

    return {
      success: true,
      data: {
        antiques,
        total,
        hasMore,
      },
    };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return unauthorizedErrorResult('您没有权限访问文玩管理模块');
    }
    return internalErrorResult('获取文玩列表失败');
  }
}

/**
 * Get a single antique by ID
 */
export async function getAntiqueAction(id: string): Promise<ActionResult<AntiqueItem | null>> {
  try {
    const session = await auth();
    requireModuleAccess(session, 'antiques');

    if (!id || typeof id !== 'string') {
      return validationErrorResult('文玩 ID 无效');
    }

    const antique = await getAntiqueById(id);
    return {
      success: true,
      data: antique,
    };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return unauthorizedErrorResult('您没有权限访问文玩管理模块');
    }
    return internalErrorResult('获取文玩详情失败');
  }
}

/**
 * Create a new antique
 */
export async function createAntiqueAction(input: unknown): Promise<ActionResult<AntiqueItem>> {
  try {
    const session = await auth();
    requireModuleAccess(session, 'antiques');

    const sanitized = sanitizeApiInput(input as Record<string, unknown>);
    const normalized = normalizeAntiqueInputDates(sanitized);
    const parsed = createAntiqueSchema.safeParse(normalized);

    if (!parsed.success) {
      return validationErrorResult('输入数据验证失败', zodFieldErrors(parsed.error));
    }

    const antique = await createAntiqueData(parsed.data);
    return {
      success: true,
      data: antique,
    };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return unauthorizedErrorResult('您没有权限创建文玩');
    }
    return internalErrorResult('创建文玩失败');
  }
}

/**
 * Update an existing antique
 */
export async function updateAntiqueAction(input: unknown): Promise<ActionResult<AntiqueItem>> {
  try {
    const session = await auth();
    requireModuleAccess(session, 'antiques');

    const sanitized = sanitizeApiInput(input as Record<string, unknown>);
    const normalized = normalizeAntiqueInputDates(sanitized);
    const parsed = updateAntiqueSchema.safeParse(normalized);

    if (!parsed.success) {
      return validationErrorResult('输入数据验证失败', zodFieldErrors(parsed.error));
    }

    // No pre-read: `updateAntique` locks the row and throws
    // `RecordNotFoundError`, so a separate existence check would only add a
    // round-trip and a TOCTOU window.
    const antique = await updateAntiqueData(parsed.data);
    return {
      success: true,
      data: antique,
    };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return unauthorizedErrorResult('您没有权限更新文玩');
    }

    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('文玩不存在');
    }

    return internalErrorResult('更新文玩失败');
  }
}

/**
 * Delete an antique
 */
export async function deleteAntiqueAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await auth();
    requireModuleAccess(session, 'antiques');

    if (!id || typeof id !== 'string') {
      return validationErrorResult('文玩 ID 无效');
    }

    const deleted = await deleteAntiqueData(id);

    if (!deleted) {
      return notFoundErrorResult('文玩不存在');
    }

    return {
      success: true,
      data: { id },
    };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return unauthorizedErrorResult('您没有权限删除文玩');
    }

    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('文玩不存在');
    }

    return internalErrorResult('删除文玩失败');
  }
}
