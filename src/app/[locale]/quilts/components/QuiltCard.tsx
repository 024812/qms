import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Package, Image as ImageIcon } from 'lucide-react';
import { HighlightText } from '@/components/ui/highlight-text';
import type { Quilt } from '@/types/quilt';
import { useTranslations } from 'next-intl';
import Image from 'next/image';

interface QuiltCardProps {
  quilt: Quilt;
  searchTerm: string;
  isSelectMode: boolean;
  isSelected: boolean;
  onSelectToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: () => void;
  onViewImages?: () => void;
  onDoubleClick?: () => void;
}

export function QuiltCard({
  quilt,
  searchTerm,
  isSelectMode,
  isSelected,
  onSelectToggle,
  onEdit,
  onDelete,
  onStatusChange,
  onViewImages,
  onDoubleClick,
}: QuiltCardProps) {
  const t = useTranslations();

  const getSeasonColor = (season: string) => {
    switch (season) {
      case 'WINTER':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60';
      case 'SUMMER':
        return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/60';
      case 'SPRING_AUTUMN':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'IN_USE':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
      case 'STORAGE':
        return 'bg-muted text-muted-foreground';
      case 'MAINTENANCE':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
      case 'LOST':
        return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Card
      className={`py-0 gap-0 hover:border-foreground/25 transition-colors cursor-pointer ${isSelected ? 'ring-2 ring-primary' : ''}`}
      onDoubleClick={onDoubleClick}
      title={onDoubleClick ? t('quilts.card.actions.doubleClick') : undefined}
    >
      <CardContent className="p-4">
        {isSelectMode && (
          <div className="mb-3">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onSelectToggle}
              aria-label={quilt.name}
              className="w-4 h-4 rounded border-border"
            />
          </div>
        )}

        {quilt.mainImage && (
          <div className="mb-3 relative h-40 bg-muted rounded-md overflow-hidden border border-border/60">
            <Image
              src={quilt.mainImage}
              alt={quilt.name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              loading="lazy"
            />
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <Package className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  #{quilt.itemNumber}
                </span>
              </div>
              <h3 className="font-semibold tracking-tight text-foreground truncate">
                <HighlightText text={quilt.name} searchTerm={searchTerm} />
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className={getSeasonColor(quilt.season)}>
              {t(`season.${quilt.season}`)}
            </Badge>
            <Badge className={getStatusColor(quilt.currentStatus)}>
              {t(`status.${quilt.currentStatus}`)}
            </Badge>
          </div>

          <div className="text-xs text-muted-foreground space-y-1 tabular-nums">
            <div>
              {quilt.lengthCm && quilt.widthCm ? `${quilt.lengthCm}×${quilt.widthCm}cm` : '-'}
            </div>
            <div>
              {quilt.weightGrams ?? '-'}g · {quilt.fillMaterial}
            </div>
            <div>
              {quilt.color} · {quilt.location}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" onClick={onEdit} className="flex-1 h-8 text-xs">
                <Edit className="w-3 h-3 mr-1" aria-hidden="true" />
                {t('common.edit')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onStatusChange}
                className="flex-1 h-8 text-xs"
              >
                {t('quilts.dialogs.changeStatus')}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={onDelete}
                aria-label={t('common.delete')}
                className="h-8 px-2.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </div>
            {onViewImages && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onViewImages}
                className="w-full h-8 text-xs"
              >
                <ImageIcon className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                {t('quilts.card.viewImages')}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
