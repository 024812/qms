'use server';

import { z } from 'zod';
import { auth } from '@/auth';
import { authorizeModuleSession } from '@/lib/module-access';
import { sanitizeApiInput } from '@/lib/sanitization';
import {
  countMaps,
  createMap,
  deleteMap as deleteMapData,
  getMapById,
  getMaps,
  updateMap,
} from '@/lib/data/maps';
import type { MapFilters, MapDTO } from '@/lib/data/maps';
import { RecordNotFoundError } from '@/lib/data/errors';
import {
  internalErrorResult,
  notFoundErrorResult,
  validationErrorResult,
  zodFieldErrors,
  type ActionResult,
} from '@/lib/api/action-result';
import {
  CreateMapInputSchema,
  MAP_MATERIALS,
  MAP_STATUSES,
  MAP_TYPES,
  UpdateMapInputSchema,
} from '@/modules/maps/schema';
import type { CreateMapInput, UpdateMapInput } from '@/modules/maps/schema';

// ============================================================================
// Search Input Schema
// ============================================================================

const mapIdSchema = z.uuid('Invalid map ID');

const MapSearchInputSchema = z.object({
  filters: z
    .object({
      mapType: z.enum(MAP_TYPES).optional(),
      status: z.enum(MAP_STATUSES).optional(),
      includeSold: z.boolean().optional(),
      material: z.enum(MAP_MATERIALS).optional(),
      region: z.string().optional(),
      country: z.string().optional(),
      province: z.string().optional(),
      city: z.string().optional(),
      search: z.string().optional(),
    })
    .optional(),
  sortBy: z
    .enum(['itemNumber', 'name', 'mapType', 'publishedYear', 'createdAt', 'updatedAt'])
    .optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  skip: z.number().int().nonnegative().optional(),
  take: z.number().int().positive().max(100).optional(),
});

type MapSearchInput = z.infer<typeof MapSearchInputSchema>;

// ============================================================================
// Auth Helper
// ============================================================================

async function requireAuthenticatedUser() {
  return authorizeModuleSession(await auth(), 'maps');
}

// ============================================================================
// Data Layer Adapter
// ============================================================================

function toDataLayerFilters(input?: MapSearchInput): MapFilters {
  return {
    ...(input?.filters?.mapType ? { mapType: input.filters.mapType } : {}),
    ...(input?.filters?.status ? { status: input.filters.status } : {}),
    ...(input?.filters?.includeSold !== undefined
      ? { includeSold: input.filters.includeSold }
      : {}),
    ...(input?.filters?.material ? { material: input.filters.material } : {}),
    ...(input?.filters?.region ? { region: input.filters.region } : {}),
    ...(input?.filters?.country ? { country: input.filters.country } : {}),
    ...(input?.filters?.province ? { province: input.filters.province } : {}),
    ...(input?.filters?.city ? { city: input.filters.city } : {}),
    ...(input?.filters?.search ? { search: input.filters.search } : {}),
    ...(input?.take !== undefined ? { limit: input.take } : {}),
    ...(input?.skip !== undefined ? { offset: input.skip } : {}),
    ...(input?.sortBy ? { sortBy: input.sortBy } : {}),
    ...(input?.sortOrder ? { sortOrder: input.sortOrder } : {}),
  };
}

// ============================================================================
// Server Actions
// ============================================================================

/**
 * Get maps with optional filtering, sorting, and pagination
 */
export async function getMapsAction(
  input?: MapSearchInput
): Promise<ActionResult<{ maps: MapDTO[]; total: number; hasMore: boolean }>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    // Validate input
    let validatedInput = input;
    if (input) {
      const parseResult = MapSearchInputSchema.safeParse(input);
      if (!parseResult.success) {
        return validationErrorResult(
          'Invalid search parameters',
          zodFieldErrors(parseResult.error)
        );
      }
      validatedInput = parseResult.data;
    }

    const filters = toDataLayerFilters(validatedInput);
    const [mapsList, total] = await Promise.all([getMaps(filters), countMaps(filters)]);

    const hasMore = (filters.offset ?? 0) + mapsList.length < total;

    return {
      success: true,
      data: {
        maps: mapsList,
        total,
        hasMore,
      },
    };
  } catch (error) {
    console.error('[Server Action] getMapsAction error:', error);
    return internalErrorResult('Failed to retrieve maps');
  }
}

/**
 * Get a single map by ID
 */
export async function getMapAction(id: string): Promise<ActionResult<MapDTO>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = mapIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('Invalid map ID');
    }

    const map = await getMapById(parsedId.data);

    if (!map) {
      return notFoundErrorResult('Map not found');
    }

    return {
      success: true,
      data: map,
    };
  } catch (error) {
    console.error('[Server Action] getMapAction error:', error);
    return internalErrorResult('Failed to retrieve map');
  }
}

/**
 * Create a new map
 */
export async function createMapAction(input: CreateMapInput): Promise<ActionResult<MapDTO>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    // Validate input
    const parseResult = CreateMapInputSchema.safeParse(sanitizeApiInput(input));
    if (!parseResult.success) {
      return validationErrorResult('Invalid map data', zodFieldErrors(parseResult.error));
    }

    const validatedData = parseResult.data;

    // The schema coerces date strings, so pass validated data straight through.
    const map = await createMap(validatedData);

    return {
      success: true,
      data: map,
    };
  } catch (error) {
    console.error('[Server Action] createMapAction error:', error);
    return internalErrorResult('Failed to create map');
  }
}

/**
 * Update an existing map
 */
export async function updateMapAction(input: UpdateMapInput): Promise<ActionResult<MapDTO>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    // Validate input
    const parseResult = UpdateMapInputSchema.safeParse(sanitizeApiInput(input));
    if (!parseResult.success) {
      return validationErrorResult('Invalid map data', zodFieldErrors(parseResult.error));
    }

    const validatedData = parseResult.data;

    // The schema coerces date strings; pass validated data straight through so
    // untouched optional fields stay undefined (not cleared) on partial updates.
    const map = await updateMap(validatedData);

    return {
      success: true,
      data: map,
    };
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('Map not found');
    }
    return internalErrorResult('Failed to update map');
  }
}

/**
 * Delete a map
 */
export async function deleteMapAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = mapIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('Invalid map ID');
    }

    const deleted = await deleteMapData(parsedId.data);

    if (!deleted) {
      return notFoundErrorResult('Map not found');
    }

    return {
      success: true,
      data: { id: parsedId.data },
    };
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('Map not found');
    }
    return internalErrorResult('Failed to delete map');
  }
}
