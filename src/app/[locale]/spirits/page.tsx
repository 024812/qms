import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { auth } from '@/auth';
import { requirePageModuleAccess } from '@/lib/module-access';
import { getSpiritsAction } from '@/app/actions/spirits';
import { SpiritsPageClient } from './_components/SpiritsPageClient';
import {
  SPIRIT_TYPES,
  SPIRIT_STATUSES,
  BOTTLE_STATUSES,
  type SpiritSearchInput,
} from '@/modules/spirits/schema';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'spirits' });
  return {
    title: `${t('title')} - QMS`,
  };
}

type RawSearchParams = Record<string, string | string[] | undefined>;

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
}

function getParam(searchParams: RawSearchParams, key: string): string | undefined {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

const ALLOWED_SORT_FIELDS = [
  'itemNumber',
  'name',
  'spiritType',
  'vintage',
  'age',
  'createdAt',
  'updatedAt',
] as const;

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

function pickEnum<T extends readonly string[]>(
  allowed: T,
  value: string | undefined
): T[number] | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T[number]) : undefined;
}

export default async function SpiritsPage({ searchParams }: PageProps) {
  // Auth check
  requirePageModuleAccess(await auth(), 'spirits');

  // Parse search params
  const resolvedParams = await searchParams;
  const page = parsePositiveInt(getParam(resolvedParams, 'page'), 1);
  const pageSize = Math.min(parsePositiveInt(getParam(resolvedParams, 'pageSize'), 24), 100);
  const offset = (page - 1) * pageSize;

  // Parse sort with whitelist
  const rawSortParam = getParam(resolvedParams, 'sort') ?? 'createdAt.desc';
  const [sortByRaw, sortOrderRaw] = rawSortParam.split('.');
  const sortBy = pickEnum(ALLOWED_SORT_FIELDS, sortByRaw) ?? 'createdAt';
  const sortOrder = sortOrderRaw === 'asc' ? ('asc' as const) : ('desc' as const);
  const normalizedSort = `${sortBy}.${sortOrder}`;

  const search = getParam(resolvedParams, 'search');
  const brand = getParam(resolvedParams, 'brand');
  const country = getParam(resolvedParams, 'country');
  const region = getParam(resolvedParams, 'region');
  const limitedEdition = getParam(resolvedParams, 'limitedEdition');

  const spiritType = pickEnum(SPIRIT_TYPES, getParam(resolvedParams, 'spiritType'));
  const status = pickEnum(SPIRIT_STATUSES, getParam(resolvedParams, 'status'));
  const bottleStatus = pickEnum(BOTTLE_STATUSES, getParam(resolvedParams, 'bottleStatus'));
  const includeInactive = getParam(resolvedParams, 'includeInactive') === 'true';

  const searchInput: SpiritSearchInput = {
    filters: {
      ...(search ? { search } : {}),
      ...(spiritType ? { spiritType } : {}),
      ...(status ? { status } : {}),
      ...(bottleStatus ? { bottleStatus } : {}),
      ...(includeInactive ? { includeInactive: true } : {}),
      ...(brand ? { brand } : {}),
      ...(country ? { country } : {}),
      ...(region ? { region } : {}),
      ...(limitedEdition ? { limitedEdition: limitedEdition === 'true' } : {}),
    },
    sortBy,
    sortOrder,
    skip: offset,
    take: pageSize,
  };

  // Fetch initial data through the actions layer
  const result = await getSpiritsAction(searchInput);

  if (!result.success) {
    throw new Error(result.error.message);
  }

  const { spirits, total, hasMore } = result.data;

  return (
    <SpiritsPageClient
      initialSpirits={spirits}
      initialTotal={total}
      initialHasMore={hasMore}
      initialFilters={{
        page,
        pageSize,
        search,
        spiritType,
        status,
        bottleStatus,
        includeInactive,
        brand,
        country,
        region,
        limitedEdition,
        sort: normalizedSort,
      }}
    />
  );
}
