import { getQuiltsAction } from '@/app/actions/quilts';
import { getAppSettingsAction } from '@/app/actions/settings';
import type { QuiltSortField, SortOrder } from '@/lib/data/quilts';
import { QUILT_SORT_FIELDS, QUILT_STATUSES, SEASONS } from '@/lib/validations/quilt';
import type { QuiltSearchInput } from '@/types/quilt';
import type { FilterCriteria } from '@/components/quilts/AdvancedFilters';
import { QuiltsPageClient } from './_components/QuiltsPageClient';
import { auth } from '@/auth';
import { requirePageModuleAccess } from '@/lib/module-access';

type RawSearchParams = Record<string, string | string[] | undefined>;

function getParam(searchParams: RawSearchParams, key: string): string | undefined {
  const value = searchParams[key];
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseNonNegativeInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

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

function parseQuiltSearchParams(searchParams: RawSearchParams): {
  searchInput?: QuiltSearchInput;
  initialSearchTerm: string;
  initialFilters: FilterCriteria;
  initialIncludeLost: boolean;
} {
  const season = pickEnum(SEASONS, getParam(searchParams, 'season'));
  const status = pickEnum(QUILT_STATUSES, getParam(searchParams, 'status'));
  const includeLost = getParam(searchParams, 'includeLost') === 'true';
  const location = getParam(searchParams, 'location');
  const brand = getParam(searchParams, 'brand');
  const search = getParam(searchParams, 'search');
  const limit = Math.max(1, Math.min(parsePositiveInt(getParam(searchParams, 'limit'), 20), 100));
  const offset = parseNonNegativeInt(getParam(searchParams, 'offset'), 0);

  const sortByParam = getParam(searchParams, 'sortBy');
  const sortOrderParam = getParam(searchParams, 'sortOrder');

  const sortBy: QuiltSortField = pickEnum(QUILT_SORT_FIELDS, sortByParam) ?? 'itemNumber';
  const sortOrder: SortOrder = sortOrderParam === 'desc' ? 'desc' : 'asc';

  const initialFilters: FilterCriteria = {
    seasons: season ? [season] : [],
    statuses: status ? [status] : [],
    colors: [],
    materials: [],
  };

  const searchInput: QuiltSearchInput = {
    filters: {
      ...(season ? { season } : {}),
      ...(status ? { status } : {}),
      ...(includeLost ? { includeLost: true } : {}),
      ...(location ? { location } : {}),
      ...(brand ? { brand } : {}),
      ...(search ? { search } : {}),
    },
    sortBy,
    sortOrder,
    skip: offset,
    take: limit,
  };

  return {
    searchInput,
    initialSearchTerm: search || '',
    initialFilters,
    initialIncludeLost: includeLost,
  };
}

export default async function QuiltsPage({
  searchParams,
}: {
  searchParams?: Promise<RawSearchParams>;
}) {
  const resolvedSearchParams = (await searchParams) ?? {};
  requirePageModuleAccess(await auth(), 'quilts');
  const { searchInput, initialSearchTerm, initialFilters, initialIncludeLost } =
    parseQuiltSearchParams(resolvedSearchParams);

  const [quiltsResult, appSettingsResult] = await Promise.all([
    getQuiltsAction(searchInput),
    getAppSettingsAction(),
  ]);

  if (!quiltsResult.success) {
    throw new Error(quiltsResult.error.message);
  }

  const { quilts, total, hasMore } = quiltsResult.data;

  return (
    <QuiltsPageClient
      initialData={{
        quilts,
        total,
        hasMore,
      }}
      initialAppSettings={appSettingsResult.success ? appSettingsResult.data : null}
      initialSearchParams={searchInput}
      initialSearchTerm={initialSearchTerm}
      initialFilters={initialFilters}
      initialIncludeLost={initialIncludeLost}
    />
  );
}
