import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, History, Eye, Image as ImageIcon } from 'lucide-react';
import { HighlightText } from '@/components/ui/highlight-text';
import type { Quilt } from '@/types/quilt';
import { useTranslations } from 'next-intl';
import { TableRow, TableCell } from '@/components/ui/table';

interface QuiltTableRowProps {
  quilt: Quilt;
  searchTerm: string;
  isSelectMode: boolean;
  isSelected: boolean;
  onSelectToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: () => void;
  onViewHistory: () => void;
  onViewImages?: () => void;
  onDoubleClick?: () => void;
}

export function QuiltTableRow({
  quilt,
  searchTerm,
  isSelectMode,
  isSelected,
  onSelectToggle,
  onEdit,
  onDelete,
  onStatusChange,
  onViewHistory,
  onViewImages,
  onDoubleClick,
}: QuiltTableRowProps) {
  const t = useTranslations();

  const getSeasonVariant = (
    season: string
  ):
    | 'default'
    | 'secondary'
    | 'destructive'
    | 'outline'
    | 'success'
    | 'warning'
    | 'info'
    | 'neutral' => {
    switch (season) {
      case 'WINTER':
        return 'info';
      case 'SUMMER':
        return 'warning';
      case 'SPRING_AUTUMN':
        return 'success';
      default:
        return 'neutral';
    }
  };

  const getStatusVariant = (
    status: string
  ):
    | 'default'
    | 'secondary'
    | 'destructive'
    | 'outline'
    | 'success'
    | 'warning'
    | 'info'
    | 'neutral' => {
    switch (status) {
      case 'IN_USE':
        return 'success';
      case 'STORAGE':
        return 'neutral';
      case 'MAINTENANCE':
        return 'warning';
      case 'LOST':
        return 'destructive';
      default:
        return 'neutral';
    }
  };

  return (
    <TableRow
      className="cursor-pointer"
      onDoubleClick={onDoubleClick}
      title={onDoubleClick ? t('quilts.card.actions.doubleClick') : undefined}
    >
      {isSelectMode && (
        <TableCell className="w-12 text-center">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onSelectToggle}
            className="w-4 h-4 rounded border-gray-300 accent-primary"
          />
        </TableCell>
      )}
      <TableCell className="text-center font-medium">
        <span className="font-mono text-xs text-muted-foreground">#</span>
        {quilt.itemNumber}
      </TableCell>
      <TableCell className="text-center">
        <HighlightText text={quilt.name} searchTerm={searchTerm} />
      </TableCell>
      <TableCell className="text-center">
        <Badge variant={getSeasonVariant(quilt.season)}>{t(`season.${quilt.season}`)}</Badge>
      </TableCell>
      <TableCell className="text-center text-sm text-muted-foreground">
        {quilt.lengthCm && quilt.widthCm ? (
          <span className="font-mono text-xs">
            {quilt.lengthCm}×{quilt.widthCm}
            <span className="text-muted-foreground/60">cm</span>
          </span>
        ) : (
          '-'
        )}
      </TableCell>
      <TableCell className="text-center text-sm text-muted-foreground">
        {quilt.weightGrams ? (
          <span className="font-mono text-xs">
            {quilt.weightGrams}
            <span className="text-muted-foreground/60">g</span>
          </span>
        ) : (
          '-'
        )}
      </TableCell>
      <TableCell className="text-center text-sm text-muted-foreground">
        {quilt.fillMaterial}
      </TableCell>
      <TableCell className="text-center text-sm text-muted-foreground">{quilt.color}</TableCell>
      <TableCell className="text-center text-sm text-muted-foreground">{quilt.location}</TableCell>
      <TableCell className="text-center">
        <Badge variant={getStatusVariant(quilt.currentStatus)}>
          {t(`status.${quilt.currentStatus}`)}
        </Badge>
      </TableCell>
      <TableCell className="text-center">
        <div className="flex items-center justify-center gap-1">
          {onViewImages && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={e => {
                e.stopPropagation();
                onViewImages();
              }}
              title={t('quilts.card.viewImages')}
              aria-label={t('quilts.card.viewImages')}
            >
              <ImageIcon className="w-4 h-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={e => {
              e.stopPropagation();
              onEdit();
            }}
            title={t('common.edit')}
            aria-label={t('common.edit')}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={e => {
              e.stopPropagation();
              onStatusChange();
            }}
            title={t('quilts.dialogs.changeStatus')}
            aria-label={t('quilts.dialogs.changeStatus')}
          >
            <History className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={e => {
              e.stopPropagation();
              onViewHistory();
            }}
            title={t('quilts.card.viewHistory')}
            aria-label={t('quilts.card.viewHistory')}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={e => {
              e.stopPropagation();
              onDelete();
            }}
            title={t('common.delete')}
            aria-label={t('common.delete')}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
