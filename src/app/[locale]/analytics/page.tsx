import { connection } from 'next/server';

import { auth } from '@/auth';
import { requirePageModuleAccess } from '@/lib/module-access';
import { countQuilts, getQuilts } from '@/lib/data/quilts';
import { getAnalyticsData } from '@/lib/data/stats';
import { getUsageRecords } from '@/lib/data/usage';
import { calculateAllQuiltsUsageStats } from '@/lib/usage-statistics';
import { AnalyticsPageClient } from './_components/AnalyticsPageClient';

export default async function AnalyticsPage() {
  await connection();

  requirePageModuleAccess(await auth(), 'quilts');

  // countQuilts() / getQuilts() exclude LOST quilts by default so already-lost
  // quilts are not flagged as "consider removal" in usage frequency rankings.
  const [analyticsData, activeQuiltCount, usageRecords] = await Promise.all([
    getAnalyticsData(),
    countQuilts(),
    getUsageRecords(),
  ]);

  const quilts = activeQuiltCount
    ? await getQuilts({
        limit: activeQuiltCount,
        sortBy: 'itemNumber',
        sortOrder: 'asc',
      })
    : [];

  const usageStats = calculateAllQuiltsUsageStats(
    quilts.map(quilt => ({
      id: quilt.id,
      name: quilt.name,
      itemNumber: quilt.itemNumber,
      season: quilt.season,
    })),
    usageRecords.map(record => ({
      id: record.id,
      quiltId: record.quiltId,
      startDate: record.startDate,
      endDate: record.endDate,
    }))
  );

  return (
    <AnalyticsPageClient
      initialAnalytics={{
        overview: analyticsData.overview,
        statusDistribution: {
          IN_USE: analyticsData.statusDistribution.inUse,
          STORAGE: analyticsData.statusDistribution.storage,
          MAINTENANCE: analyticsData.statusDistribution.maintenance,
          LOST: analyticsData.statusDistribution.lost,
        },
        seasonDistribution: analyticsData.seasonDistribution,
        usageBySeason: analyticsData.usageBySeason,
        mostUsedQuilts: analyticsData.mostUsedQuilts,
        usageByYear: analyticsData.usageByYear.map(item => ({
          year: Number.parseInt(item.period, 10),
          count: item.count,
        })),
        usageByMonth: analyticsData.usageByMonth.map(item => ({
          month: item.period,
          count: item.count,
        })),
      }}
      initialUsageStats={usageStats}
    />
  );
}
