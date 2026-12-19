'use server';

import { z } from 'zod';

import type { CardSettings, GetCardsActionInput, GetCardsActionResult } from './cards.types';
import { auth } from '@/auth';
import { ModuleAccessError, requireModuleAccess } from '@/lib/module-access';
import {
  deleteCard as deleteCardData,
  getCardById,
  getCards as getCardsData,
  getCardSettings as getCardSettingsData,
  getCardStats as getCardStatsData,
  getMonthlyBuySellData as getMonthlyBuySellDataData,
  getRecentActivity as getRecentActivityData,
  saveCard as saveCardData,
  updateCard as updateCardData,
  updateCardSettings as updateCardSettingsData,
  type CardListInput,
  type CardSettingsData,
  type ActivityItem,
  type MonthlyBuySellData,
  type CardStats,
} from '@/lib/data/cards';
import type { CardItem } from '@/modules/cards/schema';
import { RecordNotFoundError } from '@/lib/data/errors';
import {
  forbiddenErrorResult,
  internalErrorResult,
  notFoundErrorResult,
  unauthorizedErrorResult,
  validationErrorResult,
  zodFieldErrors,
  type ActionResult,
} from '@/lib/api/action-result';
import { apiLogger } from '@/lib/logger';
import { sanitizeApiInput } from '@/lib/sanitization';
import { attachmentImagesSchema, imageReferenceSchema } from '@/lib/validations/image';

const ALLOWED_AZURE_OPENAI_HOST_SUFFIXES = [
  '.openai.azure.com',
  '.cognitiveservices.azure.com',
  '.services.ai.azure.com',
] as const;

function isAllowedAzureOpenAIEndpoint(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    return ALLOWED_AZURE_OPENAI_HOST_SUFFIXES.some(
      suffix => hostname.endsWith(suffix) && hostname.length > suffix.length
    );
  } catch {
    return false;
  }
}

const updateCardSettingsSchema = z.object({
  azureOpenAIApiKey: z.string().optional(),
  azureOpenAIEndpoint: z
    .url('Invalid Azure OpenAI endpoint URL')
    .refine(
      isAllowedAzureOpenAIEndpoint,
      'Azure OpenAI endpoint must be an HTTPS Azure AI/OpenAI URL'
    )
    .optional()
    .or(z.literal('')),
  azureOpenAIDeployment: z
    .string()
    .regex(/^[A-Za-z0-9._-]{1,128}$/, 'Invalid Azure OpenAI deployment name')
    .optional()
    .or(z.literal('')),
  ebayAppId: z.string().optional(),
  ebayCertId: z.string().optional(),
  ebayDevId: z.string().optional(),
  rapidApiKey: z.string().optional(),
  tavilyApiKey: z.string().optional(),
});

const getCardsSchema = z.object({
  search: z.string().optional(),
  filter: z
    .object({
      sport: z.enum(['BASKETBALL', 'SOCCER', 'OTHER']).optional(),
      gradingCompany: z.enum(['UNGRADED', 'PSA', 'BGS', 'SGC', 'CGC']).optional(),
      status: z.enum(['COLLECTION', 'FOR_SALE', 'SOLD', 'GRADING', 'DISPLAY']).optional(),
    })
    .optional(),
  includeSold: z.boolean().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(1000).optional(),
});

const cardIdSchema = z.uuid('Invalid card ID');

const optionalImageReferenceSchema = z
  .union([imageReferenceSchema, z.literal('')])
  .optional()
  .nullable()
  .transform(value => (value === '' ? null : value));

function optionalNullableNumber<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    value => (value === '' || value === null || value === undefined ? null : value),
    schema.nullable().optional()
  );
}

const cardInputSchema = z.object({
  id: cardIdSchema.optional(),
  playerName: z.string().min(1, 'Player name is required'),
  sport: z.enum(['BASKETBALL', 'SOCCER', 'OTHER']),
  team: z.string().optional().nullable(),
  position: z.string().optional().nullable(),
  year: z.coerce.number().int().min(1900).max(2100),
  brand: z.string().min(1, 'Brand is required'),
  series: z.string().optional().nullable(),
  cardNumber: z.string().optional().nullable(),
  gradingCompany: z.enum(['UNGRADED', 'PSA', 'BGS', 'SGC', 'CGC']).optional().nullable(),
  grade: optionalNullableNumber(z.coerce.number().min(0).max(10)),
  certificationNumber: z.string().optional().nullable(),
  purchasePrice: optionalNullableNumber(z.coerce.number().min(0)),
  purchaseDate: z.string().optional().nullable(),
  currentValue: optionalNullableNumber(z.coerce.number().min(0)),
  estimatedValue: optionalNullableNumber(z.coerce.number().min(0)),
  soldPrice: optionalNullableNumber(z.coerce.number().min(0)),
  soldDate: z.string().optional().nullable(),
  valuationDate: z.string().optional().nullable(),
  valuationConfidence: z.string().optional().nullable(),
  valuationSources: z.array(z.string()).optional().nullable(),
  isAutographed: z.boolean().optional().nullable(),
  hasMemorabilia: z.boolean().optional().nullable(),
  memorabiliaType: z.string().optional().nullable(),
  parallel: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  status: z.enum(['COLLECTION', 'FOR_SALE', 'SOLD', 'GRADING', 'DISPLAY']).optional().nullable(),
  location: z.string().optional().nullable(),
  storageType: z.string().optional().nullable(),
  condition: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  mainImage: optionalImageReferenceSchema,
  frontImage: optionalImageReferenceSchema,
  backImage: optionalImageReferenceSchema,
  attachmentImages: attachmentImagesSchema.optional().nullable(),
});

const updateCardInputSchema = cardInputSchema.partial().extend({
  id: cardIdSchema,
});

type AuthCheckResult =
  | { ok: true; session: Awaited<ReturnType<typeof auth>> & { user: { id: string } } }
  | { ok: false; result: ActionResult<never> };

async function requireAdmin(): Promise<AuthCheckResult> {
  const session = await auth();

  if (!session?.user?.id) {
    return { ok: false, result: unauthorizedErrorResult('Unauthorized') };
  }

  if (session.user.role !== 'admin') {
    return { ok: false, result: forbiddenErrorResult('Requires admin privileges') };
  }

  try {
    const authorized = requireModuleAccess(session, 'cards');
    return { ok: true, session: authorized };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return { ok: false, result: forbiddenErrorResult(error.message) };
    }
    throw error;
  }
}

async function requireAuthenticatedUser(): Promise<AuthCheckResult> {
  const session = await auth();

  if (!session?.user?.id) {
    return { ok: false, result: unauthorizedErrorResult('Unauthorized') };
  }

  try {
    const authorized = requireModuleAccess(session, 'cards');
    return { ok: true, session: authorized };
  } catch (error) {
    if (error instanceof ModuleAccessError) {
      return { ok: false, result: forbiddenErrorResult(error.message) };
    }
    throw error;
  }
}

function maskCardSettings(settings: CardSettingsData): CardSettings {
  return {
    azureOpenAIApiKey: settings.azureOpenAIApiKey ? '********' : '',
    azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
    azureOpenAIDeployment: settings.azureOpenAIDeployment,
    ebayAppId: settings.ebayAppId,
    ebayCertId: settings.ebayCertId ? '********' : '',
    ebayDevId: settings.ebayDevId,
    rapidApiKey: settings.rapidApiKey ? '********' : '',
    tavilyApiKey: settings.tavilyApiKey ? '********' : '',
  };
}

async function readMaskedCardSettings(): Promise<CardSettings> {
  return maskCardSettings(await getCardSettingsData());
}

export async function getCardSettingsAction(): Promise<ActionResult<CardSettings>> {
  try {
    const authResult = await requireAdmin();

    if (!authResult.ok) {
      return authResult.result;
    }

    return {
      success: true,
      data: await readMaskedCardSettings(),
    };
  } catch (error) {
    apiLogger.error('Failed to fetch card settings', { error });
    return internalErrorResult('Failed to fetch card settings');
  }
}

export async function updateCardSettingsAction(
  input: unknown
): Promise<ActionResult<CardSettings>> {
  try {
    const authResult = await requireAdmin();

    if (!authResult.ok) {
      return authResult.result;
    }

    const validationResult = updateCardSettingsSchema.safeParse(input);

    if (!validationResult.success) {
      return validationErrorResult('Validation failed', zodFieldErrors(validationResult.error));
    }

    const data = validationResult.data;

    const currentSettings = await getCardSettingsData();
    const updatedSettings = await updateCardSettingsData({
      azureOpenAIApiKey:
        data.azureOpenAIApiKey !== undefined && data.azureOpenAIApiKey !== '********'
          ? data.azureOpenAIApiKey
          : currentSettings.azureOpenAIApiKey,
      azureOpenAIEndpoint: data.azureOpenAIEndpoint ?? currentSettings.azureOpenAIEndpoint,
      azureOpenAIDeployment: data.azureOpenAIDeployment ?? currentSettings.azureOpenAIDeployment,
      ebayAppId: data.ebayAppId ?? currentSettings.ebayAppId,
      ebayCertId:
        data.ebayCertId !== undefined && data.ebayCertId !== '********'
          ? data.ebayCertId
          : currentSettings.ebayCertId,
      ebayDevId: data.ebayDevId ?? currentSettings.ebayDevId,
      rapidApiKey:
        data.rapidApiKey !== undefined && data.rapidApiKey !== '********'
          ? data.rapidApiKey
          : currentSettings.rapidApiKey,
      tavilyApiKey:
        data.tavilyApiKey !== undefined && data.tavilyApiKey !== '********'
          ? data.tavilyApiKey
          : currentSettings.tavilyApiKey,
    });

    return {
      success: true,
      data: maskCardSettings(updatedSettings),
    };
  } catch (error) {
    apiLogger.error('Failed to update card settings', { error });
    return internalErrorResult('Failed to update card settings');
  }
}

export async function getCardsAction(
  input: GetCardsActionInput = {}
): Promise<ActionResult<GetCardsActionResult>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const validationResult = getCardsSchema.safeParse(input);

    if (!validationResult.success) {
      return validationErrorResult('Validation failed', zodFieldErrors(validationResult.error));
    }

    const data = await getCardsData(validationResult.data as CardListInput);

    return {
      success: true,
      data,
    };
  } catch (error) {
    apiLogger.error('Failed to fetch cards', { error });
    return internalErrorResult('Failed to fetch cards');
  }
}

export async function getCardAction(id: string): Promise<ActionResult<CardItem | null>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = cardIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('Validation failed', { id: ['Invalid card ID'] });
    }

    const card = await getCardById(parsedId.data);

    return {
      success: true,
      data: card,
    };
  } catch (error) {
    apiLogger.error('Failed to fetch card', { error, id });
    return internalErrorResult('Failed to fetch card');
  }
}

export async function saveCardAction(data: unknown): Promise<ActionResult<{ card: CardItem }>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const sanitizedInput =
      data && typeof data === 'object' && !Array.isArray(data)
        ? sanitizeApiInput(data as Record<string, unknown>)
        : data;
    const validationResult = cardInputSchema.safeParse(sanitizedInput);

    if (!validationResult.success) {
      return validationErrorResult('Validation failed', zodFieldErrors(validationResult.error));
    }

    const card = await saveCardData({
      ...validationResult.data,
      ...(validationResult.data.id ? {} : { userId: authResult.session.user.id }),
    });

    return {
      success: true,
      data: { card },
    };
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('Card not found');
    }
    apiLogger.error('Failed to save card', { error });
    return internalErrorResult('Failed to save card');
  }
}

export async function updateCardAction(data: unknown): Promise<ActionResult<{ card: CardItem }>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const sanitizedInput =
      data && typeof data === 'object' && !Array.isArray(data)
        ? sanitizeApiInput(data as Record<string, unknown>)
        : data;
    const validationResult = updateCardInputSchema.safeParse(sanitizedInput);

    if (!validationResult.success) {
      return validationErrorResult('Validation failed', zodFieldErrors(validationResult.error));
    }

    const { id, ...updateData } = validationResult.data;
    const card = await updateCardData(id, updateData);

    return {
      success: true,
      data: { card },
    };
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('Card not found');
    }
    apiLogger.error('Failed to update card', { error });
    return internalErrorResult('Failed to update card');
  }
}

export async function deleteCardAction(id: string): Promise<ActionResult<{ success: true }>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const parsedId = cardIdSchema.safeParse(id);
    if (!parsedId.success) {
      return validationErrorResult('Validation failed', { id: ['Invalid card ID'] });
    }

    const deleted = await deleteCardData(parsedId.data);

    if (!deleted) {
      return notFoundErrorResult('Card not found');
    }

    return {
      success: true,
      data: { success: true },
    };
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return notFoundErrorResult('Card not found');
    }
    apiLogger.error('Failed to delete card', { error, id });
    return internalErrorResult('Failed to delete card');
  }
}

export async function getCardStatsAction(): Promise<ActionResult<CardStats>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    return {
      success: true,
      data: await getCardStatsData(),
    };
  } catch (error) {
    apiLogger.error('Failed to fetch card stats', { error });
    return internalErrorResult('Failed to fetch card stats');
  }
}

export async function getMonthlyBuySellDataAction(
  limit?: number
): Promise<ActionResult<MonthlyBuySellData[]>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    const data = await getMonthlyBuySellDataData();

    return {
      success: true,
      data: typeof limit === 'number' ? data.slice(0, limit) : data,
    };
  } catch (error) {
    apiLogger.error('Failed to fetch monthly card data', { error });
    return internalErrorResult('Failed to fetch monthly card data');
  }
}

export async function getRecentActivityAction(limit = 10): Promise<ActionResult<ActivityItem[]>> {
  try {
    const authResult = await requireAuthenticatedUser();

    if (!authResult.ok) {
      return authResult.result;
    }

    return {
      success: true,
      data: await getRecentActivityData(limit),
    };
  } catch (error) {
    apiLogger.error('Failed to fetch recent activity', { error });
    return internalErrorResult('Failed to fetch recent activity');
  }
}
