/**
 * Usage Record HTTP compatibility route.
 *
 * Internal app flows use the DAL + server action path. This route remains as
 * an external HTTP surface for record-level operations.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getUsageRecordById, updateUsageRecord, deleteUsageRecord } from '@/lib/data/usage';
import { ConflictError } from '@/lib/data/errors';
import { sanitizeApiInput } from '@/lib/sanitization';
import { UsageTypeSchema } from '@/lib/validations/quilt';
import {
  createBadRequestResponse,
  createConflictResponse,
  createSuccessResponse,
  createValidationErrorResponse,
  createNotFoundResponse,
  createInternalErrorResponse,
} from '@/lib/api/response';
import { requireApiModule } from '@/lib/api/route-auth';
import { zodFieldErrors } from '@/lib/api/action-result';

// Input validation schema for updates
const updateUsageRecordSchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional().nullable(),
  usageType: UsageTypeSchema.optional(),
  notes: z.string().max(500).optional().nullable(),
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/usage/[id]
 *
 * Get a single usage record by ID.
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireApiModule('quilts');
    if (!authResult.ok) return authResult.response;

    const { id } = await params;

    const record = await getUsageRecordById(id);

    if (!record) {
      return createNotFoundResponse('使用记录');
    }

    return createSuccessResponse({ record });
  } catch (error) {
    return createInternalErrorResponse('获取使用记录失败', error);
  }
}

/**
 * PUT /api/usage/[id]
 *
 * Update a usage record.
 *
 * Request Body:
 * - startDate: string (optional) - Start date in ISO format
 * - endDate: string (optional) - End date in ISO format
 * - notes: string (optional) - Notes
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireApiModule('quilts');
    if (!authResult.ok) return authResult.response;

    const { id } = await params;
    const rawBody = await request.json();

    // Sanitize input to prevent XSS (Requirements: 11.1)
    const body = sanitizeApiInput(rawBody);

    // Validate input using Zod schema
    const validationResult = updateUsageRecordSchema.safeParse(body);

    if (!validationResult.success) {
      return createValidationErrorResponse(
        '使用记录数据验证失败',
        zodFieldErrors(validationResult.error)
      );
    }

    // Check if record exists
    const existingRecord = await getUsageRecordById(id);
    if (!existingRecord) {
      return createNotFoundResponse('使用记录');
    }

    const nextStartDate = validationResult.data.startDate ?? existingRecord.startDate;
    const nextEndDate =
      validationResult.data.endDate === undefined
        ? existingRecord.endDate
        : validationResult.data.endDate;

    if (nextEndDate && nextEndDate < nextStartDate) {
      return createValidationErrorResponse('使用记录数据验证失败', {
        endDate: ['结束日期不能早于开始日期'],
      });
    }

    // Update the record
    const record = await updateUsageRecord(id, validationResult.data);

    if (!record) {
      return createNotFoundResponse('使用记录');
    }

    return createSuccessResponse({ record });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return createBadRequestResponse('Request body must be valid JSON');
    }
    if (error instanceof ConflictError) {
      return createConflictResponse(error.message);
    }
    return createInternalErrorResponse('更新使用记录失败', error);
  }
}

export const PATCH = PUT;

/**
 * DELETE /api/usage/[id]
 *
 * Delete a usage record.
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await requireApiModule('quilts');
    if (!authResult.ok) return authResult.response;

    const { id } = await params;

    // Check if record exists
    const existingRecord = await getUsageRecordById(id);
    if (!existingRecord) {
      return createNotFoundResponse('使用记录');
    }

    // Delete the record
    const success = await deleteUsageRecord(id);

    if (!success) {
      return createNotFoundResponse('使用记录');
    }

    return createSuccessResponse({ deleted: true, id });
  } catch (error) {
    return createInternalErrorResponse('删除使用记录失败', error);
  }
}
