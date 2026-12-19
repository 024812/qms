import { NextRequest } from 'next/server';

import { deleteMapAction, getMapAction, updateMapAction } from '@/app/actions/maps';
import { actionResultToApiResponse } from '@/lib/api/action-response';
import { createBadRequestResponse } from '@/lib/api/response';
import { rateLimiters, withRateLimit } from '@/lib/rate-limit';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const { id } = await context.params;
    const result = await getMapAction(id);

    return actionResultToApiResponse(result, {
      mapData: map => ({ map }),
    });
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const { id } = await context.params;
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return createBadRequestResponse('Request body must be valid JSON');
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return createBadRequestResponse('Request body must be a JSON object');
    }

    const result = await updateMapAction({ ...(body as Record<string, unknown>), id });

    return actionResultToApiResponse(result, {
      mapData: map => ({ map }),
    });
  });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const { id } = await context.params;
    const result = await deleteMapAction(id);

    return actionResultToApiResponse(result);
  });
}
