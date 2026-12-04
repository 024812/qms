import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { apiLogger } from '@/lib/logger';
import { requireApiModule } from '@/lib/api/route-auth';
import { rateLimiters, withRateLimit } from '@/lib/rate-limit';

function getCurrentNbaSeason(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const startYear = month >= 10 ? year : year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endYearShort}`;
}

const nbaStatsQuerySchema = z.object({
  playerId: z.string().regex(/^\d{1,12}$/, 'Invalid numeric NBA player ID'),
  season: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Season must match YYYY-YY')
    .optional(),
});

interface NbaResultSet {
  headers?: unknown[];
  rowSet?: unknown[][];
}

interface NbaStatsPayload {
  resultSets?: NbaResultSet[];
}

export async function GET(request: NextRequest) {
  return withRateLimit(request, rateLimiters.api, async () => {
    const authResult = await requireApiModule('cards');
    if (!authResult.ok) return authResult.response;

    const { searchParams } = new URL(request.url);
    const parsed = nbaStatsQuerySchema.safeParse({
      playerId: searchParams.get('playerId') ?? '',
      season: searchParams.get('season') || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid numeric playerId is required' }, { status: 400 });
    }

    const { playerId, season = getCurrentNbaSeason() } = parsed.data;
    const endpoint = 'https://stats.nba.com/stats/playergamelog';
    const params = new URLSearchParams({
      PlayerID: playerId,
      Season: season,
      SeasonType: 'Regular Season',
    });

    try {
      const headers = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://www.nba.com/',
        Origin: 'https://www.nba.com',
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'x-nba-stats-origin': 'stats',
        'x-nba-stats-token': 'true',
      };

      const res = await fetch(`${endpoint}?${params}`, {
        headers,
        signal: AbortSignal.timeout(10_000),
      });

      if (!res.ok) {
        throw new Error(`NBA API Error: ${res.status} ${res.statusText}`);
      }

      const data = (await res.json()) as NbaStatsPayload;
      const resultSet = data.resultSets?.[0];

      if (!resultSet || !Array.isArray(resultSet.headers) || !Array.isArray(resultSet.rowSet)) {
        return NextResponse.json({ error: 'Invalid NBA response format' }, { status: 502 });
      }

      const headersList = resultSet.headers.map(String);
      const formatted = resultSet.rowSet.map(row =>
        Object.fromEntries(headersList.map((key, i) => [key, row[i]]))
      );

      return NextResponse.json({
        data: formatted,
        count: formatted.length,
        meta: {
          source: 'stats.nba.com',
          season,
          proxied: true,
        },
      });
    } catch (error: unknown) {
      apiLogger.error('[NBA Proxy] Error fetching player stats', error, { playerId, season });
      return NextResponse.json({ error: 'Failed to fetch NBA statistics' }, { status: 502 });
    }
  });
}
