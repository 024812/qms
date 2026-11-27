'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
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
import { ModuleItemDialog } from '@/modules/core/ui/ModuleItemDialog';
import { spiritModule } from '@/modules/spirits/config';
import { deleteSpiritAction, updateSpiritAction } from '@/app/actions/spirits';
import type { Spirit, UpdateSpiritInput } from '@/modules/spirits/schema';
import { useLocalizedFields } from '@/hooks/useLocalizedFields';
import { toast } from '@/lib/toast';

interface SpiritDetailActionsProps {
  item: Spirit;
}

export function SpiritDetailActions({ item }: SpiritDetailActionsProps) {
  const t = useTranslations('spirits');
  const tc = useTranslations('common');
  const ta = useTranslations('actions');
  const router = useRouter();
  const formFields = useLocalizedFields('spirits', spiritModule.formFields);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleUpdate = async (values: Record<string, unknown>) => {
    const result = await updateSpiritAction(item.id, values as UpdateSpiritInput);
    if (!result.success) {
      return { success: false, error: result.error };
    }
    router.refresh();
    return { success: true };
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const result = await deleteSpiritAction(item.id);
      if (!result.success) {
        throw new Error(result.error.message);
      }
      toast.success(ta('deletedSuccessfully'));
      router.push('/spirits');
    } catch (error) {
      toast.error(ta('failedToDelete'), error instanceof Error ? error.message : undefined);
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  return (
    <div className="flex gap-3">
      <Button onClick={() => setEditOpen(true)} disabled={deleting}>
        <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
        {tc('edit')}
      </Button>
      <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)} disabled={deleting}>
        {deleting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
        )}
        {tc('delete')}
      </Button>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{ta('confirmDelete')}</AlertDialogTitle>
            <AlertDialogDescription>{t('dialogs.deleteConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{tc('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {tc('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ModuleItemDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={t('dialogs.editTitle')}
        description={t('dialogs.editDesc')}
        fields={formFields}
        item={item}
        onSubmit={handleUpdate}
        successMessage={ta('updatedSuccessfully')}
        errorMessage={ta('failedToUpdate')}
        submitLabel={tc('save')}
      />
    </div>
  );
}
