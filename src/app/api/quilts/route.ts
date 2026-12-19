import { NextRequest } from 'next/server';

import { createQuiltAction, getQuiltsAction } from '@/app/actions/quilts';
import { actionResultToApiResponse } from '@/lib/api/action-response';
import { createBadRequestResponse, createSuccessResponse } from '@/lib/api/response';
import { rateLimiters, withRateLimit } from '@/lib/rate-limit';
import { sanitizeSearchQuery } from '@/lib/sanitization';
import { QUILT_SORT_FIELDS, type QuiltSearchInput } from '@/lib/validations/quilt';

import { applyQuiltCompatibilityHeaders } from './_shared';

function getStringParam(searchParams: URLSearchParams, key: string) {
  const value = searchParams.get(key);
  return value && value.trim() !== '' ? value : undefined;
}

function parseNonNegativeInt(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  if (!/^\d+$/.test(value)) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function parseSearchInput(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseNonNegativeInt(getStringParam(searchParams, 'limit'), 20), 100);
  const offset = parseNonNegativeInt(getStringParam(searchParams, 'offset'), 0);
  const allowedSortBy = QUILT_SORT_FIELDS;
  const sortByParam = getStringParam(searchParams, 'sortBy');
  const sortOrderParam = getStringParam(searchParams, 'sortOrder');
  const sortBy = (allowedSortBy as readonly string[]).includes(sortByParam ?? '')
    ? (sortByParam as NonNullable<QuiltSearchInput['sortBy']>)
    : 'itemNumber';
  const sortOrder: NonNullable<QuiltSearchInput['sortOrder']> =
    sortOrderParam === 'desc' ? 'desc' : 'asc';
  const search = getStringParam(searchParams, 'search');
  const season = getStringParam(searchParams, 'season');
  const status = getStringParam(searchParams, 'status');
  const includeLostParam = getStringParam(searchParams, 'includeLost');
  const includeLost =
    includeLostParam === 'true' ? true : includeLostParam === 'false' ? false : undefined;
  const location = getStringParam(searchParams, 'location');
  const brand = getStringParam(searchParams, 'brand');

  return {
    filters: {
      ...(season
        ? {
            season: season as NonNullable<QuiltSearchInput['filters']>['season'],
          }
        : {}),
      ...(status
        ? {
            status: status as NonNullable<QuiltSearchInput['filters']>['status'],
          }
        : {}),
      ...(includeLost !== undefined ? { includeLost } : {}),
      ...(location ? { location } : {}),
      ...(brand ? { brand } : {}),
      ...(search ? { search: sanitizeSearchQuery(search) } : {}),
    },
    sortBy,
    sortOrder,
    skip: offset,
    take: limit,
  } satisfies QuiltSearchInput;
}

export async function GET(request: NextRequest) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const searchInput = parseSearchInput(request);
    const result = await getQuiltsAction(searchInput);

    if (!result.success) {
      return applyQuiltCompatibilityHeaders(actionResultToApiResponse(result));
    }

    return applyQuiltCompatibilityHeaders(
      createSuccessResponse(
        { quilts: result.data.quilts },
        {
          total: result.data.total,
          limit: searchInput.take,
          hasMore: result.data.hasMore,
        }
      )
    );
  });
}

export async function POST(request: NextRequest) {
  return withRateLimit(request, rateLimiters.api, async () => {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return applyQuiltCompatibilityHeaders(
        createBadRequestResponse('Request body must be valid JSON')
      );
    }

    return applyQuiltCompatibilityHeaders(
      actionResultToApiResponse(
        await createQuiltAction(body as Parameters<typeof createQuiltAction>[0]),
        {
          status: 201,
          mapData: quilt => ({ quilt }),
        }
      )
    );
  });
}
