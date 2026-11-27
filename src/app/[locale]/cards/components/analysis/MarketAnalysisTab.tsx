'use client';

/**
 * Market Analysis Tab
 *
 * Displays market valuation, AI insights, and recent sales with interactive filtering.
 * Extracted from AnalysisPanel for better maintainability.
 */

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  TrendingUp,
  TrendingDown,
  HelpCircle,
  ExternalLink,
  Loader2,
  Search,
  Filter,
  EyeOff,
  Code,
  RefreshCw,
  Gavel,
  ShoppingCart,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  getEbaySoldSearchUrl,
  getEbayActiveSearchUrl,
  generateCardSearchQuery,
} from '@/lib/services/card-market';
import type { QuickAnalysisResult } from '@/modules/cards/services/ai-card-service';

import Image from 'next/image';

export interface CardDetailsForAnalysis {
  playerName?: string;
  year?: number;
  brand?: string;
  cardNumber?: string;
  series?: string;
  parallel?: string;
  grade?: number;
  gradingCompany?: string;
}

export interface MarketAnalysisTabProps {
  data: QuickAnalysisResult | null;
  loading: boolean;
  cardDetails?: CardDetailsForAnalysis;
  customQuery?: string;
  excludedIds?: string[];
  onUpdateAnalysis?: (params: {
    newQuery?: string;
    newExcludedIds?: string[];
    forceRefresh?: boolean;
  }) => Promise<void>;
}

export function MarketAnalysisTab({
  data,
  loading,
  cardDetails,
  customQuery = '',
  excludedIds = [],
  onUpdateAnalysis,
}: MarketAnalysisTabProps) {
  const t = useTranslations('cards.analysis');

  // Local UI State
  const [isSearchDialogOpen, setIsSearchDialogOpen] = useState(false);
  const [localQueryInput, setLocalQueryInput] = useState(customQuery);
  const [isUpdating, setIsUpdating] = useState(false);

  // State synced via onOpenChange instead of useEffect to avoid linter warning

  const activeData = data;

  // Safe card details for generating links
  const activeCardDetails = {
    playerName: cardDetails?.playerName || '',
    year: cardDetails?.year || new Date().getFullYear(),
    brand: cardDetails?.brand || '',
    series: cardDetails?.series,
    cardNumber: cardDetails?.cardNumber,
    parallel: cardDetails?.parallel,
    gradingCompany: cardDetails?.gradingCompany,
    grade: cardDetails?.grade,
  };

  const handleApplySearch = async () => {
    if (!onUpdateAnalysis) return;
    setIsUpdating(true);
    await onUpdateAnalysis({ newQuery: localQueryInput });
    setIsUpdating(false);
    setIsSearchDialogOpen(false);
  };

  const handleForceRefresh = async () => {
    if (!onUpdateAnalysis) return;
    setIsUpdating(true);
    await onUpdateAnalysis({ forceRefresh: true });
    setIsUpdating(false);
  };

  const handleExcludeItem = async (url: string) => {
    if (!onUpdateAnalysis) return;
    const newExcluded = [...excludedIds, url];
    setIsUpdating(true);
    await onUpdateAnalysis({ newExcludedIds: newExcluded });
    setIsUpdating(false);
  };

  const handleClearFilters = async () => {
    if (!onUpdateAnalysis) return;
    setIsUpdating(true);
    await onUpdateAnalysis({ newQuery: '', newExcludedIds: [] });
    setIsUpdating(false);
  };

  const trendColor = useMemo(() => {
    if (!activeData) return 'text-gray-500';
    return activeData.valuation.trend30d >= 0 ? 'text-green-600' : 'text-red-600';
  }, [activeData]);

  const TrendIcon = useMemo(() => {
    if (!activeData) return HelpCircle;
    return activeData.valuation.trend30d >= 0 ? TrendingUp : TrendingDown;
  }, [activeData]);

  const hasActiveFilters = excludedIds.length > 0 || customQuery;
  const isLoading = loading || isUpdating;

  if (isLoading && !activeData) {
    return (
      <div className="space-y-4">
        <div className="h-24 w-full bg-muted animate-pulse rounded-lg" />
        <div className="h-40 w-full bg-muted animate-pulse rounded-lg" />
        <div className="h-60 w-full bg-muted animate-pulse rounded-lg" />
      </div>
    );
  }

  if (!activeData) {
    return null;
  }

  return (
    <div className="space-y-4 flex flex-col flex-1">
      {/* Refresh Indicator */}
      {isUpdating && (
        <div className="flex items-center text-xs text-primary justify-end">
          <Loader2 className="w-3 h-3 animate-spin mr-1" aria-hidden="true" />
          Updating...
        </div>
      )}

      {/* 1. Valuation Hero */}
      <Card
        className={`border-l-4 ${activeData.valuation.trend30d >= 0 ? 'border-l-emerald-500' : 'border-l-rose-500'} shadow-sm`}
      >
        <CardContent className="pt-6">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="text-sm text-muted-foreground font-medium">{t('estimatedValue')}</p>

                {/* Clear Filters Button if filters active */}
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 px-2 text-[10px] text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                    onClick={handleClearFilters}
                  >
                    Reset ({excludedIds.length} excluded)
                  </Button>
                )}
              </div>

              <h2 className="text-3xl font-bold mt-1">
                ${activeData.valuation.value.toLocaleString()}
              </h2>
            </div>
            <div className={`flex flex-col items-end ${trendColor}`}>
              <div className="flex items-center gap-1 font-bold bg-muted px-2 py-1 rounded-md">
                <TrendIcon className="h-4 w-4" aria-hidden="true" />
                <span>
                  {activeData.valuation.trend30d > 0 ? '+' : ''}
                  {activeData.valuation.trend30d}%
                </span>
              </div>
              <span className="text-xs text-muted-foreground mt-1">{t('trend30d')}</span>
            </div>
          </div>

          <div className="mt-4 flex gap-2 justify-between items-center">
            <div className="flex gap-2">
              <Badge variant="secondary" className="text-xs">
                {t('confidence')}: {t(`confidenceLevels.${activeData.valuation.confidence}`)}
              </Badge>
              <div className="flex gap-2">
                {/* eBay Links */}
                <a
                  href={getEbaySoldSearchUrl(
                    customQuery || (cardDetails ? generateCardSearchQuery(activeCardDetails) : '')
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/60 transition-colors"
                  title="View Sold Listings on eBay"
                >
                  <Gavel className="w-3 h-3" aria-hidden="true" />
                  eBay Sold
                </a>
                <a
                  href={getEbayActiveSearchUrl(
                    customQuery || (cardDetails ? generateCardSearchQuery(activeCardDetails) : '')
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/80 border border-blue-200 dark:border-blue-800/60 transition-colors"
                  title="View Active Listings on eBay"
                >
                  <ShoppingCart className="w-3 h-3" aria-hidden="true" />
                  eBay Active
                </a>
              </div>
            </div>

            <div className="flex gap-1">
              {/* Force Refresh Button */}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Force refresh data from eBay"
                className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-accent"
                onClick={handleForceRefresh}
                disabled={isUpdating}
                title="Force refresh data from eBay"
              >
                <RefreshCw
                  className={cn('w-3.5 h-3.5', isUpdating && 'animate-spin')}
                  aria-hidden="true"
                />
              </Button>

              {/* Edit Search Dialog */}
              <Dialog
                open={isSearchDialogOpen}
                onOpenChange={open => {
                  if (open) setLocalQueryInput(customQuery);
                  setIsSearchDialogOpen(open);
                }}
              >
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                    <Search className="w-3 h-3" aria-hidden="true" />
                    Edit Search
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Search Query</DialogTitle>
                    <DialogDescription>
                      Modify the search query used to find recent sales data on eBay.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="query">Search Query</Label>
                      <Input
                        id="query"
                        value={localQueryInput}
                        placeholder={
                          cardDetails
                            ? `${cardDetails.year} ${cardDetails.brand} ${cardDetails.playerName} ${cardDetails.series || ''} ${cardDetails.parallel || ''}`
                                .replace(/\s+/g, ' ')
                                .trim()
                            : 'Enter search terms'
                        }
                        onChange={e => setLocalQueryInput(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Defaults to: {cardDetails?.year} {cardDetails?.brand}{' '}
                        {cardDetails?.playerName} {cardDetails?.cardNumber} {cardDetails?.parallel}
                      </p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsSearchDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleApplySearch} disabled={isUpdating}>
                      {isUpdating ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        'Apply Search'
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Recent Sales */}
      <Card className="flex-1 shadow-sm flex flex-col min-h-[300px] overflow-hidden">
        <CardHeader className="pb-3 border-b flex flex-row items-center justify-between bg-muted/40">
          <CardTitle className="text-base">{t('recentSales')}</CardTitle>
          <Badge variant="secondary" className="text-xs font-normal text-muted-foreground">
            {activeData.recentSales.length} items
          </Badge>
        </CardHeader>
        <ScrollArea className="flex-1 h-[300px]">
          <div className="p-0">
            {activeData.recentSales.length === 0 ? (
              <div className="p-8 flex flex-col items-center justify-center text-muted-foreground text-sm gap-2">
                <Filter className="w-8 h-8 opacity-20" aria-hidden="true" />
                <p>{t('noSalesFound')}</p>
                {hasActiveFilters && (
                  <Button variant="link" onClick={handleClearFilters} className="text-xs">
                    Reset filters to see more results
                  </Button>
                )}
              </div>
            ) : (
              <div className="divide-y">
                {activeData.recentSales.map(sale => (
                  <div
                    key={sale.url}
                    className={`p-3 hover:bg-muted/50 transition-colors flex gap-3 group relative ${isUpdating ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    {/* Image */}
                    <div className="h-12 w-12 relative flex-shrink-0 bg-muted rounded overflow-hidden border">
                      {sale.image ? (
                        <Image
                          src={sale.image}
                          alt={sale.title}
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                          N/A
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-8">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm">${sale.price}</span>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(sale.date).toLocaleDateString()}
                        </span>
                      </div>
                      <a
                        href={sale.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-foreground/85 line-clamp-2 hover:text-primary hover:underline mt-0.5"
                      >
                        {sale.title}
                        <ExternalLink
                          className="inline-block ml-1 h-3 w-3 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
                          aria-hidden="true"
                        />
                      </a>
                    </div>

                    {/* Actions (Hover / Focus) */}
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 transition-opacity bg-card/90 p-1 rounded-md shadow-sm border border-border">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Exclude this item (Outlier)"
                        className="h-6 w-6 text-muted-foreground hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                        title="Exclude this item (Outlier)"
                        onClick={() => handleExcludeItem(sale.url)}
                      >
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* 3. AI Summary */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3 pt-4">
          <div className="flex justify-between items-center">
            <CardTitle className="text-sm flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
              <Sparkles className="w-4 h-4" aria-hidden="true" /> {t('aiInsights')}
            </CardTitle>
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="AI Interaction Debug"
                  className="h-6 w-6 text-indigo-500 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-200"
                >
                  <Code className="w-4 h-4" aria-hidden="true" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>AI Interaction Debug</DialogTitle>
                  <DialogDescription>
                    Raw data sent to and received from the AI model.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold mb-2">Input Context (What AI Sees)</h4>
                    <div className="bg-slate-950 text-slate-50 p-4 rounded-md text-xs font-mono overflow-auto max-h-60">
                      <pre>
                        {JSON.stringify(
                          {
                            card: cardDetails,
                            salesContext: activeData.recentSales.slice(0, 10).map(s => ({
                              date: s.date,
                              price: s.price,
                              title: s.title,
                            })),
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-2">AI Output Result</h4>
                    <div className="bg-slate-950 text-slate-50 p-4 rounded-md text-xs font-mono overflow-auto max-h-60">
                      <pre>
                        {JSON.stringify(
                          {
                            valuation: activeData.valuation,
                            summary: activeData.aiSummary,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="text-sm text-foreground/90 leading-relaxed">
            {activeData.aiSummary || t('noSummary')}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
