/**
 * Spirit Card Component
 *
 * Displays a spirit item in card format for list views.
 */

import React from 'react';
import { useTranslations } from 'next-intl';
import { MapPin } from 'lucide-react';
import { InteractiveCard } from '@/modules/core/ui';
import type { Spirit, SpiritItem } from '../schema';

interface SpiritCardProps {
  item: Spirit | SpiritItem;
  onClick?: () => void;
}

export function SpiritCard({ item, onClick }: SpiritCardProps) {
  const t = useTranslations('spirits');
  const tc = useTranslations('common');

  return (
    <InteractiveCard
      onClick={onClick}
      className="border border-border bg-card text-card-foreground rounded-lg p-4 shadow hover:shadow-lg transition-shadow"
    >
      {item.mainImage && (
        <div className="mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.mainImage}
            alt={item.name}
            loading="lazy"
            className="w-full h-48 object-cover rounded"
          />
        </div>
      )}
      <div className="space-y-2">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-semibold text-lg">{item.name}</h3>
          <span className="text-sm text-muted-foreground shrink-0">#{item.itemNumber}</span>
        </div>
        <div className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {t(`enums.spiritType.${item.spiritType}`)}
          </span>
          {item.brand && <span className="ml-2">· {item.brand}</span>}
        </div>
        {(item.vintage || item.age) && (
          <div className="text-sm text-muted-foreground">
            {item.vintage && (
              <span>
                {item.vintage}
                {tc('years')}
              </span>
            )}
            {item.vintage && item.age && <span> · </span>}
            {item.age && (
              <span>
                {item.age}
                {tc('years')}
              </span>
            )}
          </div>
        )}
        {item.abv && (
          <div className="text-sm text-muted-foreground">
            {t('fields.abv.label')}: {item.abv}%
          </div>
        )}
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 rounded">
            {t(`enums.status.${item.status}`)}
          </span>
          <span className="px-2 py-1 bg-muted text-muted-foreground rounded">
            {t(`enums.bottleStatus.${item.bottleStatus}`)}
          </span>
          {item.limitedEdition && (
            <span className="px-2 py-1 bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 rounded">
              {t('fields.limitedEdition.label')}
            </span>
          )}
        </div>
        {item.location && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{item.location}</span>
          </div>
        )}
      </div>
    </InteractiveCard>
  );
}
