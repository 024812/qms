import { notFound } from 'next/navigation';
import { z } from 'zod';
import { getCardAction } from '@/app/actions/cards';
import { EditCardForm } from '../../components/EditCardForm';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/routing';
import { ChevronLeft } from 'lucide-react';
import { formatDateForInput, parseBackImage } from '@/modules/cards/utils';
import { auth } from '@/auth';
import { requirePageModuleAccess } from '@/lib/module-access';

interface EditCardPageProps {
  params: Promise<{
    id: string;
    locale: string;
  }>;
}

const uuidSchema = z.uuid();

export default async function EditCardPage({ params }: EditCardPageProps) {
  requirePageModuleAccess(await auth(), 'cards');
  const { id } = await params;

  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const result = await getCardAction(id);
  const t = await getTranslations('cards.form');

  if (!result.success) {
    if (result.error.code === 'NOT_FOUND' || result.error.code === 'VALIDATION_FAILED') {
      notFound();
    }
    throw new Error(result.error.message);
  }

  const card = result.data;

  if (!card) {
    notFound();
  }

  // Convert DB card to Form initial values
  // Replace null with undefined where needed for form compatibility
  const initialData = {
    id: card.id,
    playerName: card.playerName,
    sport: card.sport,
    team: card.team ?? undefined,
    position: card.position ?? undefined,
    year: card.year,
    brand: card.brand,
    series: card.series ?? undefined,
    cardNumber: card.cardNumber ?? undefined,
    gradingCompany: card.gradingCompany ?? 'UNGRADED',
    grade: card.grade !== null && card.grade !== undefined ? Number(card.grade) : undefined,
    certificationNumber: card.certificationNumber ?? undefined,
    purchasePrice:
      card.purchasePrice !== null && card.purchasePrice !== undefined
        ? Number(card.purchasePrice)
        : undefined,
    purchaseDate: formatDateForInput(card.purchaseDate),
    currentValue:
      card.currentValue !== null && card.currentValue !== undefined
        ? Number(card.currentValue)
        : undefined,
    estimatedValue:
      card.estimatedValue !== null && card.estimatedValue !== undefined
        ? Number(card.estimatedValue)
        : undefined,
    soldPrice:
      card.soldPrice !== null && card.soldPrice !== undefined ? Number(card.soldPrice) : undefined,
    soldDate: formatDateForInput(card.soldDate),
    valuationDate: formatDateForInput(card.lastValueUpdate),
    isAutographed: card.isAutographed,
    hasMemorabilia: card.hasMemorabilia,
    memorabiliaType: card.memorabiliaType ?? undefined,
    parallel: card.parallel ?? undefined,
    serialNumber: card.serialNumber ?? undefined,
    status: card.status,
    location: card.location ?? undefined,
    storageType: card.storageType ?? undefined,
    condition: card.condition ?? undefined,
    notes: card.notes ?? undefined,
    frontImage: card.mainImage ?? undefined,
    mainImage: card.mainImage ?? undefined,
    backImage: parseBackImage(card.attachmentImages) ?? undefined,
  };

  return (
    <div className="container py-6 max-w-[95%] space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/cards/${id}`}>
            <ChevronLeft className="w-4 h-4 mr-2" />
            {t('cancel')}
          </Link>
        </Button>
        <h1 className="text-2xl font-bold">{t('editTitle') || 'Edit Card'}</h1>
      </div>

      <div className="bg-card text-card-foreground rounded-lg border border-border p-6 shadow-sm">
        <EditCardForm initialData={initialData} />
      </div>
    </div>
  );
}
