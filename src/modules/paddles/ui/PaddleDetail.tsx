/**
 * PaddleDetail Component
 *
 * Display component for paddle detail view
 */

import { useLocale, useTranslations } from 'next-intl';
import { formatOptionalCurrency } from '@/lib/formatters';
import { uniqueImageRefs } from '@/lib/image-utils';
import type { PaddleItem } from '../schema';

export interface PaddleDetailProps {
  item: PaddleItem;
}

export function PaddleDetail({ item }: PaddleDetailProps) {
  const t = useTranslations('paddles');
  const tc = useTranslations('common');
  const locale = useLocale();
  const dateLocale = locale === 'zh' ? 'zh-CN' : 'en-US';
  const attachmentImages = uniqueImageRefs(item.attachmentImages);

  return (
    <div className="space-y-6">
      {/* Images */}
      {(item.mainImage || attachmentImages.length > 0) && (
        <div className="space-y-4">
          {item.mainImage && (
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.mainImage}
                alt={item.name}
                fetchPriority="high"
                className="h-full w-full object-contain"
              />
            </div>
          )}

          {attachmentImages.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {attachmentImages.map((img, idx) => (
                <div key={img} className="aspect-square overflow-hidden rounded-md bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img}
                    alt={`${item.name} - ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Header */}
      <div className="border-b border-border pb-4">
        <div className="flex justify-between items-start gap-2">
          <div>
            <h1 className="text-2xl font-bold">{item.name}</h1>
            <p className="text-muted-foreground mt-1">
              {t('fields.itemNumber.label')}: #{item.itemNumber}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded text-sm shrink-0 ${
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
        </div>
      </div>

      {/* Basic Information */}
      <section>
        <h2 className="text-lg font-semibold mb-3">{t('sections.basicInfo')}</h2>
        <dl className="grid grid-cols-2 gap-4">
          {item.bladeBrand && (
            <>
              <dt className="text-muted-foreground">{t('fields.bladeBrand.label')}</dt>
              <dd>{item.bladeBrand}</dd>
            </>
          )}
          {item.bladeModel && (
            <>
              <dt className="text-muted-foreground">{t('fields.bladeModel.label')}</dt>
              <dd>{item.bladeModel}</dd>
            </>
          )}
          {item.bladeWeightG && (
            <>
              <dt className="text-muted-foreground">{t('fields.bladeWeightG.label')}</dt>
              <dd>{item.bladeWeightG}g</dd>
            </>
          )}
          {item.thicknessMm && (
            <>
              <dt className="text-muted-foreground">{t('fields.thicknessMm.label')}</dt>
              <dd>{item.thicknessMm}mm</dd>
            </>
          )}
          {item.handleType && (
            <>
              <dt className="text-muted-foreground">{t('fields.handleType.label')}</dt>
              <dd>{t(`enums.handleType.${item.handleType}`)}</dd>
            </>
          )}
        </dl>
      </section>

      {/* Rubber Configuration */}
      {(item.forehandRubber || item.backhandRubber || item.rubberThicknessMm) && (
        <section>
          <h2 className="text-lg font-semibold mb-3">{t('sections.rubber')}</h2>
          <dl className="grid grid-cols-2 gap-4">
            {item.forehandRubber && (
              <>
                <dt className="text-muted-foreground">{t('fields.forehandRubber.label')}</dt>
                <dd>{item.forehandRubber}</dd>
              </>
            )}
            {item.backhandRubber && (
              <>
                <dt className="text-muted-foreground">{t('fields.backhandRubber.label')}</dt>
                <dd>{item.backhandRubber}</dd>
              </>
            )}
            {item.rubberThicknessMm && (
              <>
                <dt className="text-muted-foreground">{t('fields.rubberThicknessMm.label')}</dt>
                <dd>{item.rubberThicknessMm}mm</dd>
              </>
            )}
          </dl>
        </section>
      )}

      {/* Performance Ratings */}
      {(item.bladeSpeed || item.bladeControl) && (
        <section>
          <h2 className="text-lg font-semibold mb-3">{t('sections.performance')}</h2>
          <dl className="grid grid-cols-2 gap-4">
            {item.bladeSpeed && (
              <>
                <dt className="text-muted-foreground">{t('fields.bladeSpeed.label')}</dt>
                <dd>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{item.bladeSpeed}/10</span>
                    <div className="flex-1 bg-muted rounded-full h-2">
                      <div
                        className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full"
                        style={{ width: `${(item.bladeSpeed / 10) * 100}%` }}
                      />
                    </div>
                  </div>
                </dd>
              </>
            )}
            {item.bladeControl && (
              <>
                <dt className="text-muted-foreground">{t('fields.bladeControl.label')}</dt>
                <dd>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{item.bladeControl}/10</span>
                    <div className="flex-1 bg-muted rounded-full h-2">
                      <div
                        className="bg-emerald-600 dark:bg-emerald-400 h-2 rounded-full"
                        style={{ width: `${(item.bladeControl / 10) * 100}%` }}
                      />
                    </div>
                  </div>
                </dd>
              </>
            )}
          </dl>
        </section>
      )}

      {/* Purchase and Value */}
      {(item.purchaseDate ||
        (item.purchasePrice !== null && item.purchasePrice !== undefined) ||
        item.acquiredFrom ||
        (item.currentValue !== null && item.currentValue !== undefined) ||
        (item.soldPrice !== null && item.soldPrice !== undefined) ||
        item.soldDate) && (
        <section>
          <h2 className="text-lg font-semibold mb-3">{t('sections.value')}</h2>
          <dl className="grid grid-cols-2 gap-4">
            {item.purchaseDate && (
              <>
                <dt className="text-muted-foreground">{t('fields.purchaseDate.label')}</dt>
                <dd>{new Date(item.purchaseDate).toLocaleDateString(dateLocale)}</dd>
              </>
            )}
            {item.purchasePrice !== null && item.purchasePrice !== undefined && (
              <>
                <dt className="text-muted-foreground">{t('fields.purchasePrice.label')}</dt>
                <dd>{formatOptionalCurrency(item.purchasePrice, { currency: 'CNY' })}</dd>
              </>
            )}
            {item.acquiredFrom && (
              <>
                <dt className="text-muted-foreground">{t('fields.acquiredFrom.label')}</dt>
                <dd>{item.acquiredFrom}</dd>
              </>
            )}
            {item.currentValue !== null && item.currentValue !== undefined && (
              <>
                <dt className="text-muted-foreground">{t('fields.currentValue.label')}</dt>
                <dd>{formatOptionalCurrency(item.currentValue, { currency: 'CNY' })}</dd>
              </>
            )}
            {item.soldPrice !== null && item.soldPrice !== undefined && (
              <>
                <dt className="text-muted-foreground">{t('fields.soldPrice.label')}</dt>
                <dd>{formatOptionalCurrency(item.soldPrice, { currency: 'CNY' })}</dd>
              </>
            )}
            {item.soldDate && (
              <>
                <dt className="text-muted-foreground">{t('fields.soldDate.label')}</dt>
                <dd>{new Date(item.soldDate).toLocaleDateString(dateLocale)}</dd>
              </>
            )}
          </dl>
        </section>
      )}

      {/* Status and Condition */}
      <section>
        <h2 className="text-lg font-semibold mb-3">{t('sections.status')}</h2>
        <dl className="grid grid-cols-2 gap-4">
          {item.condition && (
            <>
              <dt className="text-muted-foreground">{t('fields.condition.label')}</dt>
              <dd>{item.condition}</dd>
            </>
          )}
          {item.location && (
            <>
              <dt className="text-muted-foreground">{t('fields.location.label')}</dt>
              <dd>{item.location}</dd>
            </>
          )}
        </dl>
      </section>

      {/* Notes */}
      {item.notes && (
        <section>
          <h2 className="text-lg font-semibold mb-3">{t('sections.notes')}</h2>
          <p className="text-muted-foreground whitespace-pre-wrap">{item.notes}</p>
        </section>
      )}

      {/* Timestamps */}
      <section className="text-sm text-muted-foreground border-t pt-4">
        <div className="flex justify-between">
          <span>
            {tc('createdAt')}: {new Date(item.createdAt).toLocaleString(dateLocale)}
          </span>
          <span>
            {tc('updatedAt')}: {new Date(item.updatedAt).toLocaleString(dateLocale)}
          </span>
        </div>
      </section>
    </div>
  );
}
