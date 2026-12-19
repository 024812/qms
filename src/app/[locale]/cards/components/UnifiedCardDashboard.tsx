'use client';

/**
 * Unified Card Dashboard
 *
 * Replaces separate View/Edit pages.
 * Provides a consolidated view for managing a card:
 * - Left: Images & AI Action Buttons (3 cols)
 * - Center: Editable Data Fields (4 cols)
 * - Right: AI Results Display (3 cols)
 */

import { useState, useCallback } from 'react';
import { Link, useRouter } from '@/i18n/routing';
import { useQueryClient } from '@tanstack/react-query';
import { FormProvider } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  Loader2,
  Sparkles,
  ShieldCheck,
  BarChart3,
  Save,
  Trash2,
  ChevronLeft,
  AlertTriangle,
  Search,
  Gauge,
  Activity,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { motion, useReducedMotion } from 'framer-motion';

import { CardImageUpload } from '@/components/cards/CardImageUpload';
import { GlassPanel } from '@/components/ui/glass-panel';
import { calculateROI } from '@/modules/cards/utils';
import { SectionValueCost } from './form-parts/SectionValueCost';
import { SectionPlayerTeam } from './form-parts/SectionPlayerTeam';
import { SectionGradingCert } from './form-parts/SectionGradingCert';
import { SectionFeatures } from './form-parts/SectionFeatures';
import { SectionNotes } from './form-parts/SectionNotes';
import { MarketAnalysisTab, GradingAnalysisTab } from './analysis';

import { useCardForm } from './hooks/useCardForm';
import {
  analyzeCardQuickAction,
  analyzeCardGradingAction,
  analyzePlayerStatsAction,
} from '@/app/actions/ai-card-actions';
import { deleteCardAction } from '@/app/actions/cards';
import { cardsQueryKeys } from '@/modules/cards/blueprint';
import type { FormValues } from './form-schema';
import type {
  QuickAnalysisResult,
  GradingAnalysisResult,
  PlayerStatsAnalysisResult,
} from '@/modules/cards/services/ai-card-service';
interface UnifiedCardDashboardProps {
  initialData: Partial<FormValues> & { id: string };
}

// Types for AI results displayed in the right panel
type ResultType = 'authenticity' | 'market' | 'grading' | 'player_stats' | 'empty';

interface AIResultDisplay {
  type: ResultType;
  title: string;
  loading: boolean;
  marketData?: QuickAnalysisResult | null;
  gradingData?: GradingAnalysisResult | null;
  playerStatsData?: PlayerStatsAnalysisResult | null;
  authResult?: 'SAFE' | 'WARNING' | null;
  riskWarning?: string;
  imageQualityFeedback?: string;
}

export function UnifiedCardDashboard({ initialData }: UnifiedCardDashboardProps) {
  const t = useTranslations('cards.form');
  const tCards = useTranslations('cards');
  const tCommon = useTranslations('common');
  const shouldReduceMotion = useReducedMotion();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Form Hook
  const {
    form,
    loading,
    aiScanning,
    riskWarning,
    imageQualityFeedback,
    handleSmartScan,
    handleEstimatePrice,
    estimating,
    handleSubmit,
    handleAuthenticityCheck,
    checkingAuthenticity,
    authCheckResult,
  } = useCardForm({
    initialData,
    autoSaveOnAISuccess: false,
    onSuccess: () => {
      // Success handled by useCardForm (toast + refresh)
    },
  });

  // Right Panel State - unified result display
  const [currentResult, setCurrentResult] = useState<AIResultDisplay>({
    type: 'empty',
    title: '',
    loading: false,
  });

  // Market Analysis State
  const [marketAnalyzing, setMarketAnalyzing] = useState(false);
  const [marketData, setMarketData] = useState<QuickAnalysisResult | null>(null);
  const [customQuery, setCustomQuery] = useState('');
  const [excludedIds, setExcludedIds] = useState<string[]>([]);

  // Grading Analysis State
  const [gradingAnalyzing, setGradingAnalyzing] = useState(false);
  const [gradingData, setGradingData] = useState<GradingAnalysisResult | null>(null);

  // Player Stats Analysis State
  const [playerStatsAnalyzing, setPlayerStatsAnalyzing] = useState(false);
  const [playerStatsData, setPlayerStatsData] = useState<PlayerStatsAnalysisResult | null>(null);

  // Delete dialog state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Get card details for analysis
  const getCardDetails = useCallback(
    () => ({
      playerName: form.watch('playerName'),
      year: form.watch('year'),
      brand: form.watch('brand'),
      cardNumber: form.watch('cardNumber') || undefined,
      series: form.watch('series') || undefined,
      parallel: form.watch('parallel') || undefined,
      gradingCompany: form.watch('gradingCompany') || undefined,
      grade: form.watch('grade') ? Number(form.watch('grade')) : undefined,
    }),
    [form]
  );

  // Market Analysis Handler (eBay Search)
  const handleMarketAnalysis = async (params?: {
    newQuery?: string;
    newExcludedIds?: string[];
    forceRefresh?: boolean;
  }) => {
    const values = form.getValues();
    if (!values.playerName || !values.year || !values.brand) {
      toast.error(t('errors.insufficientDataForEstimate'));
      return;
    }

    // Use provided params or fallback to current state
    const activeQuery = params?.newQuery !== undefined ? params.newQuery : customQuery;
    const activeExcluded =
      params?.newExcludedIds !== undefined ? params.newExcludedIds : excludedIds;
    const isForce = params?.forceRefresh || false;

    // Update state if params provided
    if (params?.newQuery !== undefined) setCustomQuery(params.newQuery);
    if (params?.newExcludedIds !== undefined) setExcludedIds(params.newExcludedIds);

    setMarketAnalyzing(true);
    // Only switch tab if not already there (optional, but good UX)
    if (currentResult.type !== 'market') {
      setCurrentResult({ type: 'market', title: tCards('analysis.tabs.market'), loading: true });
    }

    try {
      const result = await analyzeCardQuickAction(
        {
          playerName: values.playerName,
          year: values.year,
          brand: values.brand,
          series: values.series || undefined,
          cardNumber: values.cardNumber || undefined,
          parallel: values.parallel || undefined,
          isAutographed: values.isAutographed,
          gradingCompany: values.gradingCompany || undefined,
          grade: values.grade || null,
          customQuery: activeQuery,
          excludedListingIds: activeExcluded,
          forceRefresh: isForce,
        },
        locale
      );
      setMarketData(result);
      setCurrentResult({
        type: 'market',
        title: tCards('analysis.tabs.market'),
        loading: false,
        marketData: result,
      });
    } catch (error) {
      console.error(error);
      toast.error(tCards('errors.analysisFailed'));
      setCurrentResult(prev => ({ ...prev, loading: false }));
    } finally {
      setMarketAnalyzing(false);
    }
  };

  // Grading Analysis Handler
  const handleGradingAnalysis = async () => {
    const cardDetails = getCardDetails();
    if (!cardDetails.playerName || !cardDetails.year || !cardDetails.brand) {
      toast.error(t('errors.insufficientDataForEstimate'));
      return;
    }

    setGradingAnalyzing(true);
    setCurrentResult({ type: 'grading', title: tCards('analysis.tabs.grading'), loading: true });

    try {
      const result = await analyzeCardGradingAction({
        playerName: cardDetails.playerName,
        year: cardDetails.year,
        brand: cardDetails.brand,
        cardNumber: cardDetails.cardNumber,
      });
      setGradingData(result);
      setCurrentResult({
        type: 'grading',
        title: tCards('analysis.tabs.grading'),
        loading: false,
        gradingData: result,
      });
    } catch (error) {
      console.error(error);
      toast.error(tCards('errors.analysisFailed'));
      setCurrentResult({ type: 'empty', title: '', loading: false });
    } finally {
      setGradingAnalyzing(false);
    }
  };

  // Player Stats Analysis Handler
  const handlePlayerStatsAnalysis = async () => {
    const cardDetails = getCardDetails();
    if (!cardDetails.playerName) {
      toast.error(t('errors.insufficientDataForEstimate'));
      return;
    }

    setPlayerStatsAnalyzing(true);
    setCurrentResult({
      type: 'player_stats',
      title: tCards('analysis.tabs.playerStats'),
      loading: true,
    });

    try {
      const result = await analyzePlayerStatsAction(cardDetails.playerName);
      setPlayerStatsData(result);
      setCurrentResult({
        type: 'player_stats',
        title: tCards('analysis.tabs.playerStats'),
        loading: false,
        playerStatsData: result,
      });
    } catch (error) {
      console.error(error);
      toast.error(tCards('errors.analysisFailed'));
      setCurrentResult({ type: 'empty', title: '', loading: false });
    } finally {
      setPlayerStatsAnalyzing(false);
    }
  };

  // Wrap authenticity check to update right panel
  const handleAuthCheck = async () => {
    setCurrentResult({
      type: 'authenticity',
      title: tCards('actions.checkAuthenticity'),
      loading: true,
    });
    await handleAuthenticityCheck();
    // Clear loading state after check completes
    setCurrentResult(prev => ({ ...prev, loading: false }));
  };

  // Update right panel when auth check completes
  const showAuthResults = authCheckResult || riskWarning || imageQualityFeedback;

  // Delete Handler
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteCardAction(initialData.id);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      await queryClient.invalidateQueries({ queryKey: cardsQueryKeys.root });
      toast.success(tCards('success.deleted'));
      router.push('/cards');
    } catch (err) {
      console.error(err);
      toast.error(tCards('errors.deleteFailed'));
      setIsDeleting(false);
    }
  };

  // Computed Values for Header
  const purchasePrice = form.watch('purchasePrice');
  const maxPrice = form.watch('currentValue') || 0;
  const roi = calculateROI(purchasePrice || undefined, maxPrice || undefined);
  const isPositiveROI = roi.startsWith('+');

  const hasUnsavedChanges =
    form.formState.isDirty || Object.keys(form.formState.dirtyFields).length > 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  return (
    <div className="bg-background text-foreground font-sans">
      <div className="w-full space-y-6">
        {/* === HEADER === */}
        <header className="sticky top-16 z-30 rounded-lg border border-border bg-card/90 backdrop-blur-md px-5 py-3.5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="rounded-full text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <Link href="/cards" aria-label={tCommon('back')}>
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {form.watch('year') || 'Year'} {form.watch('brand') || 'Brand'}
              </h1>
              <p className="text-sm text-muted-foreground font-mono tracking-wide">
                {form.watch('playerName') || 'Player Name'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Quick Stats in Header */}
            <div className="hidden lg:flex items-center gap-6 px-6 border-l border-r border-border">
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  {t('currentValue')}
                </span>
                <span className="text-lg font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  ${maxPrice?.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                  ROI
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    'font-mono border-0 bg-muted',
                    isPositiveROI
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  {roi}
                </Badge>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={tCommon('delete')}
                    className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-full"
                  >
                    <Trash2 className="w-5 h-5" aria-hidden="true" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{tCards('actions.deleteTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {tCards('actions.deleteConfirm', {
                        card: `${initialData.year} ${initialData.brand} ${initialData.playerName}`,
                      })}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-rose-600 hover:bg-rose-700 text-white border-0 shadow-sm"
                    >
                      {isDeleting ? (
                        <Loader2 className="animate-spin w-4 h-4" aria-hidden="true" />
                      ) : (
                        t('delete')
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Button
                onClick={handleSubmit}
                disabled={loading || !hasUnsavedChanges}
                className={cn(
                  'px-5 font-medium transition-colors',
                  hasUnsavedChanges
                    ? 'bg-cta text-cta-foreground hover:bg-cta/90'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                )}
              >
                {loading ? (
                  <Loader2 className="animate-spin mr-2 h-4 w-4" aria-hidden="true" />
                ) : (
                  <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                {hasUnsavedChanges ? t('saveChanges') : t('saved')}
              </Button>
            </div>
          </div>
        </header>

        {/* === MAIN GRID: 3:4:3 ratio === */}
        <FormProvider {...form}>
          <motion.div
            variants={containerVariants}
            initial={shouldReduceMotion ? false : 'hidden'}
            animate="visible"
            className="grid grid-cols-1 lg:grid-cols-10 gap-6 pb-12 items-stretch"
          >
            {/* 1. IMAGE & BUTTONS PANEL (3 cols) */}
            <div className="lg:col-span-3 flex flex-col">
              <GlassPanel className="p-4 flex flex-col flex-1" variant="slab">
                {/* Grade Badge */}
                <div className="flex justify-end mb-2">
                  <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/50">
                    {form.watch('grade')
                      ? `${form.watch('gradingCompany')} ${form.watch('grade')}`
                      : 'RAW'}
                  </Badge>
                </div>

                {/* Image Area */}
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-muted">
                  <CardImageUpload
                    frontImage={form.watch('frontImage') || form.watch('mainImage') || ''}
                    backImage={form.watch('backImage') || ''}
                    onFrontImageChange={img =>
                      form.setValue('frontImage', img, { shouldDirty: true })
                    }
                    onBackImageChange={img =>
                      form.setValue('backImage', img, { shouldDirty: true })
                    }
                  />
                </div>

                {/* AI Action Buttons - flexible grid for 5+ buttons */}
                <div className="mt-6 grid grid-cols-3 gap-2">
                  <TooltipButton
                    onClick={handleSmartScan}
                    loading={aiScanning}
                    icon={<Sparkles className="w-4 h-4 text-cyan-500" aria-hidden="true" />}
                    label={tCards('actions.smartScan')}
                  />
                  <TooltipButton
                    onClick={handleAuthCheck}
                    loading={checkingAuthenticity}
                    icon={<ShieldCheck className="w-4 h-4 text-emerald-500" aria-hidden="true" />}
                    label={tCards('actions.checkAuthenticity')}
                  />
                  <TooltipButton
                    onClick={handleEstimatePrice}
                    loading={estimating}
                    icon={<BarChart3 className="w-4 h-4 text-violet-500" aria-hidden="true" />}
                    label={tCards('actions.estimatePrice')}
                  />
                  <TooltipButton
                    onClick={() => handleMarketAnalysis()}
                    loading={marketAnalyzing}
                    icon={<Search className="w-4 h-4 text-blue-500" aria-hidden="true" />}
                    label="eBay"
                  />
                  <TooltipButton
                    onClick={handleGradingAnalysis}
                    loading={gradingAnalyzing}
                    icon={<Gauge className="w-4 h-4 text-indigo-500" aria-hidden="true" />}
                    label={tCards('analysis.tabs.grading')}
                  />
                  <TooltipButton
                    onClick={handlePlayerStatsAnalysis}
                    loading={playerStatsAnalyzing}
                    icon={<Activity className="w-4 h-4 text-amber-500" aria-hidden="true" />}
                    label={tCards('analysis.tabs.playerStats')}
                  />
                </div>
              </GlassPanel>
            </div>

            {/* 2. FORM FIELDS PANEL (4 cols) */}
            <div className="lg:col-span-3 space-y-5 flex flex-col">
              {/* Value & Cost Section - Top Priority */}
              <GlassPanel className="p-5">
                <SectionValueCost />
              </GlassPanel>

              {/* Player & Team Section */}
              <GlassPanel className="p-5">
                <SectionPlayerTeam />
              </GlassPanel>

              {/* Features & Notes Section */}
              <GlassPanel className="p-5">
                <div className="space-y-6">
                  <SectionFeatures />
                  <div className="h-px bg-border" />
                  <SectionNotes />
                </div>
              </GlassPanel>

              {/* Grading & Certification Section */}
              <GlassPanel className="p-5">
                <SectionGradingCert />
              </GlassPanel>
            </div>

            {/* 3. AI RESULTS PANEL (4 cols) */}
            <div className="lg:col-span-4 flex flex-col">
              <GlassPanel className="flex-1 flex flex-col">
                <ScrollArea className="flex-1">
                  <div className="p-4">
                    {/* Loading State */}
                    {(currentResult.loading ||
                      marketAnalyzing ||
                      gradingAnalyzing ||
                      playerStatsAnalyzing ||
                      checkingAuthenticity) && (
                      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                        <Loader2
                          className="w-8 h-8 animate-spin mb-3 text-violet-500"
                          aria-hidden="true"
                        />
                        <p className="text-sm">{tCards('analysis.analyzing')}</p>
                      </div>
                    )}

                    {/* Auth Check Results - ONLY show if explicitly in authenticity tab */}
                    {!currentResult.loading &&
                      !checkingAuthenticity &&
                      currentResult.type === 'authenticity' &&
                      showAuthResults && (
                        <div className="space-y-3 mb-4">
                          {authCheckResult === 'SAFE' && (
                            <motion.div
                              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 p-3 rounded-lg flex items-start gap-2"
                            >
                              <ShieldCheck
                                className="w-4 h-4 mt-0.5 flex-shrink-0"
                                aria-hidden="true"
                              />
                              <span className="text-xs leading-relaxed">
                                {t('ai.noRisksDetected')}
                              </span>
                            </motion.div>
                          )}
                          {riskWarning && (
                            <motion.div
                              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-red-50 dark:bg-rose-950/60 text-red-700 dark:text-rose-300 border border-red-200 dark:border-rose-800/60 p-3 rounded-lg flex items-start gap-2"
                            >
                              <AlertTriangle
                                className="w-4 h-4 mt-0.5 flex-shrink-0"
                                aria-hidden="true"
                              />
                              <span className="text-xs leading-relaxed whitespace-pre-wrap">
                                {riskWarning}
                              </span>
                            </motion.div>
                          )}
                          {imageQualityFeedback && (
                            <motion.div
                              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 p-3 rounded-lg flex items-start gap-2"
                            >
                              <AlertTriangle
                                className="w-4 h-4 mt-0.5 flex-shrink-0"
                                aria-hidden="true"
                              />
                              <span className="text-xs leading-relaxed">
                                {imageQualityFeedback}
                              </span>
                            </motion.div>
                          )}
                        </div>
                      )}

                    {/* Market Analysis Results */}
                    {!marketAnalyzing && marketData && currentResult.type === 'market' && (
                      <MarketAnalysisTab
                        data={marketData}
                        loading={false}
                        cardDetails={getCardDetails()}
                        customQuery={customQuery}
                        excludedIds={excludedIds}
                        onUpdateAnalysis={handleMarketAnalysis}
                      />
                    )}

                    {/* Grading Analysis Results */}
                    {!gradingAnalyzing && gradingData && currentResult.type === 'grading' && (
                      <GradingAnalysisTab cardDetails={getCardDetails()} data={gradingData} />
                    )}

                    {/* Player Stats Results */}
                    {!playerStatsAnalyzing &&
                      playerStatsData &&
                      currentResult.type === 'player_stats' && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                          {/* AI Analysis Summary */}
                          <div className="bg-amber-50/50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-100 dark:border-amber-800/50">
                            <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-2 flex items-center gap-2">
                              <Sparkles className="w-4 h-4" aria-hidden="true" />{' '}
                              {tCards('analysis.playerStats.title')}
                            </h4>
                            <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                              {playerStatsData.aiAnalysis}
                            </p>
                          </div>

                          {/* Season Averages */}
                          {playerStatsData.stats && (
                            <div className="grid grid-cols-3 gap-2">
                              <div className="bg-card p-3 rounded-lg border border-border shadow-sm text-center">
                                <div className="text-xs text-muted-foreground uppercase tracking-wider">
                                  PTS
                                </div>
                                <div className="text-lg font-bold text-foreground">
                                  {playerStatsData.stats.ppg.toFixed(1)}
                                </div>
                              </div>
                              <div className="bg-card p-3 rounded-lg border border-border shadow-sm text-center">
                                <div className="text-xs text-muted-foreground uppercase tracking-wider">
                                  REB
                                </div>
                                <div className="text-lg font-bold text-foreground">
                                  {playerStatsData.stats.rpg.toFixed(1)}
                                </div>
                              </div>
                              <div className="bg-card p-3 rounded-lg border border-border shadow-sm text-center">
                                <div className="text-xs text-muted-foreground uppercase tracking-wider">
                                  AST
                                </div>
                                <div className="text-lg font-bold text-foreground">
                                  {playerStatsData.stats.apg.toFixed(1)}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Recent Games */}
                          {playerStatsData.game_log?.length ? (
                            <div className="bg-card rounded-lg border border-border overflow-hidden">
                              <div className="bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground border-b border-border">
                                {tCards('analysis.playerStats.last5Games')}
                              </div>
                              <div className="divide-y divide-border/60">
                                {playerStatsData.game_log.map(game => (
                                  <div
                                    key={`${game.date}-${game.opponent}`}
                                    className="flex items-center justify-between p-3 text-sm hover:bg-muted/50 transition-colors"
                                  >
                                    <div className="flex flex-col">
                                      <span className="font-medium text-foreground">
                                        {tCards('analysis.playerStats.vs')} {game.opponent}
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        {new Date(game.date).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <div className="flex gap-4 font-mono text-xs">
                                      <div className="flex flex-col items-center w-8">
                                        <span className="text-muted-foreground mb-0.5">PTS</span>
                                        <span
                                          className={cn(
                                            'font-bold',
                                            game.points >= 30
                                              ? 'text-emerald-600 dark:text-emerald-400'
                                              : 'text-foreground/90'
                                          )}
                                        >
                                          {game.points}
                                        </span>
                                      </div>
                                      <div className="flex flex-col items-center w-8">
                                        <span className="text-muted-foreground mb-0.5">REB</span>
                                        <span className="text-foreground/90 font-bold">
                                          {game.rebounds}
                                        </span>
                                      </div>
                                      <div className="flex flex-col items-center w-8">
                                        <span className="text-muted-foreground mb-0.5">AST</span>
                                        <span className="text-foreground/90 font-bold">
                                          {game.assists}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-4 text-muted-foreground text-sm">
                              {tCards('analysis.playerStats.noData')}
                            </div>
                          )}

                          <div className="text-xs text-right text-muted-foreground mt-2">
                            {tCards('analysis.playerStats.source', {
                              source: playerStatsData.meta.source,
                            })}
                          </div>
                        </div>
                      )}

                    {/* Empty State */}
                    {!currentResult.loading &&
                      !marketAnalyzing &&
                      !gradingAnalyzing &&
                      !playerStatsAnalyzing &&
                      !checkingAuthenticity &&
                      !showAuthResults &&
                      currentResult.type === 'empty' && (
                        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                          <Sparkles className="w-10 h-10 mb-3 opacity-30" aria-hidden="true" />
                          <p className="text-sm text-center">{tCards('analysis.noSummary')}</p>
                          <p className="text-xs text-center mt-2 text-muted-foreground">
                            {tCards('analysis.clickPrompt')}
                          </p>
                        </div>
                      )}
                  </div>
                </ScrollArea>
              </GlassPanel>
            </div>
          </motion.div>
        </FormProvider>
      </div>
    </div>
  );
}

function TooltipButton({
  onClick,
  loading,
  icon,
  label,
}: {
  onClick: () => void;
  loading: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      disabled={loading}
      className={cn(
        'h-16 flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card hover:bg-accent hover:border-primary/40 transition-all shadow-sm',
        loading && 'opacity-50 cursor-not-allowed'
      )}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" aria-hidden="true" />
      ) : (
        icon
      )}
      <span className="text-[10px] uppercase font-bold text-muted-foreground truncate max-w-full">
        {label}
      </span>
    </Button>
  );
}
