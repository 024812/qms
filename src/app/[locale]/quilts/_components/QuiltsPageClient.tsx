'use client';

import { useMemo, useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { PackageOpen, SearchX } from 'lucide-react';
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
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { QuiltDialog } from '@/components/quilts/QuiltDialog';
import { StatusChangeDialog } from '@/components/quilts/StatusChangeDialog';
import { QuiltImageDialog } from '@/components/quilts/QuiltImageDialog';
import { changeQuiltStatusAction, deleteQuiltAction, saveQuiltAction } from '@/app/actions/quilts';
import { QuiltToolbar } from '../components/QuiltToolbar';
import { QuiltListView } from '../components/QuiltListView';
import { QuiltGridView } from '../components/QuiltGridView';
import { toast } from '@/lib/toast';
import { useDebounce } from '@/hooks/useDebounce';
import { useQuilts, type QuiltsResponse } from '@/hooks/useQuilts';
import { useAppSettings } from '@/hooks/useSettings';
import { useQueryClient } from '@tanstack/react-query';
import { quiltsQueryKeys } from '@/modules/quilts/blueprint';
import type { QuiltSortField } from '@/lib/data/quilts';
import type {
  Quilt,
  QuiltStatus,
  Season,
  SortField,
  SortDirection,
  ViewMode,
  QuiltFormData,
  QuiltSearchInput,
} from '@/types/quilt';
import type { FilterCriteria } from '@/components/quilts/AdvancedFilters';
import type { AppSettings } from '@/lib/types/settings';

interface QuiltsPageClientProps {
  initialData: QuiltsResponse;
  initialAppSettings: AppSettings | null;
  initialSearchParams?: QuiltSearchInput;
  initialSearchTerm: string;
  initialFilters: FilterCriteria;
  initialIncludeLost?: boolean;
}

const DEFAULT_PAGE_SIZE = 20;

function toApiSortField(field: SortField | null): QuiltSortField | undefined {
  if (!field) return undefined;
  if (field === 'weight') return 'weightGrams';
  if (field === 'size') return 'lengthCm';
  return field;
}

function toUiSortField(field?: QuiltSortField): SortField | null {
  if (!field || field === 'createdAt' || field === 'updatedAt') return null;
  if (field === 'weightGrams') return 'weight';
  if (field === 'lengthCm') return 'size';
  return field;
}

function areArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => item === b[index]);
}

function areFiltersEqual(a: FilterCriteria, b: FilterCriteria): boolean {
  return (
    areArraysEqual(a.seasons, b.seasons) &&
    areArraysEqual(a.statuses, b.statuses) &&
    areArraysEqual(a.colors, b.colors) &&
    areArraysEqual(a.materials, b.materials) &&
    a.minWeight === b.minWeight &&
    a.maxWeight === b.maxWeight &&
    a.minLength === b.minLength &&
    a.maxLength === b.maxLength &&
    a.minWidth === b.minWidth &&
    a.maxWidth === b.maxWidth
  );
}

export function QuiltsPageClient({
  initialData,
  initialAppSettings,
  initialSearchParams,
  initialSearchTerm,
  initialFilters,
  initialIncludeLost = false,
}: QuiltsPageClientProps) {
  const router = useRouter();
  const t = useTranslations();

  const pageSize = initialSearchParams?.take ?? DEFAULT_PAGE_SIZE;
  const initialPage = Math.floor((initialSearchParams?.skip ?? 0) / pageSize) + 1;
  const initialLocation = initialSearchParams?.filters?.location;
  const initialBrand = initialSearchParams?.filters?.brand;

  const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
  const [filters, setFilters] = useState<FilterCriteria>(initialFilters);
  const [includeLost, setIncludeLost] = useState(initialIncludeLost);
  const [urlLocation, setUrlLocation] = useState<string | undefined>(initialLocation);
  const [urlBrand, setUrlBrand] = useState<string | undefined>(initialBrand);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [quiltDialogOpen, setQuiltDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [selectedQuilt, setSelectedQuilt] = useState<Quilt | null>(null);
  const [quiltToDelete, setQuiltToDelete] = useState<Quilt | null>(null);
  const [batchDeleteDialogOpen, setBatchDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortField, setSortField] = useState<SortField | null>(() =>
    toUiSortField(initialSearchParams?.sortBy)
  );
  const [sortDirection, setSortDirection] = useState<SortDirection>(
    initialSearchParams?.sortOrder ?? 'asc'
  );

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const resolvedSortBy: QuiltSortField =
    toApiSortField(sortField) ?? initialSearchParams?.sortBy ?? 'itemNumber';
  const resolvedSortOrder: SortDirection = sortField
    ? sortDirection
    : (initialSearchParams?.sortOrder ?? 'asc');

  const queryInput = useMemo<QuiltSearchInput>(() => {
    const trimmedSearch = debouncedSearchTerm.trim();
    const queryFilters: NonNullable<QuiltSearchInput['filters']> = {};

    if (filters.seasons.length > 0) {
      queryFilters.seasons = filters.seasons as Season[];
    }
    if (filters.statuses.length > 0) {
      queryFilters.statuses = filters.statuses as QuiltStatus[];
    }
    if (includeLost) {
      queryFilters.includeLost = true;
    }
    if (urlLocation) {
      queryFilters.location = urlLocation;
    }
    if (urlBrand) {
      queryFilters.brand = urlBrand;
    }
    if (filters.minWeight !== undefined) {
      queryFilters.minWeight = filters.minWeight;
    }
    if (filters.maxWeight !== undefined) {
      queryFilters.maxWeight = filters.maxWeight;
    }
    if (filters.minLength !== undefined) {
      queryFilters.minLength = filters.minLength;
    }
    if (filters.maxLength !== undefined) {
      queryFilters.maxLength = filters.maxLength;
    }
    if (filters.minWidth !== undefined) {
      queryFilters.minWidth = filters.minWidth;
    }
    if (filters.maxWidth !== undefined) {
      queryFilters.maxWidth = filters.maxWidth;
    }
    if (filters.colors.length > 0) {
      queryFilters.colors = filters.colors;
    }
    if (filters.materials.length > 0) {
      queryFilters.materials = filters.materials;
    }
    if (trimmedSearch) {
      queryFilters.search = trimmedSearch;
    }

    return {
      filters: queryFilters,
      sortBy: resolvedSortBy,
      sortOrder: resolvedSortOrder,
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    };
  }, [
    currentPage,
    debouncedSearchTerm,
    filters,
    includeLost,
    pageSize,
    resolvedSortBy,
    resolvedSortOrder,
    urlBrand,
    urlLocation,
  ]);

  const isInitialQuery =
    debouncedSearchTerm.trim() === initialSearchTerm.trim() &&
    includeLost === initialIncludeLost &&
    urlLocation === initialLocation &&
    urlBrand === initialBrand &&
    currentPage === initialPage &&
    resolvedSortBy === (initialSearchParams?.sortBy ?? 'itemNumber') &&
    resolvedSortOrder === (initialSearchParams?.sortOrder ?? 'asc') &&
    areFiltersEqual(filters, initialFilters);

  const queryClient = useQueryClient();
  const {
    data: quiltsData,
    isLoading,
    isFetching,
  } = useQuilts(queryInput, isInitialQuery ? { initialData } : undefined);
  const { data: appSettings } = useAppSettings({
    initialData: initialAppSettings ?? undefined,
  });

  const quilts: Quilt[] = useMemo(
    () => quiltsData?.quilts ?? (isInitialQuery ? initialData.quilts : []),
    [initialData.quilts, isInitialQuery, quiltsData]
  );
  const totalQuilts = quiltsData?.total ?? (isInitialQuery ? initialData.total : 0);
  const hasMore = quiltsData?.hasMore ?? (isInitialQuery ? initialData.hasMore : false);
  const totalPages = Math.max(1, Math.ceil(totalQuilts / pageSize));

  const availableColors = useMemo(() => {
    const colors = new Set<string>(filters.colors);
    quilts.forEach(quilt => {
      if (quilt.color) colors.add(quilt.color);
    });
    return Array.from(colors).sort();
  }, [filters.colors, quilts]);

  const availableMaterials = useMemo(() => {
    const materials = new Set<string>(filters.materials);
    quilts.forEach(quilt => {
      if (quilt.fillMaterial) materials.add(quilt.fillMaterial);
    });
    return Array.from(materials).sort();
  }, [filters.materials, quilts]);

  const hasActiveFilters =
    Boolean(debouncedSearchTerm.trim()) ||
    Boolean(urlLocation) ||
    Boolean(urlBrand) ||
    filters.seasons.length > 0 ||
    filters.statuses.length > 0 ||
    filters.colors.length > 0 ||
    filters.materials.length > 0 ||
    filters.minWeight !== undefined ||
    filters.maxWeight !== undefined ||
    filters.minLength !== undefined ||
    filters.maxLength !== undefined ||
    filters.minWidth !== undefined ||
    filters.maxWidth !== undefined;

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleSearchClear = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  const handleFiltersChange = (nextFilters: FilterCriteria) => {
    setFilters(nextFilters);
    setCurrentPage(1);
  };

  const handleIncludeLostChange = (checked: boolean) => {
    setIncludeLost(checked);
    if (!checked && filters.statuses.includes('LOST')) {
      setFilters(prev => ({
        ...prev,
        statuses: prev.statuses.filter(status => status !== 'LOST'),
      }));
    }
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setFilters({ seasons: [], statuses: [], colors: [], materials: [] });
    setUrlLocation(undefined);
    setUrlBrand(undefined);
    setCurrentPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === quilts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(quilts.map(q => q.id)));
    }
  };

  const handleAddQuilt = () => {
    setSelectedQuilt(null);
    setQuiltDialogOpen(true);
  };

  const handleEditQuilt = (quilt: Quilt) => {
    setSelectedQuilt(quilt);
    setQuiltDialogOpen(true);
  };

  const handleDeleteQuilt = (quilt: Quilt) => {
    setQuiltToDelete(quilt);
  };

  const confirmDeleteQuilt = async () => {
    if (!quiltToDelete) return;
    setIsDeleting(true);
    try {
      const result = await deleteQuiltAction(quiltToDelete.id);
      if (!result.success) {
        throw new Error(result.error.message);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quiltsQueryKeys.root }),
        queryClient.invalidateQueries({ queryKey: ['usage'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['database-stats'] }),
      ]);
      router.refresh();
      toast.success(t('toasts.quiltDeleted'));
      setQuiltToDelete(null);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : t('quilts.dialogs.unknownError');
      toast.error(t('quilts.dialogs.deleteFailed'), errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) return;
    setBatchDeleteDialogOpen(true);
  };

  const confirmBatchDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsDeleting(true);
    try {
      const ids = Array.from(selectedIds);
      const settled = await Promise.all(
        ids.map(async id => ({ id, result: await deleteQuiltAction(id) }))
      );
      const deletedIds = settled.filter(entry => entry.result.success).map(entry => entry.id);
      const failedEntry = settled.find(entry => !entry.result.success);

      if (deletedIds.length > 0) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: quiltsQueryKeys.root }),
          queryClient.invalidateQueries({ queryKey: ['usage'] }),
          queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
          queryClient.invalidateQueries({ queryKey: ['database-stats'] }),
        ]);
        router.refresh();
      }

      if (failedEntry && !failedEntry.result.success) {
        if (deletedIds.length > 0) {
          setSelectedIds(new Set(ids.filter(id => !deletedIds.includes(id))));
        }
        throw new Error(failedEntry.result.error.message);
      }

      setSelectedIds(new Set());
      setIsSelectMode(false);
      setBatchDeleteDialogOpen(false);
      toast.success(t('toasts.quiltDeleted'));
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : t('quilts.dialogs.unknownError');
      toast.error(t('quilts.dialogs.deleteFailed'), errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusChange = (quilt: Quilt) => {
    setSelectedQuilt(quilt);
    setStatusDialogOpen(true);
  };

  const handleViewHistory = (quilt: Quilt) => {
    router.push(`/usage/${quilt.id}?from=quilts`);
  };

  const handleViewImages = (quilt: Quilt) => {
    setSelectedQuilt(quilt);
    setImageDialogOpen(true);
  };

  const handleQuiltDoubleClick = (quilt: Quilt) => {
    const doubleClickAction = appSettings?.doubleClickAction || 'status';

    switch (doubleClickAction) {
      case 'status':
        handleStatusChange(quilt);
        break;
      case 'edit':
        handleEditQuilt(quilt);
        break;
      case 'view':
        handleViewHistory(quilt);
        break;
      case 'none':
      default:
        break;
    }
  };

  const handleSaveQuilt = async (data: QuiltFormData) => {
    const processedData = {
      ...data,
      purchaseDate: data.purchaseDate
        ? typeof data.purchaseDate === 'string'
          ? new Date(data.purchaseDate)
          : data.purchaseDate
        : undefined,
    };

    const result = selectedQuilt
      ? await saveQuiltAction({ id: selectedQuilt.id, ...processedData })
      : await saveQuiltAction(processedData);

    if (!result.success) {
      const firstFieldError = result.error.fieldErrors
        ? Object.values(result.error.fieldErrors).find(messages => messages?.length)?.[0]
        : undefined;

      throw new Error(firstFieldError || result.error.message);
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: quiltsQueryKeys.root }),
      queryClient.invalidateQueries({ queryKey: ['usage'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['database-stats'] }),
    ]);
    router.refresh();

    toast.success(selectedQuilt ? t('toasts.quiltUpdated') : t('toasts.quiltAdded'));
    setQuiltDialogOpen(false);
  };

  const handleStatusChangeConfirm = async (
    quiltId: string,
    newStatus: string,
    options?: { startDate?: string; endDate?: string; notes?: string }
  ) => {
    if (!selectedQuilt) return;

    try {
      const result = await changeQuiltStatusAction({
        quiltId,
        status: newStatus as QuiltStatus,
        usageType: 'REGULAR',
        notes: options?.notes,
        ...(options?.startDate ? { startDate: options.startDate } : {}),
        ...(options?.endDate ? { endDate: options.endDate } : {}),
      });

      if (!result.success) {
        throw new Error(result.error.message);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: quiltsQueryKeys.root }),
        queryClient.invalidateQueries({ queryKey: ['usage'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['database-stats'] }),
      ]);
      router.refresh();

      toast.success(t('toasts.statusUpdated'));
      setStatusDialogOpen(false);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : t('quilts.dialogs.unknownError');
      toast.error(t('quilts.dialogs.statusUpdateFailed'), errorMessage);
    }
  };

  return (
    <div className="space-y-6">
      <QuiltToolbar
        searchTerm={searchTerm}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        isSelectMode={isSelectMode}
        onSelectModeToggle={() => setIsSelectMode(!isSelectMode)}
        selectedCount={selectedIds.size}
        onBatchDelete={handleBatchDelete}
        onAddQuilt={handleAddQuilt}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        includeLost={includeLost}
        onIncludeLostChange={handleIncludeLostChange}
        availableColors={availableColors}
        availableMaterials={availableMaterials}
      />

      {isLoading && quilts.length === 0 ? (
        <div className="space-y-4">
          <Skeleton className="h-96 w-full" />
        </div>
      ) : quilts.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={SearchX}
            title={t('pages.noResults')}
            description={t('pages.noResultsDescription')}
            action={{
              label: t('common.clearFilters'),
              onClick: handleClearFilters,
            }}
          />
        ) : (
          <EmptyState
            icon={PackageOpen}
            title={t('pages.noQuilts')}
            description={t('pages.noQuiltsDescription')}
            action={{
              label: t('quilts.actions.add'),
              onClick: handleAddQuilt,
            }}
          />
        )
      ) : (
        <div className={isFetching ? 'opacity-70 transition-opacity' : undefined}>
          {viewMode === 'list' ? (
            <QuiltListView
              quilts={quilts}
              searchTerm={searchTerm}
              isSelectMode={isSelectMode}
              selectedIds={selectedIds}
              onSelectToggle={handleSelectToggle}
              onSelectAll={handleSelectAll}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSort}
              onEdit={handleEditQuilt}
              onDelete={handleDeleteQuilt}
              onStatusChange={handleStatusChange}
              onViewHistory={handleViewHistory}
              onViewImages={handleViewImages}
              onDoubleClick={handleQuiltDoubleClick}
            />
          ) : (
            <QuiltGridView
              quilts={quilts}
              searchTerm={searchTerm}
              isSelectMode={isSelectMode}
              selectedIds={selectedIds}
              onSelectToggle={handleSelectToggle}
              onEdit={handleEditQuilt}
              onDelete={handleDeleteQuilt}
              onStatusChange={handleStatusChange}
              onViewImages={handleViewImages}
              onDoubleClick={handleQuiltDoubleClick}
            />
          )}

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                disabled={currentPage <= 1 || isFetching}
              >
                {t('common.pagination.prev')}
              </Button>
              <span className="text-sm tabular-nums text-muted-foreground">
                {t('common.pagination.pageInfo', { page: currentPage, totalPages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                disabled={(!hasMore && currentPage >= totalPages) || isFetching}
              >
                {t('common.pagination.next')}
              </Button>
            </div>
          )}
        </div>
      )}

      <QuiltDialog
        open={quiltDialogOpen}
        onOpenChange={setQuiltDialogOpen}
        quilt={selectedQuilt}
        onSave={handleSaveQuilt}
      />

      <StatusChangeDialog
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        quilt={selectedQuilt}
        onStatusChange={handleStatusChangeConfirm}
      />

      <QuiltImageDialog
        open={imageDialogOpen}
        onOpenChange={setImageDialogOpen}
        quilt={selectedQuilt}
      />

      <AlertDialog
        open={Boolean(quiltToDelete)}
        onOpenChange={open => {
          if (!open && !isDeleting) setQuiltToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('actions.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>{t('quilts.confirmDelete')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteQuilt} disabled={isDeleting}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={batchDeleteDialogOpen}
        onOpenChange={open => {
          if (!open && !isDeleting) setBatchDeleteDialogOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('actions.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('quilts.dialogs.confirmBatchDelete', { count: selectedIds.size })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBatchDelete} disabled={isDeleting}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
