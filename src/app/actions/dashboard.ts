'use server';

import { auth } from '@/auth';
import { unauthorizedErrorResult, type ActionResult } from '@/lib/api/action-result';
import { getDashboardStats } from '@/lib/data/stats';
import { ModuleAccessError, requireModuleAccess } from '@/lib/module-access';
import type { DashboardStatsView } from '@/lib/types/dashboard';

async function requireQuiltsDashboardUser() {
  const session = await auth();
  requireModuleAccess(session, 'quilts');
  return session;
}

function buildDashboardStatsView(): Promise<DashboardStatsView> {
  return getDashboardStats().then(dashboardStats => {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    const monthDay = `${String(currentMonth).padStart(2, '0')}-${String(currentDay).padStart(2, '0')}`;

    return {
      overview: {
        totalQuilts: dashboardStats.statusCounts.total - dashboardStats.statusCounts.lost,
        inUseCount: dashboardStats.statusCounts.inUse,
        storageCount: dashboardStats.statusCounts.storage,
        maintenanceCount: dashboardStats.statusCounts.maintenance,
        lostCount: dashboardStats.statusCounts.lost,
      },
      distribution: {
        seasonal: dashboardStats.seasonalCounts,
      },
      inUseQuilts: dashboardStats.inUseQuilts.map(quilt => ({
        ...quilt,
        itemNumber: quilt.itemNumber,
      })),
      historicalUsage: dashboardStats.historicalUsage.map(record => ({
        ...record,
        itemNumber: record.itemNumber,
        startDate: record.startDate.toISOString(),
        endDate: record.endDate ? record.endDate.toISOString() : null,
      })),
      date: {
        today: today.toISOString(),
        monthDay,
      },
      lastUpdated: new Date().toISOString(),
    };
  });
}

export async function getDashboardStatsAction(): Promise<ActionResult<DashboardStatsView>> {
  try {
    await requireQuiltsDashboardUser();

    return {
      success: true,
      data: await buildDashboardStatsView(),
    };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return unauthorizedErrorResult(error.message);
    }

    return {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to load dashboard statistics',
      },
    };
  }
}
