/**
 * PaddleCard Component
 *
 * Display component for paddle items in list view
 */

import { useTranslations } from 'next-intl';
import { InteractiveCard } from '@/modules/core/ui';
import type { PaddleItem } from '../schema';

export interface PaddleCardProps {
  item: PaddleItem;
  onClick?: () => void;
}

export function PaddleCard({ item, onClick }: PaddleCardProps) {
  const t = useTranslations('paddles');

  return (
    <InteractiveCard
      onClick={onClick}
      className="border border-border bg-card text-card-foreground rounded-lg p-4 hover:shadow-md transition-shadow"
    >
      {item.mainImage && (
        <div className="mb-3 aspect-video overflow-hidden rounded-md bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.mainImage}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="flex justify-between items-start gap-2 mb-2">
        <h3 className="font-semibold text-lg">{item.name}</h3>
        <span className="text-sm text-muted-foreground shrink-0">#{item.itemNumber}</span>
      </div>

      {item.bladeBrand && (
        <div className="text-sm text-muted-foreground mb-1">
          {item.bladeBrand}
          {item.bladeModel && ` - ${item.bladeModel}`}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
        {item.bladeWeightG && (
          <div>
            <span className="text-muted-foreground">{t('fields.bladeWeightG.label')}:</span>{' '}
            {item.bladeWeightG}g
          </div>
        )}
        {item.handleType && (
          <div>
            <span className="text-muted-foreground">{t('fields.handleType.label')}:</span>{' '}
            {t(`enums.handleType.${item.handleType}`)}
          </div>
        )}
        {item.bladeSpeed && (
          <div>
            <span className="text-muted-foreground">{t('fields.bladeSpeed.label')}:</span>{' '}
            {item.bladeSpeed}/10
          </div>
        )}
        {item.bladeControl && (
          <div>
            <span className="text-muted-foreground">{t('fields.bladeControl.label')}:</span>{' '}
            {item.bladeControl}/10
          </div>
        )}
      </div>

      {(item.forehandRubber || item.backhandRubber) && (
        <div className="mt-3 text-sm">
          {item.forehandRubber && (
            <div>
              <span className="text-muted-foreground">{t('fields.forehandRubber.label')}:</span>{' '}
              {item.forehandRubber}
            </div>
          )}
          {item.backhandRubber && (
            <div>
              <span className="text-muted-foreground">{t('fields.backhandRubber.label')}:</span>{' '}
              {item.backhandRubber}
            </div>
          )}
        </div>
      )}

      <div className="flex justify-between items-center mt-4 pt-3 border-t border-border">
        <span
          className={`text-xs px-2 py-1 rounded ${
            item.status === 'ACTIVE'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              : item.status === 'RETIRED'
                ? 'bg-muted text-muted-foreground'
                : item.status === 'FOR_SALE'
                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                  : item.status === 'SOLD'
                    ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                    : 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
          }`}
        >
          {t(`enums.status.${item.status}`)}
        </span>
        {item.location && <span className="text-xs text-muted-foreground">{item.location}</span>}
      </div>
    </InteractiveCard>
  );
}
