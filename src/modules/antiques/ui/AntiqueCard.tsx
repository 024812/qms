/**
 * Antique Card Component
 *
 * Display component for antique items in list view.
 */

import React from 'react';
import { MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { formatOptionalCurrency } from '@/lib/formatters';
import { InteractiveCard } from '@/modules/core/ui';
import type { AntiqueItem } from '../schema';

interface AntiqueCardProps {
  item: AntiqueItem;
  onClick?: () => void;
}

export function AntiqueCard({ item, onClick }: AntiqueCardProps) {
  const t = useTranslations('antiques');

  const formatValue = (value: string | null) =>
    formatOptionalCurrency(value, {
      currency: 'CNY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      fallback: '',
    });

  return (
    <InteractiveCard
      onClick={onClick}
      className="h-full rounded-lg border border-border bg-card text-card-foreground p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      {item.mainImage && (
        <div className="mb-3 aspect-video w-full overflow-hidden rounded-md bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.mainImage}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-lg">{item.name}</h3>
          <span className="text-xs text-muted-foreground shrink-0">#{item.itemNumber}</span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="rounded bg-primary/10 px-2 py-0.5 text-primary">
            {t(`enums.category.${item.category}`)}
          </span>
          <span className="rounded bg-secondary text-secondary-foreground px-2 py-0.5">
            {t(`enums.status.${item.status}`)}
          </span>
        </div>

        {item.material && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">{t('fields.material.label')}:</span> {item.material}
          </p>
        )}

        {(item.era || item.dynasty) && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium">{t('fields.era.label')}:</span>{' '}
            {[item.dynasty, item.era].filter(Boolean).join(' · ')}
          </p>
        )}

        {item.currentValue && (
          <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            {formatValue(item.currentValue)}
          </p>
        )}

        {item.location && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{item.location}</span>
          </p>
        )}
      </div>
    </InteractiveCard>
  );
}
