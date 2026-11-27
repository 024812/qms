/**
 * Export Data REST API
 *
 * GET /api/settings/export - Export all data
 *
 * Requirements: 1.2, 1.3 - REST API for settings
 * Requirements: 5.3 - Consistent API response format
 */

import { getExportData } from '@/lib/data/settings';
import { createSuccessResponse, createInternalErrorResponse } from '@/lib/api/response';
import { requireApiAdmin } from '@/lib/api/route-auth';

/**
 * GET /api/settings/export
 *
 * Export all data including:
 * - All quilts
 * - All usage records
 * - Export timestamp
 */
export async function GET() {
  try {
    const authResult = await requireApiAdmin();
    if (!authResult.ok) return authResult.response;

    const { quilts, usageRecords } = await getExportData();

    return createSuccessResponse({
      export: {
        exportDate: new Date().toISOString(),
        quilts,
        usageRecords,
      },
    });
  } catch (error) {
    return createInternalErrorResponse('导出数据失败', error);
  }
}
