'use client';

/**
 * ModuleImageField
 *
 * Shared compressed image uploader + optional URL input for `ModuleItemDialog`.
 * Uses the same client-side WebP/JPEG compression pipeline (`compressAndEncodeImage`)
 * as Quilts so spirits, paddles, antiques, and maps have first-class image upload
 * parity alongside external HTTPS URLs.
 */

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Plus, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { compressAndEncodeImage, validateImageFile } from '@/lib/image-utils';
import { toast } from '@/lib/toast';

interface ModuleImageFieldProps {
  id: string;
  mode: 'single' | 'multiple';
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  placeholder?: string;
  maxImages?: number;
}

function splitImageLines(value: string): string[] {
  return value
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
}

export function ModuleImageField({
  id,
  mode,
  value,
  onChange,
  disabled = false,
  placeholder,
  maxImages = 5,
}: ModuleImageFieldProps) {
  const t = useTranslations('common.imageUpload');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  const images = mode === 'multiple' ? splitImageLines(value) : value.trim() ? [value.trim()] : [];

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const remainingSlots = mode === 'single' ? 1 : maxImages - images.length;
    if (remainingSlots <= 0) {
      toast.error(t('maxReached', { max: maxImages }));
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    setIsUploading(true);

    try {
      const encoded: string[] = [];
      for (const file of filesToProcess) {
        const validation = validateImageFile(file);
        if (!validation.valid) {
          toast.error(validation.error ?? t('uploadFailed'));
          continue;
        }
        const base64 = await compressAndEncodeImage(file);
        encoded.push(base64);
      }

      if (encoded.length > 0) {
        if (mode === 'single') {
          onChange(encoded[0]);
        } else {
          onChange([...images, ...encoded].join('\n'));
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('uploadFailed'));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = (index: number) => {
    if (mode === 'single') {
      onChange('');
      return;
    }
    const next = images.filter((_, idx) => idx !== index);
    onChange(next.join('\n'));
  };

  const handleAddUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (mode === 'single') {
      onChange(trimmed);
      setUrlDraft('');
      return;
    }
    if (images.length >= maxImages) {
      toast.error(t('maxReached', { max: maxImages }));
      return;
    }
    onChange([...images, trimmed].join('\n'));
    setUrlDraft('');
  };

  const previewItems = (() => {
    const counts = new Map<string, number>();
    return images.map((src, index) => {
      const seen = counts.get(src) ?? 0;
      counts.set(src, seen + 1);
      return {
        src,
        index,
        key: `${src.slice(0, 64)}#${src.length}#${seen}`,
      };
    });
  })();

  return (
    <div className="space-y-3">
      {/* Preview Grid */}
      {previewItems.length > 0 && (
        <div
          className={
            mode === 'single' ? 'flex items-start gap-3' : 'grid grid-cols-3 gap-2 sm:grid-cols-5'
          }
        >
          {previewItems.map(item => (
            <div
              key={item.key}
              className={`relative overflow-hidden rounded-md border border-border bg-muted ${
                mode === 'single' ? 'h-24 w-24 shrink-0' : 'aspect-square'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={t('previewAlt', { index: item.index + 1 })}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(item.index)}
                  aria-label={t('remove')}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm transition-opacity hover:opacity-90"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload + URL Input Controls */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={fileInputRef}
          id={`${id}-file`}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          multiple={mode === 'multiple'}
          disabled={disabled || isUploading || (mode === 'multiple' && images.length >= maxImages)}
          onChange={event => handleFileSelect(event.target.files)}
          className="hidden"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isUploading || (mode === 'multiple' && images.length >= maxImages)}
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0"
        >
          {isUploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {isUploading
            ? t('uploading')
            : mode === 'multiple'
              ? `${t('upload')} (${images.length}/${maxImages})`
              : t('upload')}
        </Button>

        {mode === 'single' ? (
          <Input
            id={id}
            type="text"
            value={value.startsWith('data:image/') ? '' : value}
            onChange={event => onChange(event.target.value)}
            placeholder={
              value.startsWith('data:image/')
                ? t('uploadedPlaceholder')
                : placeholder || t('urlPlaceholder')
            }
            disabled={disabled || isUploading}
            className="flex-1"
          />
        ) : (
          <div className="flex flex-1 gap-2">
            <Input
              id={id}
              type="text"
              value={urlDraft}
              onChange={event => setUrlDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleAddUrl();
                }
              }}
              placeholder={placeholder || t('urlPlaceholder')}
              disabled={disabled || isUploading || images.length >= maxImages}
              className="flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddUrl}
              disabled={disabled || isUploading || !urlDraft.trim() || images.length >= maxImages}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{t('addUrl')}</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
