import {
  getCardStatsAction,
  getMonthlyBuySellDataAction,
  getRecentActivityAction,
} from '@/app/actions/cards';
import { auth } from '@/auth';
import { requirePageModuleAccess } from '@/lib/module-access';
import { CreditCard, DollarSign, TrendingUp, ShoppingCart } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MonthlyChart } from '@/components/cards/MonthlyChart';
import { RecentActivityList } from '@/components/cards/RecentActivityList';

type Props = {
  params: Promise<{ locale: string }>;
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default async function CardOverviewPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('cards.overview');

  requirePageModuleAccess(await auth(), 'cards');

  const [statsResult, monthlyDataResult, recentActivitiesResult] = await Promise.all([
    getCardStatsAction(),
    getMonthlyBuySellDataAction(),
    getRecentActivityAction(10),
  ]);

  if (!statsResult.success) {
    throw new Error(statsResult.error.message);
  }

  if (!monthlyDataResult.success) {
    throw new Error(monthlyDataResult.error.message);
  }

  if (!recentActivitiesResult.success) {
    throw new Error(recentActivitiesResult.error.message);
  }

  const stats = statsResult.data;
  const monthlyData = monthlyDataResult.data;
  const recentActivities = recentActivitiesResult.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Collection Cost */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('collectionCost')}
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(stats.collectionCost)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t('collectionCostDesc')}</p>
          </CardContent>
        </Card>

        {/* Total Historical Spend */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('totalSpend')}
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(stats.totalSpend)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t('totalSpendDesc')}</p>
          </CardContent>
        </Card>

        {/* Total Sold Amount */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('totalSales')}
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(stats.totalSold)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t('totalSalesDesc')}</p>
          </CardContent>
        </Card>

        {/* Realized P&L */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('realizedPnL')}
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-semibold tabular-nums ${
                stats.totalProfit >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(stats.totalProfit)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t('realizedPnLDesc')}</p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Chart & Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">{t('monthlyBuySell')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyChart data={monthlyData} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">{t('recentActivity')}</CardTitle>
          </CardHeader>
          <CardContent>
            <RecentActivityList activities={recentActivities} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
