'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { Loader2, Plus, Search, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ModuleItemDialog } from '@/modules/core/ui/ModuleItemDialog';
import { mapsModule } from '@/modules/maps/config';
import { createMapAction, deleteMapAction } from '@/app/actions/maps';
import { MAP_STATUSES, MAP_TYPES, type CreateMapInput } from '@/modules/maps/schema';
import type { MapDTO } from '@/lib/data/maps';
import { useLocalizedFields } from '@/hooks/useLocalizedFields';
import { toast } from '@/lib/toast';

interface MapsPageClientProps {
  initialData: {
    maps: MapDTO[];
    total: number;
    hasMore: boolean;
  };
  initialSearchParams?: {
    filters?: {
      mapType?: string;
      status?: string;
      includeSold?: boolean;
      material?: string;
      region?: string;
      country?: string;
      search?: string;
    };
    sortBy?: string;
    sortOrder?: string;
    skip?: number;
    take?: number;
  };
  initialSearchTerm: string;
}

const DEFAULT_PAGE_SIZE = 20;

const MAP_STATUS_BADGE_CLASSES: Record<string, string> = {
  COLLECTION: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  FOR_SALE: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  SOLD: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  DISPLAY: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
  FRAMED: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
};

export function MapsPageClient({
  initialData,
  initialSearchParams,
  initialSearchTerm,
}: MapsPageClientProps) {
  const t = useTranslations('maps');
  const tc = useTranslations('common');
  const ta = useTranslations('actions');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [selectedMapIds, setSelectedMapIds] = useState<Set<string>>(new Set());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [batchDeleteDialogOpen, setBatchDeleteDialogOpen] = useState(false);
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);
  const showSoldSwitchId = useId();

  useEffect(() => {
    setSearchTerm(initialSearchTerm);
  }, [initialSearchTerm]);

  const formFields = useLocalizedFields('maps', mapsModule.formFields);

  const pageSize = Math.max(1, initialSearchParams?.take ?? DEFAULT_PAGE_SIZE);
  const includeSold = Boolean(initialSearchParams?.filters?.includeSold);
  const currentOffset = initialSearchParams?.skip ?? 0;
  const currentPage = Math.floor(currentOffset / pageSize) + 1;
  const totalPages = Math.max(1, Math.ceil(initialData.total / pageSize));

  const updateUrl = (params: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      search: searchTerm || undefined,
      mapType: initialSearchParams?.filters?.mapType,
      status: initialSearchParams?.filters?.status,
      includeSold: includeSold ? 'true' : undefined,
      material: initialSearchParams?.filters?.material,
      region: initialSearchParams?.filters?.region,
      country: initialSearchParams?.filters?.country,
      limit: pageSize !== DEFAULT_PAGE_SIZE ? String(pageSize) : undefined,
      sortBy: initialSearchParams?.sortBy,
      sortOrder: initialSearchParams?.sortOrder,
      ...params,
    };
    Object.entries(merged).forEach(([key, value]) => {
      if (value) search.set(key, value);
    });
    const queryString = search.toString();
    startTransition(() => {
      router.push(queryString ? `/maps?${queryString}` : '/maps');
    });
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    updateUrl({ offset: '0' });
  };

  const handleFilterChange = (key: string, value: string) => {
    updateUrl({ [key]: value || undefined, offset: '0' });
  };

  const handleIncludeSoldChange = (checked: boolean) => {
    updateUrl({
      includeSold: checked ? 'true' : undefined,
      status: undefined,
      offset: '0',
    });
  };

  const handlePageChange = (page: number) => {
    updateUrl({ offset: String((page - 1) * pageSize) });
  };

  const toggleMapSelection = (id: string) => {
    setSelectedMapIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedMapIds(new Set(initialData.maps.map(m => m.id)));
  };

  const clearSelection = () => {
    setSelectedMapIds(new Set());
  };

  const handleCreate = async (values: Record<string, unknown>) => {
    const result = await createMapAction(values as CreateMapInput);
    if (!result.success) {
      return { success: false, error: result.error };
    }
    router.refresh();
    return { success: true };
  };

  const handleBatchDelete = async () => {
    if (selectedMapIds.size === 0) return;

    setIsBatchDeleting(true);
    try {
      const ids = Array.from(selectedMapIds);
      const settled = await Promise.all(
        ids.map(async id => ({ id, result: await deleteMapAction(id) }))
      );
      const deletedIds = settled.filter(entry => entry.result.success).map(entry => entry.id);
      const failedEntry = settled.find(entry => !entry.result.success);

      if (deletedIds.length > 0) {
        router.refresh();
      }

      if (failedEntry && !failedEntry.result.success) {
        if (deletedIds.length > 0) {
          setSelectedMapIds(new Set(ids.filter(id => !deletedIds.includes(id))));
        }
        throw new Error(failedEntry.result.error.message);
      }

      toast.success(ta('deletedSuccessfully'));
      setSelectedMapIds(new Set());
      setBatchDeleteDialogOpen(false);
    } catch (error) {
      toast.error(ta('failedToDelete'), error instanceof Error ? error.message : undefined);
    } finally {
      setIsBatchDeleting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">
          {t('count', { count: initialData.total })}
          {selectedMapIds.size > 0 && ` • ${t('selectedInfo', { count: selectedMapIds.size })}`}
        </p>
      </div>

      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="min-w-[200px] flex-1">
          <div className="flex gap-2">
            <Input
              type="text"
              placeholder={t('searchPlaceholder')}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              disabled={isPending}
            />
            <Button type="submit" variant="secondary" disabled={isPending}>
              <Search className="mr-2 h-4 w-4" />
              {tc('search')}
            </Button>
          </div>
        </form>

        {/* Filters */}
        <select
          value={initialSearchParams?.filters?.mapType || ''}
          onChange={e => handleFilterChange('mapType', e.target.value)}
          disabled={isPending}
          className="rounded-md border border-input bg-background px-4 py-2 text-sm"
        >
          <option value="">{tc('all')}</option>
          {MAP_TYPES.map(value => (
            <option key={value} value={value}>
              {t(`enums.mapType.${value}`)}
            </option>
          ))}
        </select>

        <select
          value={initialSearchParams?.filters?.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
          disabled={isPending}
          className="rounded-md border border-input bg-background px-4 py-2 text-sm"
        >
          <option value="">{includeSold ? tc('all') : t('filters.inStock')}</option>
          {MAP_STATUSES.map(value => (
            <option key={value} value={value}>
              {t(`enums.status.${value}`)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <Switch
            id={showSoldSwitchId}
            checked={includeSold}
            onCheckedChange={handleIncludeSoldChange}
            disabled={isPending}
          />
          <Label
            htmlFor={showSoldSwitchId}
            className="cursor-pointer text-sm text-muted-foreground"
          >
            {t('filters.showSold')}
          </Label>
        </div>

        {/* Actions */}
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t('actions.add')}
        </Button>

        {selectedMapIds.size > 0 && (
          <>
            <Button variant="outline" onClick={clearSelection} disabled={isBatchDeleting}>
              {t('actions.clearSelection')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => setBatchDeleteDialogOpen(true)}
              disabled={isBatchDeleting}
            >
              {isBatchDeleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              {t('actions.batchDelete')}
            </Button>
          </>
        )}
      </div>

      {/* Loading State */}
      {isPending && (
        <div className="mb-4 rounded-lg bg-muted p-4 text-center text-muted-foreground">
          {tc('loading')}
        </div>
      )}

      {/* Map Grid */}
      {initialData.maps.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          <p className="mb-2 text-xl">{t('empty.title')}</p>
          <p className="text-sm">{t('empty.description')}</p>
        </div>
      ) : (
        <>
          {/* Selection Controls */}
          <div className="mb-4 flex gap-3">
            <button
              type="button"
              onClick={selectAll}
              className="text-sm text-primary hover:underline"
            >
              {t('actions.selectAll')}
            </button>
            {selectedMapIds.size > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                className="text-sm text-muted-foreground hover:text-foreground hover:underline"
              >
                {t('actions.clearSelection')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {initialData.maps.map(map => (
              <div
                key={map.id}
                className={`relative rounded-lg border bg-card transition-colors hover:border-foreground/25 ${
                  selectedMapIds.has(map.id) ? 'border-primary bg-primary/5' : 'border-border'
                }`}
              >
                <div className="absolute right-3 top-3 z-20">
                  <input
                    type="checkbox"
                    checked={selectedMapIds.has(map.id)}
                    onChange={() => toggleMapSelection(map.id)}
                    aria-label={map.name}
                    className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => router.push(`/maps/${map.id}`)}
                  className="block w-full p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                >
                  {/* Image */}
                  {map.mainImage && (
                    <div className="mb-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={map.mainImage}
                        alt={map.name}
                        loading="lazy"
                        className="h-48 w-full rounded object-cover"
                      />
                    </div>
                  )}

                  {/* Item Number */}
                  <div className="mb-1 text-xs font-mono tabular-nums text-muted-foreground">
                    #{map.itemNumber}
                  </div>

                  {/* Name */}
                  <h2 className="mb-2 line-clamp-2 text-base font-semibold text-foreground pr-6">
                    {map.name}
                  </h2>

                  {/* Type & Status Badges */}
                  <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
                    {map.mapType && (
                      <span className="rounded bg-primary/10 px-2 py-0.5 text-primary">
                        {t(`enums.mapType.${map.mapType}`)}
                      </span>
                    )}
                    {map.status && (
                      <span
                        className={`rounded px-2 py-0.5 ${
                          MAP_STATUS_BADGE_CLASSES[map.status] ??
                          'bg-secondary text-secondary-foreground'
                        }`}
                      >
                        {t(`enums.status.${map.status}`)}
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {map.region && (
                      <div>
                        {t('fields.region.label')}: {map.region}
                      </div>
                    )}
                    {map.publishedYear && (
                      <div className="tabular-nums">
                        {t('fields.publishedYear.label')}: {map.publishedYear}
                      </div>
                    )}
                    {map.publisher && (
                      <div className="line-clamp-1">
                        {t('fields.publisher.label')}: {map.publisher}
                      </div>
                    )}
                  </div>
                </button>

                {/* Location */}
                {map.location && (
                  <div className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">
                    {map.location}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1 || isPending}
              >
                {tc('pagination.prev')}
              </Button>
              <span className="text-sm text-muted-foreground">
                {tc('pagination.pageInfo', { page: currentPage, totalPages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={!initialData.hasMore || isPending}
              >
                {tc('pagination.next')}
              </Button>
            </div>
          )}
        </>
      )}

      <AlertDialog
        open={batchDeleteDialogOpen}
        onOpenChange={open => {
          if (!open && !isBatchDeleting) setBatchDeleteDialogOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{ta('confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('dialogs.batchDeleteConfirm', { count: selectedMapIds.size })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBatchDeleting}>{tc('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchDelete} disabled={isBatchDeleting}>
              {isBatchDeleting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {tc('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Dialog */}
      <ModuleItemDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        title={t('dialogs.createTitle')}
        description={t('dialogs.createDesc')}
        fields={formFields}
        onSubmit={handleCreate}
        successMessage={ta('createdSuccessfully')}
        errorMessage={ta('failedToCreate')}
        submitLabel={tc('create')}
      />
    </div>
  );
}
