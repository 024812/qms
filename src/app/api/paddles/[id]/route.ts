import { NextRequest } from 'next/server';

import { deletePaddleAction, getPaddleAction, updatePaddleAction } from '@/app/actions/paddles';
import { actionResultToApiResponse } from '@/lib/api/action-response';
import { createBadRequestResponse } from '@/lib/api/response';
import { rateLimiters, withRateLimit } from '@/lib/rate-limit';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const { id } = await params;
    const result = await getPaddleAction(id);
    return actionResultToApiResponse(result);
  });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return createBadRequestResponse('Request body must be valid JSON');
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return createBadRequestResponse('Request body must be a JSON object');
    }

    const result = await updatePaddleAction({ ...(body as Record<string, unknown>), id });
    return actionResultToApiResponse(result);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const { id } = await params;
    const result = await deletePaddleAction(id);
    return actionResultToApiResponse(result);
  });
}
