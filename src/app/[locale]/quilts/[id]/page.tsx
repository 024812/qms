import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getQuiltById } from '@/lib/data/quilts';
import { VALID_QUILT_ID_REGEX } from '@/lib/validations/quilt';
import { QuiltDetail } from '@/modules/quilts/ui/QuiltDetail';
import type { QuiltItem } from '@/modules/quilts/schema';
import { auth } from '@/auth';
import { requirePageModuleAccess } from '@/lib/module-access';

interface QuiltPageProps {
  params: Promise<{
    id: string;
    locale: string;
  }>;
}

export default async function QuiltPage({ params }: QuiltPageProps) {
  requirePageModuleAccess(await auth(), 'quilts');
  const { id } = await params;

  if (!VALID_QUILT_ID_REGEX.test(id)) {
    notFound();
  }

  const [quilt, tc] = await Promise.all([getQuiltById(id), getTranslations('common')]);

  if (!quilt) {
    notFound();
  }

  const quiltItem: QuiltItem = {
    id: quilt.id,
    type: 'quilt',
    itemNumber: quilt.itemNumber,
    name: quilt.name,
    season: quilt.season as 'WINTER' | 'SUMMER' | 'SPRING_AUTUMN',
    currentStatus: quilt.currentStatus,
    lengthCm: quilt.lengthCm,
    widthCm: quilt.widthCm,
    weightGrams: quilt.weightGrams,
    fillMaterial: quilt.fillMaterial,
    materialDetails: quilt.materialDetails,
    color: quilt.color,
    brand: quilt.brand,
    location: quilt.location,
    packagingInfo: quilt.packagingInfo,
    purchaseDate: quilt.purchaseDate,
    mainImage: quilt.mainImage,
    attachmentImages: quilt.attachmentImages,
    notes: quilt.notes,
    createdAt: quilt.createdAt,
    updatedAt: quilt.updatedAt,
  };

  return (
    <div className="container mx-auto max-w-4xl space-y-4 px-4 py-6">
      <Link
        href="/quilts"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {tc('backToList')}
      </Link>
      <QuiltDetail item={quiltItem} />
    </div>
  );
}
