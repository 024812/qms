'use client';

import { useState } from 'react';
import { Link, useRouter } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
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
import { deleteCardAction } from '@/app/actions/cards';
import { toast } from '@/lib/toast';
import { useTranslations } from 'next-intl';
import type { CardItem } from '@/modules/cards/schema';

interface CardDetailActionsProps {
  card: CardItem;
}

export function CardDetailActions({ card }: CardDetailActionsProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const router = useRouter();
  const t = useTranslations();

  const handleDelete = async () => {
    try {
      const result = await deleteCardAction(card.id);

      if (!result.success) {
        throw new Error(result.error.message);
      }

      toast.success(t('common.success'), t('actions.deletedSuccessfully'));
      router.push('/cards');
    } catch (err) {
      console.error(err);
      toast.error(
        t('common.error'),
        err instanceof Error ? err.message : t('actions.failedToDelete')
      );
    }
  };

  return (
    <div className="flex gap-2">
      {/* Edit - Navigate to dedicated edit page */}
      <Button variant="outline" size="sm" asChild>
        <Link href={`/cards/${card.id}/edit`}>
          <Pencil className="w-4 h-4 mr-2" aria-hidden="true" />
          {t('common.edit')}
        </Link>
      </Button>

      {/* Delete - Keep as AlertDialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" size="sm">
            <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
            {t('common.delete')}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('actions.confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>
              {`${card.year} ${card.brand} ${card.playerName}`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
