'use server';

import { z } from 'zod';
import { auth } from '@/auth';
import { authorizeModuleSession } from '@/lib/module-access';
import {
  internalErrorResult,
  notFoundErrorResult,
  validationErrorResult,
  zodFieldErrors,
  type ActionResult,
} from '@/lib/api/action-result';
import { sanitizeApiInput } from '@/lib/sanitization';
import { RecordNotFoundError } from '@/lib/data/errors';
import {
  getSpirits,
  getSpiritById,
  createSpirit as createSpiritData,
  updateSpirit as updateSpiritData,
  deleteSpirit as deleteSpiritData,
  countSpirits,
  type SpiritFilters,
} from '@/lib/data/spirits';
import {
  createSpiritSchema,
  updateSpiritSchema,
  spiritSearchSchema,
  type Spirit,
  type CreateSpiritInput,
  type UpdateSpiritInput,
  type SpiritSearchInput,
} from '@/modules/spirits/schema';

// ============================================================================
// Action Result Types
// ============================================================================

const spiritIdSchema = z.uuid('ID 无效');

async function requireAuthenticatedUser() {
  return authorizeModuleSession(await auth(), 'spirits');
}

function toDataLayerFilters(input?: SpiritSearchInput): SpiritFilters {
  return {
    ...(input?.filters?.spiritType ? { spiritType: input.filters.spiritType } : {}),
    ...(input?.filters?.status ? { status: input.filters.status } : {}),
    ...(input?.filters?.bottleStatus ? { bottleStatus: input.filters.bottleStatus } : {}),
    ...(input?.filters?.includeInactive !== undefined
      ? { includeInactive: input.filters.includeInactive }
      : {}),
    ...(input?.filters?.brand ? { brand: input.filters.brand } : {}),
    ...(input?.filters?.country ? { country: input.filters.country } : {}),
    ...(input?.filters?.region ? { region: input.filters.region } : {}),
    ...(input?.filters?.limitedEdition !== undefined
      ? { limitedEdition: input.filters.limitedEdition }
      : {}),
    ...(input?.filters?.search ? { search: input.filters.search } : {}),
    ...(input?.take !== undefined ? { limit: input.take } : {}),
    ...(input?.skip !== undefined ? { offset: input.skip } : {}),
    ...(input?.sortBy ? { sortBy: input.sortBy } : {}),
    ...(input?.sortOrder ? { sortOrder: input.sortOrder } : {}),
  };
}

// ============================================================================
// Actions
// ============================================================================

/**
 * Get spirits list with filters
 */
export async function getSpiritsAction(
  input?: SpiritSearchInput
): Promise<ActionResult<{ spirits: Spirit[]; total: number; hasMore: boolean }>> {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) {
      return authResult.result;
    }

    // Validate input if provided
    let validatedInput = input;
    if (input) {
      const validation = spiritSearchSchema.safeParse(input);
      if (!validation.success) {
        return validationErrorResult('查询参数无效', zodFieldErrors(validation.error));
      }
      validatedInput = validation.data;
    }

    const filters = toDataLayerFilters(validatedInput);
    const [spirits, total] = await Promise.all([getSpirits(filters), countSpirits(filters)]);
    const hasMore = (filters.offset ?? 0) + spirits.length < total;

    return {
      success: true,
      data: { spirits, total, hasMore },
    };
  } catch (error) {
    console.error('[Server Action] getSpiritsAction error:', error);
    return internalErrorResult('获取藏酒列表失败');
  }
}

/**
 * Get single spirit by ID
 */
export async function getSpiritAction(id: string): Promise<ActionResult<Spirit>> {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = spiritIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('ID 无效');
    }

    const spirit = await getSpiritById(parsedId.data);
    if (!spirit) {
      return notFoundErrorResult('藏酒不存在');
    }

    return {
      success: true,
      data: spirit,
    };
  } catch (error) {
    console.error('[Server Action] getSpiritAction error:', error);
    return internalErrorResult('获取藏酒失败');
  }
}

/**
 * Create a new spirit
 */
export async function createSpiritAction(input: CreateSpiritInput): Promise<ActionResult<Spirit>> {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) {
      return authResult.result;
    }

    // Validate input
    const validation = createSpiritSchema.safeParse(sanitizeApiInput(input));
    if (!validation.success) {
      return validationErrorResult('输入数据无效', zodFieldErrors(validation.error));
    }

    const spirit = await createSpiritData(validation.data);

    return {
      success: true,
      data: spirit,
    };
  } catch (error) {
    console.error('[Server Action] createSpiritAction error:', error);
    return internalErrorResult('创建藏酒失败');
  }
}

/**
 * Update an existing spirit
 */
export async function updateSpiritAction(
  id: string,
  input: UpdateSpiritInput
): Promise<ActionResult<Spirit>> {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = spiritIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('ID 无效');
    }

    // Validate input
    const validation = updateSpiritSchema.safeParse(sanitizeApiInput(input));
    if (!validation.success) {
      return validationErrorResult('输入数据无效', zodFieldErrors(validation.error));
    }

    const spirit = await updateSpiritData(parsedId.data, validation.data);

    return {
      success: true,
      data: spirit,
    };
  } catch (error) {
    console.error('[Server Action] updateSpiritAction error:', error);
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('藏酒不存在');
    }
    return internalErrorResult('更新藏酒失败');
  }
}

/**
 * Delete a spirit
 */
export async function deleteSpiritAction(id: string): Promise<ActionResult<void>> {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = spiritIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('ID 无效');
    }

    const deleted = await deleteSpiritData(parsedId.data);

    if (!deleted) {
      return notFoundErrorResult('藏酒不存在');
    }

    return {
      success: true,
      data: undefined,
    };
  } catch (error) {
    console.error('[Server Action] deleteSpiritAction error:', error);
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('藏酒不存在');
    }
    return internalErrorResult('删除藏酒失败');
  }
}
