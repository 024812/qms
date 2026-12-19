/**
 * Map Detail Component
 *
 * Display component for detailed map view
 */

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { uniqueImageRefs } from '@/lib/image-utils';
import type { MapItem } from '../schema';
import { formatCurrency, calculateValueChange } from '../schema';

interface MapDetailProps {
  item: MapItem;
}

export function MapDetail({ item }: MapDetailProps) {
  const t = useTranslations('maps');
  const tc = useTranslations('common');
  const locale = useLocale();
  const dateLocale = locale === 'zh' ? 'zh-CN' : 'en-US';
  const attachmentImages = uniqueImageRefs(item.attachmentImages);
  const valueChange = calculateValueChange(item.currentValue, item.purchasePrice);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-4">
        <div className="text-sm text-muted-foreground mb-1">#{item.itemNumber}</div>
        <h1 className="text-3xl font-bold mb-2">{item.name}</h1>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            {t(`enums.mapType.${item.mapType}`)}
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-muted text-muted-foreground">
            {t(`enums.status.${item.status}`)}
          </span>
        </div>
      </div>

      {/* Images */}
      {(item.mainImage || attachmentImages.length > 0) && (
        <div>
          <h2 className="text-xl font-semibold mb-3">{t('sections.images')}</h2>
          {item.mainImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.mainImage}
              alt={item.name}
              fetchPriority="high"
              className="w-full max-w-2xl rounded-lg shadow-md"
            />
          )}
          {attachmentImages.length > 0 && (
            <div className={`${item.mainImage ? 'mt-4 ' : ''}grid grid-cols-3 gap-2`}>
              {attachmentImages.map((img, idx) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img}
                  src={img}
                  alt={`${item.name} - ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-32 object-cover rounded shadow-sm"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Basic Information */}
      <div>
        <h2 className="text-xl font-semibold mb-3">{t('sections.basicInfo')}</h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              {t('fields.mapType.label')}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{t(`enums.mapType.${item.mapType}`)}</dd>
          </div>
          {item.scale && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.scale.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.scale}</dd>
            </div>
          )}
          {item.publishedYear && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.publishedYear.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {item.publishedMonth
                  ? `${item.publishedYear}-${String(item.publishedMonth).padStart(2, '0')}`
                  : item.publishedYear}
              </dd>
            </div>
          )}
          {item.printYear && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.printYear.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {item.printMonth
                  ? `${item.printYear}-${String(item.printMonth).padStart(2, '0')}`
                  : item.printYear}
              </dd>
            </div>
          )}
          {item.publisher && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.publisher.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.publisher}</dd>
            </div>
          )}
          {item.series && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.series.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.series}</dd>
            </div>
          )}
          {item.isbn && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.isbn.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.isbn}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              {t('fields.material.label')}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{t(`enums.material.${item.material}`)}</dd>
          </div>
          {(item.widthCm || item.heightCm) && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.widthCm.label')} / {t('fields.heightCm.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {item.widthCm && item.heightCm
                  ? `${item.widthCm} × ${item.heightCm} cm`
                  : item.widthCm
                    ? t('labels.widthOnly', { width: item.widthCm })
                    : item.heightCm
                      ? t('labels.heightOnly', { height: item.heightCm })
                      : ''}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Geographic Information */}
      {(item.region || item.country || item.province || item.city || item.language) && (
        <div>
          <h2 className="text-xl font-semibold mb-3">{t('sections.geography')}</h2>
          <dl className="grid grid-cols-2 gap-4">
            {item.country && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.country.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{item.country}</dd>
              </div>
            )}
            {item.province && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.province.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{item.province}</dd>
              </div>
            )}
            {item.city && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.city.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{item.city}</dd>
              </div>
            )}
            {item.region && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.region.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{item.region}</dd>
              </div>
            )}
            {item.language && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.language.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">{item.language}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Condition and Authenticity */}
      <div>
        <h2 className="text-xl font-semibold mb-3">{t('sections.condition')}</h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              {t('fields.isOriginal.label')}
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              {t(`enums.isOriginal.${item.isOriginal ? 'true' : 'false'}`)}
            </dd>
          </div>
          {item.edition && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.edition.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.edition}</dd>
            </div>
          )}
          {item.condition && (
            <div className="col-span-2">
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.condition.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.condition}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Value Information */}
      {(item.acquiredDate ||
        item.originalPrice !== null ||
        item.purchasePrice !== null ||
        item.currentValue !== null) && (
        <div>
          <h2 className="text-xl font-semibold mb-3">{t('sections.value')}</h2>
          <dl className="grid grid-cols-2 gap-4">
            {item.acquiredDate && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.acquiredDate.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {new Date(item.acquiredDate).toLocaleDateString(dateLocale)}
                </dd>
              </div>
            )}
            {item.originalPrice !== null && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.originalPrice.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {formatCurrency(item.originalPrice)}
                </dd>
              </div>
            )}
            {item.purchasePrice !== null && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.purchasePrice.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {formatCurrency(item.purchasePrice)}
                </dd>
              </div>
            )}
            {item.currentValue !== null && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('fields.currentValue.label')}
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {formatCurrency(item.currentValue)}
                </dd>
              </div>
            )}
            {valueChange && (
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {t('labels.valueChange')}
                </dt>
                <dd
                  className={`mt-1 text-sm font-medium tabular-nums ${
                    valueChange.change >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {valueChange.change >= 0 ? '+' : ''}
                  {formatCurrency(valueChange.change)} ({valueChange.percentage >= 0 ? '+' : ''}
                  {valueChange.percentage.toFixed(2)}%)
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Storage Information */}
      <div>
        <h2 className="text-xl font-semibold mb-3">{t('sections.storage')}</h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-muted-foreground">
              {t('fields.status.label')}
            </dt>
            <dd className="mt-1 text-sm text-foreground">{t(`enums.status.${item.status}`)}</dd>
          </div>
          {item.location && (
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                {t('fields.location.label')}
              </dt>
              <dd className="mt-1 text-sm text-foreground">{item.location}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Notes */}
      {item.notes && (
        <div>
          <h2 className="text-xl font-semibold mb-3">{t('sections.notes')}</h2>
          <p className="text-sm text-foreground whitespace-pre-wrap">{item.notes}</p>
        </div>
      )}

      {/* Metadata */}
      <div className="border-t pt-4">
        <h2 className="text-xl font-semibold mb-3">{t('sections.metadata')}</h2>
        <dl className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
          <div>
            <dt className="font-medium">{tc('createdAt')}</dt>
            <dd className="mt-1">{new Date(item.createdAt).toLocaleString(dateLocale)}</dd>
          </div>
          <div>
            <dt className="font-medium">{tc('updatedAt')}</dt>
            <dd className="mt-1">{new Date(item.updatedAt).toLocaleString(dateLocale)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
