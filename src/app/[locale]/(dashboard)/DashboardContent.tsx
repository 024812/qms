'use client';

import { Link } from '@/i18n/routing';
import { useDashboardStats } from '@/hooks/useDashboard';
import { useTranslations, useLocale } from 'next-intl';
import { DashboardStatsSkeleton, CardSkeleton } from '@/components/ui/skeleton-layouts';
import { ErrorAlert } from '@/components/ui/error-alert';
import { Package, Activity, Archive, History, PackageOpen, ArrowUpRight } from 'lucide-react';
import { PageTransition } from '@/components/motion/PageTransition';
import { AnimatedList, AnimatedListItem } from '@/components/motion/AnimatedList';
import { EmptyState } from '@/components/ui/empty-state';
import { WeatherForecastWidget } from '@/components/weather/WeatherForecast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import type { DashboardHistoricalUsage, DashboardInUseQuilt } from '@/lib/types/dashboard';

export function DashboardContent() {
  const { data: stats, isLoading, error } = useDashboardStats();
  const t = useTranslations();
  const locale = useLocale();

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* Stats Cards Skeleton */}
        <DashboardStatsSkeleton cards={3} />
        {/* Charts Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CardSkeleton className="h-80" />
          <CardSkeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <ErrorAlert title={t('common.error')} message={error.message} />
      </div>
    );
  }

  const overview = stats?.overview || {
    totalQuilts: 0,
    inUseCount: 0,
    storageCount: 0,
    maintenanceCount: 0,
  };

  const inUseQuilts = stats?.inUseQuilts || [];
  const historicalUsage = stats?.historicalUsage || [];

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Weather Forecast at Top */}
        <WeatherForecastWidget />

        {/* Enhanced Stats Grid - 3 Crisp Linear KPI Cards */}
        <AnimatedList className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Total Quilts Card */}
          <AnimatedListItem>
            <Card className="hover:border-foreground/25 transition-colors">
              <CardContent className="pt-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-foreground/60" aria-hidden="true" />
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {t('dashboard.stats.totalQuilts')}
                      </p>
                    </div>
                    <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                      {overview.totalQuilts}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('dashboard.stats.totalQuiltsLabel')}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
                    <Package className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </AnimatedListItem>

          {/* In Use Card */}
          <AnimatedListItem>
            <Card className="hover:border-foreground/25 transition-colors">
              <CardContent className="pt-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {t('dashboard.stats.inUse')}
                      </p>
                    </div>
                    <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                      {overview.inUseCount}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('dashboard.stats.inUseLabel')}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </AnimatedListItem>

          {/* Storage Card */}
          <AnimatedListItem>
            <Card className="hover:border-foreground/25 transition-colors">
              <CardContent className="pt-1">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {t('dashboard.stats.storage')}
                      </p>
                    </div>
                    <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                      {overview.storageCount}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('dashboard.stats.storageLabel')}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
                    <Archive className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </AnimatedListItem>
        </AnimatedList>

        {/* Tabbed Content Section */}
        <Card className="py-0 gap-0 overflow-hidden">
          <Tabs defaultValue="current" className="w-full gap-0">
            <div className="border-b border-border bg-muted/30 px-4 py-2.5">
              <TabsList className="justify-start">
                <TabsTrigger value="current" className="flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('dashboard.tabs.currentUse')}</span>
                  {inUseQuilts.length > 0 && (
                    <span className="ml-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-foreground">
                      {inUseQuilts.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center gap-2">
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('dashboard.tabs.historicalUse')}</span>
                  {historicalUsage.length > 0 && (
                    <span className="ml-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-foreground">
                      {historicalUsage.length}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="current" className="mt-0">
              <CardContent className="divide-y divide-border/70 p-0">
                {inUseQuilts.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={PackageOpen}
                      title={t('pages.noQuiltsInUse')}
                      description={t('pages.noQuiltsDescription')}
                    />
                  </div>
                ) : (
                  inUseQuilts.map((quilt: DashboardInUseQuilt) => (
                    <Link
                      key={quilt.id}
                      href={`/quilts?search=${encodeURIComponent(quilt.name)}`}
                      prefetch={false}
                      className="group block px-6 py-3.5 hover:bg-muted/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-foreground truncate">{quilt.name}</span>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                            #{quilt.itemNumber}
                          </span>
                          <span
                            className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                              quilt.season === 'WINTER'
                                ? 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                                : quilt.season === 'SUMMER'
                                  ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                  : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {t(`season.${quilt.season}`)}
                          </span>
                          <span className="text-xs text-muted-foreground truncate tabular-nums">
                            {quilt.fillMaterial} · {quilt.weightGrams}g · {quilt.location}
                          </span>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                          {t('pages.viewDetails')}
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <CardContent className="divide-y divide-border/70 p-0">
                {historicalUsage.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={History}
                      title={t('pages.noHistoricalRecords')}
                      description={t('pages.historicalUsage')}
                    />
                  </div>
                ) : (
                  historicalUsage.map((record: DashboardHistoricalUsage) => (
                    <Link
                      key={record.id}
                      href={`/quilts?search=${encodeURIComponent(record.quiltName)}`}
                      prefetch={false}
                      className="group block px-6 py-3.5 hover:bg-muted/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="w-11 shrink-0 rounded border border-border bg-muted/50 py-0.5 text-center font-mono text-xs font-medium tabular-nums text-foreground">
                            {record.year}
                          </span>
                          <span className="font-medium text-foreground truncate">
                            {record.quiltName}
                          </span>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                            #{record.itemNumber}
                          </span>
                          <span
                            className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                              record.season === 'WINTER'
                                ? 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                                : record.season === 'SUMMER'
                                  ? 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                  : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {t(`season.${record.season}`)}
                          </span>
                          <span className="text-xs text-muted-foreground truncate tabular-nums">
                            {new Date(record.startDate).toLocaleDateString(locale, {
                              month: 'short',
                              day: 'numeric',
                            })}
                            {record.endDate && (
                              <>
                                {' → '}
                                {new Date(record.endDate).toLocaleDateString(locale, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </>
                            )}
                          </span>
                        </div>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-foreground transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </PageTransition>
  );
}
