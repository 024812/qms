import { useRef, useState } from 'react';
import { Camera, X, RefreshCw, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { motion, useReducedMotion } from 'framer-motion';

import { compressAndEncodeImage, validateImageFile } from '@/lib/image-utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ImageViewerDialog } from './ImageViewerDialog';

export interface CardImageUploadProps {
  frontImage: string;
  backImage: string;
  onFrontImageChange: (image: string) => void;
  onBackImageChange: (image: string) => void;
}

export function CardImageUpload({
  frontImage,
  backImage,
  onFrontImageChange,
  onBackImageChange,
}: CardImageUploadProps) {
  const t = useTranslations('cards.upload');
  const shouldReduceMotion = useReducedMotion();
  const [isUploadingFront, setIsUploadingFront] = useState(false);
  const [isUploadingBack, setIsUploadingBack] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerImage, setViewerImage] = useState('');

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (
    file: File,
    setImage: (image: string) => void,
    setUploading: (uploading: boolean) => void
  ) => {
    setUploading(true);
    try {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        toast.error(validation.error || t('validationError'));
        return;
      }
      const base64 = await compressAndEncodeImage(file);
      setImage(base64);
      toast.success(t('success'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('error'));
    } finally {
      setUploading(false);
    }
  };

  const handleFrontFileSelect = (files: FileList | null) => {
    if (files?.[0]) handleFileSelect(files[0], onFrontImageChange, setIsUploadingFront);
  };

  const handleBackFileSelect = (files: FileList | null) => {
    if (files?.[0]) handleFileSelect(files[0], onBackImageChange, setIsUploadingBack);
  };

  // Helper to render the upload/view area
  const renderUploadArea = (
    image: string,
    setImage: (img: string) => void,
    inputRef: React.RefObject<HTMLInputElement | null>,
    isUploading: boolean,
    label: string
  ) => {
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputRef.current?.click();
      }
    };

    return (
      <div className="relative w-full h-full rounded-lg overflow-hidden group">
        {image ? (
          <>
            {/* Image Preview */}
            <motion.img
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.15 }}
              src={image}
              alt={label}
              className="w-full h-full object-cover"
            />

            {/* Hover Actions Overlay */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-sm">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setViewerImage(image);
                  setViewerOpen(true);
                }}
                className="bg-black/40 border-white/25 text-white hover:bg-white/20 hover:text-white"
              >
                <Eye className="w-4 h-4 mr-2" aria-hidden="true" />
                {t('view')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => inputRef.current?.click()}
                className="bg-black/40 border-white/25 text-white hover:bg-white/20 hover:text-white"
              >
                <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
                {t('change')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setImage('')}
              >
                <X className="w-4 h-4 mr-2" aria-hidden="true" />
                {t('remove')}
              </Button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="w-full h-full flex flex-col items-center justify-center border border-dashed border-border rounded-lg bg-muted/40 hover:bg-muted/70 hover:border-primary/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => inputRef.current?.click()}
            onKeyDown={handleKeyDown}
          >
            {isUploading ? (
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-muted-foreground/30 border-t-primary" />
            ) : (
              <Camera
                className="w-8 h-8 text-muted-foreground group-hover:text-foreground transition-colors"
                aria-hidden="true"
              />
            )}

            <span className="mt-3 text-xs font-medium text-muted-foreground group-hover:text-foreground">
              {isUploading ? t('uploading') : label}
            </span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col">
      <Tabs defaultValue="front" className="w-full h-full flex flex-col">
        <TabsList className="grid w-full grid-cols-2 bg-muted border border-border mb-2 p-1 rounded-md">
          <TabsTrigger value="front" className="text-xs">
            {t('frontLabel')}
          </TabsTrigger>
          <TabsTrigger value="back" className="text-xs">
            {t('backLabel')}
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 relative min-h-0 bg-card rounded-lg border border-border p-1">
          <TabsContent value="front" className="h-full m-0 data-[state=active]:flex flex-col">
            {renderUploadArea(
              frontImage,
              onFrontImageChange,
              frontInputRef,
              isUploadingFront,
              t('frontHint')
            )}
            <input
              ref={frontInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={e => handleFrontFileSelect(e.target.files)}
              className="hidden"
            />
          </TabsContent>

          <TabsContent value="back" className="h-full m-0 data-[state=active]:flex flex-col">
            {renderUploadArea(
              backImage,
              onBackImageChange,
              backInputRef,
              isUploadingBack,
              t('backHint')
            )}
            <input
              ref={backInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={e => handleBackFileSelect(e.target.files)}
              className="hidden"
            />
          </TabsContent>
        </div>
      </Tabs>

      <ImageViewerDialog
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        imageSrc={viewerImage}
        alt={t('frontLabel')}
      />
    </div>
  );
}
