'use client';

import { useEffect, useId, useState, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ModuleItemDialog } from '@/modules/core/ui/ModuleItemDialog';
import { antiqueModule } from '@/modules/antiques/config';
import { createAntiqueAction } from '@/app/actions/antiques';
import {
  ANTIQUE_CATEGORIES,
  ANTIQUE_STATUSES,
  type AntiqueItem,
  type CreateAntiqueInput,
} from '@/modules/antiques/schema';
import { AntiqueCard } from '@/modules/antiques/ui/AntiqueCard';
import { useLocalizedFields } from '@/hooks/useLocalizedFields';

interface AntiquesPageClientProps {
  initialAntiques: AntiqueItem[];
  initialTotal: number;
  initialPage: number;
  initialPageSize: number;
  initialSearch?: string;
  initialCategory?: string;
  initialStatus?: string;
  initialIncludeSold?: boolean;
}

export function AntiquesPageClient({
  initialAntiques,
  initialTotal,
  initialPage,
  initialPageSize,
  initialSearch,
  initialCategory,
  initialStatus,
  initialIncludeSold = false,
}: AntiquesPageClientProps) {
  const t = useTranslations('antiques');
  const tc = useTranslations('common');
  const ta = useTranslations('actions');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const showSoldSwitchId = useId();

  const formFields = useLocalizedFields('antiques', antiqueModule.formFields);

  const [search, setSearch] = useState(initialSearch || '');
  const category = initialCategory || '';
  const status = initialStatus || '';
  const includeSold = Boolean(initialIncludeSold);

  useEffect(() => {
    setSearch(initialSearch || '');
  }, [initialSearch]);

  const totalPages = Math.ceil(initialTotal / initialPageSize);

  const updateUrl = (params: Record<string, string | undefined>) => {
    const newParams = new URLSearchParams(searchParams.toString());

    Object.entries(params).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, value);
      } else {
        newParams.delete(key);
      }
    });

    const queryString = newParams.toString();
    startTransition(() => {
      router.push(queryString ? `${pathname}?${queryString}` : pathname);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ search: search || undefined, page: '1' });
  };

  const handleCategoryChange = (value: string) => {
    updateUrl({ category: value || undefined, page: '1' });
  };

  const handleStatusChange = (value: string) => {
    updateUrl({ status: value || undefined, page: '1' });
  };

  const handleIncludeSoldChange = (checked: boolean) => {
    updateUrl({
      includeSold: checked ? 'true' : undefined,
      status: undefined,
      page: '1',
    });
  };

  const handlePageChange = (page: number) => {
    updateUrl({ page: page.toString() });
  };

  const handleCreate = async (values: Record<string, unknown>) => {
    const result = await createAntiqueAction(values as CreateAntiqueInput);
    if (!result.success) {
      return { success: false, error: result.error };
    }
    router.refresh();
    return { success: true };
  };

  return (
    <div className="container mx-auto space-y-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('title')}</h1>
          <p className="text-muted-foreground">{t('count', { count: initialTotal })}</p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          {t('actions.add')}
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-4 rounded-lg border bg-card p-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <input
            type="text"
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 rounded-md border bg-background px-3 py-2"
          />
          <Button type="submit" disabled={isPending}>
            {tc('search')}
          </Button>
        </form>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium">{t('fields.category.label')}</label>
            <select
              value={category}
              onChange={e => handleCategoryChange(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2"
              disabled={isPending}
            >
              <option value="">{tc('all')}</option>
              {ANTIQUE_CATEGORIES.map(value => (
                <option key={value} value={value}>
                  {t(`enums.category.${value}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium">{t('fields.status.label')}</label>
            <select
              value={status}
              onChange={e => handleStatusChange(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2"
              disabled={isPending}
            >
              <option value="">{includeSold ? tc('all') : t('filters.inStock')}</option>
              {ANTIQUE_STATUSES.map(value => (
                <option key={value} value={value}>
                  {t(`enums.status.${value}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pb-2">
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
        </div>
      </div>

      {/* Loading Indicator */}
      {isPending && (
        <div className="rounded-lg border bg-muted p-4 text-center text-muted-foreground">
          {tc('loading')}
        </div>
      )}

      {/* Antiques Grid */}
      {initialAntiques.length === 0 ? (
        <div className="rounded-lg border bg-card p-8 text-center text-muted-foreground">
          {t('empty.title')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {initialAntiques.map(antique => (
            <AntiqueCard
              key={antique.id}
              item={antique}
              onClick={() => router.push(`${pathname}/${antique.id}`)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => handlePageChange(initialPage - 1)}
            disabled={initialPage <= 1 || isPending}
            className="rounded-md border bg-card px-3 py-1 disabled:opacity-50"
          >
            {tc('pagination.prev')}
          </button>

          <span className="text-sm text-muted-foreground">
            {tc('pagination.pageInfo', { page: initialPage, totalPages })}
          </span>

          <button
            onClick={() => handlePageChange(initialPage + 1)}
            disabled={initialPage >= totalPages || isPending}
            className="rounded-md border bg-card px-3 py-1 disabled:opacity-50"
          >
            {tc('pagination.next')}
          </button>
        </div>
      )}

      {/* Create Dialog */}
      <ModuleItemDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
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
