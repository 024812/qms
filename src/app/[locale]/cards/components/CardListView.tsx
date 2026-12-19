'use client';

/**
 * Card List View Component
 *
 * Displays cards in a table format with actions.
 * Uses AlertDialog for delete confirmation instead of native confirm().
 */

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
import { HighlightText } from '@/components/ui/highlight-text';
import type { CardItem } from '@/modules/cards/schema';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Edit, Trash, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import { deleteCardAction } from '@/app/actions/cards';
import { cardsQueryKeys } from '@/modules/cards/blueprint';
import { toast } from 'sonner';
import {
  getSportBadgeColor,
  getStatusBadgeColor,
  formatCurrency,
  formatDate,
} from '@/modules/cards/utils';

interface CardListViewProps {
  items: CardItem[];
  onCardsChange?: () => void;
  searchTerm?: string;
}

type SortKey = keyof CardItem;
type SortableValue = string | number | boolean | string[] | Date | null | undefined;

export function CardListView({ items, onCardsChange, searchTerm = '' }: CardListViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations('cards');

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [cardToDelete, setCardToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sorting state
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' } | null>(
    null
  );

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCardToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!cardToDelete) return;
    setIsDeleting(true);
    try {
      const result = await deleteCardAction(cardToDelete);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      await queryClient.invalidateQueries({ queryKey: cardsQueryKeys.root });
      toast.success(t('dialogs.deleteSuccess'));
      onCardsChange?.();
      router.refresh();
    } catch {
      toast.error(t('form.error'));
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
      setCardToDelete(null);
    }
  };

  const handleEdit = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/cards/${id}`);
  };

  const handleSort = (key: SortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortConfig?.key !== key) {
      return <ArrowUpDown className="ml-1 h-3 w-3 opacity-50" aria-hidden="true" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ChevronUp className="ml-1 h-4 w-4" aria-hidden="true" />
    ) : (
      <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
    );
  };

  const renderSortableHead = (key: SortKey, label: string, extraClassName?: string) => {
    const isSorted = sortConfig?.key === key;
    const ariaSort = isSorted
      ? sortConfig.direction === 'asc'
        ? 'ascending'
        : 'descending'
      : undefined;

    return (
      <TableHead
        scope="col"
        aria-sort={ariaSort}
        className={extraClassName ? `p-0 ${extraClassName}` : 'p-0'}
      >
        <button
          type="button"
          onClick={() => handleSort(key)}
          className="flex h-10 w-full items-center px-3 text-left font-medium hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset cursor-pointer"
        >
          <span>{label}</span>
          {renderSortIcon(key)}
        </button>
      </TableHead>
    );
  };

  const sortedItems = items.toSorted((a, b) => {
    if (!sortConfig) return 0;

    const { key, direction } = sortConfig;
    let aValue: SortableValue = a[key];
    let bValue: SortableValue = b[key];

    // Convert string representations to numbers for proper numeric sorting
    if (
      [
        'purchasePrice',
        'currentValue',
        'estimatedValue',
        'soldPrice',
        'itemNumber',
        'year',
        'grade',
      ].includes(key as string)
    ) {
      if (aValue !== null && aValue !== undefined) aValue = Number(aValue);
      if (bValue !== null && bValue !== undefined) bValue = Number(bValue);
    }

    if (aValue === null || aValue === undefined) return 1;
    if (bValue === null || bValue === undefined) return -1;

    if (aValue < bValue) {
      return direction === 'asc' ? -1 : 1;
    }
    if (aValue > bValue) {
      return direction === 'asc' ? 1 : -1;
    }
    return 0;
  });

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <caption className="sr-only">{t('title')}</caption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="w-[60px]">
                {t('list.image')}
              </TableHead>
              {renderSortableHead('itemNumber', t('list.itemNumber'), 'w-[80px]')}
              {renderSortableHead('playerName', t('list.player'))}
              {renderSortableHead('year', t('list.year'))}
              {renderSortableHead('brand', t('list.brand'))}
              {renderSortableHead('sport', t('list.sport'))}
              {renderSortableHead('grade', t('list.grade'))}
              {renderSortableHead('currentValue', t('list.currentValuation'))}
              {renderSortableHead('purchasePrice', t('list.purchasePrice'))}
              {renderSortableHead('purchaseDate', t('list.purchaseDate'))}
              {renderSortableHead('status', t('list.status'))}
              <TableHead scope="col" className="w-[50px]">
                {t('list.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={12} className="h-24 text-center">
                  {t('messages.noCardsFound')}
                </TableCell>
              </TableRow>
            ) : (
              sortedItems.map(card => (
                <TableRow
                  key={card.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => router.push(`/cards/${card.id}`)}
                >
                  {/* Image Thumbnail */}
                  <TableCell className="py-2">
                    <div className="relative w-10 h-14 bg-muted rounded overflow-hidden border">
                      {card.mainImage ? (
                        <Image
                          src={card.mainImage}
                          alt={card.playerName}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full text-xs text-muted-foreground">
                          N/A
                        </div>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="font-mono text-xs">#{card.itemNumber}</TableCell>
                  <TableCell className="font-medium">
                    <HighlightText text={card.playerName} searchTerm={searchTerm} />
                  </TableCell>
                  <TableCell>{card.year}</TableCell>
                  <TableCell className="text-muted-foreground">{card.brand}</TableCell>

                  <TableCell>
                    <Badge variant="outline" className={getSportBadgeColor(card.sport)}>
                      {t(`enums.sports.${card.sport}`) || card.sport}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    {card.gradingCompany !== 'UNGRADED' ? (
                      <Badge
                        variant="secondary"
                        className="bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60"
                      >
                        {card.gradingCompany} {card.grade}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">-</span>
                    )}
                  </TableCell>

                  <TableCell>{formatCurrency(card.currentValue)}</TableCell>
                  <TableCell>{formatCurrency(card.purchasePrice)}</TableCell>
                  <TableCell>{formatDate(card.purchaseDate)}</TableCell>

                  <TableCell>
                    <Badge className={getStatusBadgeColor(card.status)}>
                      {t(`enums.status.${card.status}`) || card.status}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        onClick={e => handleEdit(card.id, e)}
                        title={t('actions.edit')}
                        aria-label={t('actions.edit')}
                      >
                        <Edit className="w-4 h-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={e => handleDeleteClick(card.id, e)}
                        title={t('actions.delete')}
                        aria-label={t('actions.delete')}
                      >
                        <Trash className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('dialogs.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('dialogs.deleteDescription')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('dialogs.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('dialogs.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
