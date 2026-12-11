/**
 * Universal Image Upload & Module Attachment API
 *
 * Supports all registered inventory modules (`quilts`, `cards`, `paddles`,
 * `antiques`, `maps`, `spirits`) as well as standalone image upload.
 *
 * - POST /api/upload
 *   - Accepts `multipart/form-data` (`file` / `files`, optional `module`, `itemId`, `slot`)
 *   - Accepts `application/json` (`{ base64Data, mimeType?, fileName? }` or `{ images: [...] }`,
 *     with optional `module`, `itemId`, `slot`)
 *   - Authenticates via Better Auth web session OR Agent API Bearer token
 * - DELETE /api/upload?module=<module>&itemId=<id>&slot=main|attachment[&imageIndex=<n>]
 *   - Removes mainImage or an attachmentImages entry from any registered module record
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';

import type { Session } from '@/auth';
import { hasAgentScope, requireAgent, type AgentIdentity, type AgentScope } from '@/lib/agent/auth';
import { zodFieldErrors } from '@/lib/api/action-result';
import {
  createBadRequestResponse,
  createCreatedResponse,
  createForbiddenResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
  createRateLimitResponse,
  createSuccessResponse,
  createValidationErrorResponse,
} from '@/lib/api/response';
import { requireApiSession } from '@/lib/api/route-auth';
import { getAntiqueById, updateAntique } from '@/lib/data/antiques';
import { getCardById, updateCard } from '@/lib/data/cards';
import { RecordNotFoundError } from '@/lib/data/errors';
import { getMapById, updateMap } from '@/lib/data/maps';
import { getPaddleById, updatePaddle } from '@/lib/data/paddles';
import { getQuiltById, saveQuilt } from '@/lib/data/quilts';
import { getSpiritById, updateSpirit } from '@/lib/data/spirits';
import {
  MAX_UPLOAD_IMAGES_PER_REQUEST,
  processBase64Image,
  processImageBuffer,
  type UploadedImageAsset,
} from '@/lib/image-upload';
import { hasModuleAccess } from '@/lib/module-access';
import { rateLimiters } from '@/lib/rate-limit';
import { MAX_ATTACHMENT_IMAGES, MAX_STORED_IMAGE_BYTES } from '@/lib/validations/image';
import { isRegisteredModuleId, MODULE_IDS, type RegisteredModuleId } from '@/modules/module-ids';

type UploadSlot = 'main' | 'attachment';

const slotSchema = z.enum(['main', 'attachment']);

const jsonImageItemSchema = z.object({
  base64Data: z.string().min(1, '图片数据不能为空'),
  mimeType: z.string().optional(),
  fileName: z.string().optional(),
});

const jsonUploadSchema = z
  .object({
    base64Data: z.string().min(1, '图片数据不能为空').optional(),
    mimeType: z.string().optional(),
    fileName: z.string().optional(),
    images: z
      .array(jsonImageItemSchema)
      .min(1, '至少需要上传一张图片')
      .max(MAX_UPLOAD_IMAGES_PER_REQUEST, `单次最多上传 ${MAX_UPLOAD_IMAGES_PER_REQUEST} 张图片`)
      .optional(),
    module: z.string().trim().optional(),
    itemId: z.string().trim().min(1).optional(),
    slot: slotSchema.optional(),
  })
  .refine(data => Boolean(data.base64Data || (data.images && data.images.length > 0)), {
    message: '请提供 base64Data 或 images 参数',
  });

const deleteQuerySchema = z
  .object({
    module: z.string().trim().min(1, 'module 参数是必须的'),
    itemId: z.string().trim().min(1, 'itemId 参数是必须的'),
    slot: slotSchema,
    imageIndex: z.coerce.number().int().min(0, 'imageIndex 必须是非负整数').optional(),
  })
  .refine(data => data.slot === 'main' || data.imageIndex !== undefined, {
    message: '删除附图时必须提供 imageIndex 参数',
    path: ['imageIndex'],
  });

interface ModuleImagesSnapshot {
  mainImage: string | null;
  attachmentImages: string[];
}

interface ModuleImageAdapter {
  label: string;
  getImages(id: string): Promise<ModuleImagesSnapshot | null>;
  setImages(
    id: string,
    patch: { mainImage?: string | null; attachmentImages?: string[] }
  ): Promise<ModuleImagesSnapshot>;
}

function toSnapshot(record: {
  mainImage?: string | null;
  attachmentImages?: string[] | null;
}): ModuleImagesSnapshot {
  return {
    mainImage: record.mainImage ?? null,
    attachmentImages: Array.isArray(record.attachmentImages) ? [...record.attachmentImages] : [],
  };
}

const moduleImageAdapters: Record<RegisteredModuleId, ModuleImageAdapter> = {
  quilts: {
    label: '被子',
    async getImages(id) {
      const item = await getQuiltById(id);
      return item ? toSnapshot(item) : null;
    },
    async setImages(id, patch) {
      const updated = await saveQuilt({
        id,
        ...(patch.mainImage !== undefined ? { mainImage: patch.mainImage } : {}),
        ...(patch.attachmentImages !== undefined
          ? { attachmentImages: patch.attachmentImages }
          : {}),
      });
      return toSnapshot(updated.quilt);
    },
  },
  cards: {
    label: '球星卡',
    async getImages(id) {
      const item = await getCardById(id);
      return item ? toSnapshot(item) : null;
    },
    async setImages(id, patch) {
      const updated = await updateCard(id, {
        ...(patch.mainImage !== undefined ? { mainImage: patch.mainImage } : {}),
        ...(patch.attachmentImages !== undefined
          ? { attachmentImages: patch.attachmentImages }
          : {}),
      });
      return toSnapshot(updated);
    },
  },
  paddles: {
    label: '乒乓球底板',
    async getImages(id) {
      const item = await getPaddleById(id);
      return item ? toSnapshot(item) : null;
    },
    async setImages(id, patch) {
      const updated = await updatePaddle(id, {
        ...(patch.mainImage !== undefined ? { mainImage: patch.mainImage } : {}),
        ...(patch.attachmentImages !== undefined
          ? { attachmentImages: patch.attachmentImages }
          : {}),
      });
      return toSnapshot(updated);
    },
  },
  antiques: {
    label: '文玩',
    async getImages(id) {
      const item = await getAntiqueById(id);
      return item ? toSnapshot(item) : null;
    },
    async setImages(id, patch) {
      const updated = await updateAntique({
        id,
        ...(patch.mainImage !== undefined ? { mainImage: patch.mainImage } : {}),
        ...(patch.attachmentImages !== undefined
          ? { attachmentImages: patch.attachmentImages }
          : {}),
      });
      return toSnapshot(updated);
    },
  },
  maps: {
    label: '地图',
    async getImages(id) {
      const item = await getMapById(id);
      return item ? toSnapshot(item) : null;
    },
    async setImages(id, patch) {
      const updated = await updateMap({
        id,
        ...(patch.mainImage !== undefined ? { mainImage: patch.mainImage } : {}),
        ...(patch.attachmentImages !== undefined
          ? { attachmentImages: patch.attachmentImages }
          : {}),
      });
      return toSnapshot(updated);
    },
  },
  spirits: {
    label: '藏酒',
    async getImages(id) {
      const item = await getSpiritById(id);
      return item ? toSnapshot(item) : null;
    },
    async setImages(id, patch) {
      const updated = await updateSpirit(id, {
        ...(patch.mainImage !== undefined ? { mainImage: patch.mainImage } : {}),
        ...(patch.attachmentImages !== undefined
          ? { attachmentImages: patch.attachmentImages }
          : {}),
      });
      return toSnapshot(updated);
    },
  },
};

type UploadPrincipal =
  | { kind: 'session'; actorId: string; session: Session }
  | { kind: 'agent'; actorId: string; agent: AgentIdentity };

/**
 * Authenticate the caller BEFORE reading/parsing any request body so
 * unauthenticated requests cannot force multipart or JSON allocation.
 */
async function authenticateCaller(
  request: NextRequest
): Promise<{ ok: true; principal: UploadPrincipal } | { ok: false; response: Response }> {
  const authorization = request.headers.get('authorization');

  if (authorization && /^Bearer\s+/i.test(authorization)) {
    const agentAuth = await requireAgent(request, 'read:settings');
    if (!agentAuth.ok) {
      return { ok: false, response: agentAuth.response };
    }
    return {
      ok: true,
      principal: { kind: 'agent', actorId: agentAuth.agent.userId, agent: agentAuth.agent },
    };
  }

  const sessionAuth = await requireApiSession();
  if (!sessionAuth.ok) {
    return { ok: false, response: sessionAuth.response };
  }

  return {
    ok: true,
    principal: {
      kind: 'session',
      actorId: sessionAuth.session.user.id,
      session: sessionAuth.session,
    },
  };
}

function authorizeModuleWrite(principal: UploadPrincipal, targetModule: RegisteredModuleId) {
  if (principal.kind === 'agent') {
    const requiredScope: AgentScope = `write:${targetModule}`;
    if (!hasAgentScope(principal.agent, requiredScope)) {
      return createForbiddenResponse(`Missing agent scope: ${requiredScope}`);
    }
    return null;
  }

  if (!hasModuleAccess(principal.session, targetModule)) {
    return createForbiddenResponse();
  }

  return null;
}

async function applyUploadRateLimit(actorId: string) {
  const rateLimit = await rateLimiters.upload.checkKey(`upload:${actorId}`);
  if (!rateLimit.allowed) {
    const response = createRateLimitResponse('上传请求过于频繁，请稍后重试');
    response.headers.set('X-RateLimit-Remaining', '0');
    response.headers.set('X-RateLimit-Reset', new Date(rateLimit.resetTime).toISOString());
    if (rateLimit.retryAfter !== undefined) {
      response.headers.set('Retry-After', String(rateLimit.retryAfter));
    }
    return { allowed: false as const, response };
  }
  return { allowed: true as const, rateLimit };
}

function attachRateLimitHeaders(
  response: Response,
  rateLimit: { remaining: number; resetTime: number }
) {
  response.headers.set('X-RateLimit-Remaining', String(rateLimit.remaining));
  response.headers.set('X-RateLimit-Reset', new Date(rateLimit.resetTime).toISOString());
  return response;
}

function validateAttachTarget(
  moduleRaw?: string,
  itemIdRaw?: string,
  slotRaw?: string
):
  | {
      ok: true;
      target: { module: RegisteredModuleId; itemId: string; slot: UploadSlot } | null;
    }
  | { ok: false; response: Response } {
  const moduleValue = moduleRaw?.trim() || undefined;
  const itemIdValue = itemIdRaw?.trim() || undefined;
  const slotValue = slotRaw?.trim() || undefined;

  if (!moduleValue && !itemIdValue) {
    return { ok: true, target: null };
  }

  if (!moduleValue || !itemIdValue) {
    return {
      ok: false,
      response: createValidationErrorResponse('挂载目标参数不完整', {
        module: !moduleValue ? ['提供 itemId 时必须同时提供 module'] : [],
        itemId: !itemIdValue ? ['提供 module 时必须同时提供 itemId'] : [],
      }),
    };
  }

  if (!isRegisteredModuleId(moduleValue)) {
    return {
      ok: false,
      response: createValidationErrorResponse('不支持的模块标识', {
        module: [`module 必须是以下之一: ${MODULE_IDS.join(', ')}`],
      }),
    };
  }

  const parsedSlot = slotValue
    ? slotSchema.safeParse(slotValue)
    : { success: true as const, data: 'main' as const };
  if (!parsedSlot.success) {
    return {
      ok: false,
      response: createValidationErrorResponse('无效的图片槽位参数', {
        slot: ['slot 必须是 main 或 attachment'],
      }),
    };
  }

  return {
    ok: true,
    target: {
      module: moduleValue,
      itemId: itemIdValue,
      slot: parsedSlot.data,
    },
  };
}

function isUploadedFile(entry: FormDataEntryValue): entry is File {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    typeof (entry as Blob).arrayBuffer === 'function' &&
    typeof (entry as Blob).size === 'number'
  );
}

/**
 * POST /api/upload
 *
 * Upload one or more images via `multipart/form-data` or `application/json`,
 * returning canonical Data URLs and optionally attaching them directly to any
 * registered module record (`quilts`, `cards`, `paddles`, `antiques`, `maps`, `spirits`).
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate and rate-limit BEFORE reading/parsing any request body
    const authResult = await authenticateCaller(request);
    if (!authResult.ok) return authResult.response;

    const rateLimitCheck = await applyUploadRateLimit(authResult.principal.actorId);
    if (!rateLimitCheck.allowed) return rateLimitCheck.response;

    const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
    const isMultipart = contentType.includes('multipart/form-data');

    let targetResult: ReturnType<typeof validateAttachTarget>;
    let uploadedImages: UploadedImageAsset[] = [];

    if (isMultipart) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return attachRateLimitHeaders(
          createBadRequestResponse('无效的 multipart/form-data 请求体'),
          rateLimitCheck.rateLimit
        );
      }

      const moduleField = formData.get('module');
      const itemIdField = formData.get('itemId');
      const slotField = formData.get('slot');

      targetResult = validateAttachTarget(
        typeof moduleField === 'string' ? moduleField : undefined,
        typeof itemIdField === 'string' ? itemIdField : undefined,
        typeof slotField === 'string' ? slotField : undefined
      );
      if (!targetResult.ok) {
        return attachRateLimitHeaders(targetResult.response, rateLimitCheck.rateLimit);
      }

      if (targetResult.target) {
        const forbidden = authorizeModuleWrite(authResult.principal, targetResult.target.module);
        if (forbidden) return attachRateLimitHeaders(forbidden, rateLimitCheck.rateLimit);
      }

      const fileEntries = [...formData.getAll('file'), ...formData.getAll('files')].filter(
        isUploadedFile
      );

      if (fileEntries.length === 0) {
        return attachRateLimitHeaders(
          createValidationErrorResponse('缺少上传图片文件', {
            file: ['请通过 file 或 files 字段上传至少一张图片'],
          }),
          rateLimitCheck.rateLimit
        );
      }

      if (fileEntries.length > MAX_UPLOAD_IMAGES_PER_REQUEST) {
        return attachRateLimitHeaders(
          createValidationErrorResponse('上传图片数量超出限制', {
            files: [`单次最多上传 ${MAX_UPLOAD_IMAGES_PER_REQUEST} 张图片`],
          }),
          rateLimitCheck.rateLimit
        );
      }

      if (targetResult.target?.slot === 'main' && fileEntries.length > 1) {
        return attachRateLimitHeaders(
          createValidationErrorResponse('主图仅允许上传单张图片', {
            slot: ['slot=main 仅支持单张图片，多张请使用 slot=attachment'],
          }),
          rateLimitCheck.rateLimit
        );
      }

      for (const [index, file] of fileEntries.entries()) {
        if (file.size === 0) {
          return attachRateLimitHeaders(
            createValidationErrorResponse('图片数据不能为空', {
              [`files.${index}`]: ['上传的文件为空'],
            }),
            rateLimitCheck.rateLimit
          );
        }
        if (file.size > MAX_STORED_IMAGE_BYTES) {
          return attachRateLimitHeaders(
            createValidationErrorResponse('图片大小超过限制', {
              [`files.${index}`]: [
                `图片大小超过限制（最大 ${Math.round(MAX_STORED_IMAGE_BYTES / 1024)}KB）`,
              ],
            }),
            rateLimitCheck.rateLimit
          );
        }

        const bytes = new Uint8Array(await file.arrayBuffer());
        const processed = processImageBuffer(bytes, {
          declaredMimeType: file.type || null,
          fileName: file.name || null,
        });
        if (!processed.ok) {
          return attachRateLimitHeaders(
            createValidationErrorResponse('图片校验失败', {
              [`files.${index}`]: [processed.message],
            }),
            rateLimitCheck.rateLimit
          );
        }
        uploadedImages.push(processed.image);
      }

      return await finalizeUploadResponse(
        uploadedImages,
        targetResult.target,
        rateLimitCheck.rateLimit
      );
    }

    // JSON upload path
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return attachRateLimitHeaders(
        createBadRequestResponse('Request body must be valid JSON or multipart/form-data'),
        rateLimitCheck.rateLimit
      );
    }

    const parsedBody = jsonUploadSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return attachRateLimitHeaders(
        createValidationErrorResponse('图片上传参数校验失败', zodFieldErrors(parsedBody.error)),
        rateLimitCheck.rateLimit
      );
    }

    const { base64Data, mimeType, fileName, images, module, itemId, slot } = parsedBody.data;
    targetResult = validateAttachTarget(module, itemId, slot);
    if (!targetResult.ok) {
      return attachRateLimitHeaders(targetResult.response, rateLimitCheck.rateLimit);
    }

    if (targetResult.target) {
      const forbidden = authorizeModuleWrite(authResult.principal, targetResult.target.module);
      if (forbidden) return attachRateLimitHeaders(forbidden, rateLimitCheck.rateLimit);
    }

    const rawItems =
      images && images.length > 0 ? images : base64Data ? [{ base64Data, mimeType, fileName }] : [];

    if (targetResult.target?.slot === 'main' && rawItems.length > 1) {
      return attachRateLimitHeaders(
        createValidationErrorResponse('主图仅允许上传单张图片', {
          slot: ['slot=main 仅支持单张图片，多张请使用 slot=attachment'],
        }),
        rateLimitCheck.rateLimit
      );
    }

    uploadedImages = [];
    for (const [index, item] of rawItems.entries()) {
      const processed = processBase64Image(item);
      if (!processed.ok) {
        return attachRateLimitHeaders(
          createValidationErrorResponse('图片校验失败', {
            [`images.${index}`]: [processed.message],
          }),
          rateLimitCheck.rateLimit
        );
      }
      uploadedImages.push(processed.image);
    }

    return await finalizeUploadResponse(
      uploadedImages,
      targetResult.target,
      rateLimitCheck.rateLimit
    );
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return createNotFoundResponse(error.resource);
    }
    return createInternalErrorResponse('图片上传失败', error);
  }
}

async function finalizeUploadResponse(
  uploadedImages: UploadedImageAsset[],
  target: { module: RegisteredModuleId; itemId: string; slot: UploadSlot } | null,
  rateLimit: { remaining: number; resetTime: number }
) {
  const primary = uploadedImages[0];

  if (!target) {
    return attachRateLimitHeaders(
      createCreatedResponse({
        url: primary.url,
        mimeType: primary.mimeType,
        sizeBytes: primary.sizeBytes,
        ...(primary.fileName ? { fileName: primary.fileName } : {}),
        images: uploadedImages,
      }),
      rateLimit
    );
  }

  const adapter = moduleImageAdapters[target.module];
  const existing = await adapter.getImages(target.itemId);
  if (!existing) {
    return attachRateLimitHeaders(createNotFoundResponse(adapter.label), rateLimit);
  }

  let nextSnapshot: ModuleImagesSnapshot;

  if (target.slot === 'main') {
    nextSnapshot = await adapter.setImages(target.itemId, { mainImage: primary.url });
  } else {
    const combined = [...existing.attachmentImages, ...uploadedImages.map(img => img.url)];
    if (combined.length > MAX_ATTACHMENT_IMAGES) {
      return attachRateLimitHeaders(
        createValidationErrorResponse('附图数量超过上限', {
          attachmentImages: [
            `最多允许 ${MAX_ATTACHMENT_IMAGES} 张附图（当前已有 ${existing.attachmentImages.length} 张，本次上传 ${uploadedImages.length} 张）`,
          ],
        }),
        rateLimit
      );
    }
    nextSnapshot = await adapter.setImages(target.itemId, { attachmentImages: combined });
  }

  return attachRateLimitHeaders(
    createCreatedResponse({
      url: primary.url,
      mimeType: primary.mimeType,
      sizeBytes: primary.sizeBytes,
      ...(primary.fileName ? { fileName: primary.fileName } : {}),
      images: uploadedImages,
      attached: {
        module: target.module,
        itemId: target.itemId,
        slot: target.slot,
        mainImage: nextSnapshot.mainImage,
        attachmentImages: nextSnapshot.attachmentImages,
      },
    }),
    rateLimit
  );
}

/**
 * DELETE /api/upload
 *
 * Remove a main image or an attachment image by index from any registered module record.
 */
export async function DELETE(request: NextRequest) {
  try {
    const authResult = await authenticateCaller(request);
    if (!authResult.ok) return authResult.response;

    const rateLimitCheck = await applyUploadRateLimit(authResult.principal.actorId);
    if (!rateLimitCheck.allowed) return rateLimitCheck.response;

    const { searchParams } = new URL(request.url);
    const parsedQuery = deleteQuerySchema.safeParse({
      module: searchParams.get('module') ?? '',
      itemId: searchParams.get('itemId') ?? '',
      slot: searchParams.get('slot') ?? undefined,
      imageIndex: searchParams.get('imageIndex') ?? undefined,
    });

    if (!parsedQuery.success) {
      return attachRateLimitHeaders(
        createValidationErrorResponse('图片删除参数校验失败', zodFieldErrors(parsedQuery.error)),
        rateLimitCheck.rateLimit
      );
    }

    const { module: moduleRaw, itemId, slot, imageIndex } = parsedQuery.data;
    if (!isRegisteredModuleId(moduleRaw)) {
      return attachRateLimitHeaders(
        createValidationErrorResponse('不支持的模块标识', {
          module: [`module 必须是以下之一: ${MODULE_IDS.join(', ')}`],
        }),
        rateLimitCheck.rateLimit
      );
    }

    const forbidden = authorizeModuleWrite(authResult.principal, moduleRaw);
    if (forbidden) return attachRateLimitHeaders(forbidden, rateLimitCheck.rateLimit);

    const adapter = moduleImageAdapters[moduleRaw];
    const existing = await adapter.getImages(itemId);
    if (!existing) {
      return attachRateLimitHeaders(
        createNotFoundResponse(adapter.label),
        rateLimitCheck.rateLimit
      );
    }

    if (slot === 'main') {
      const updated = await adapter.setImages(itemId, { mainImage: null });
      return attachRateLimitHeaders(
        createSuccessResponse({
          deleted: true,
          module: moduleRaw,
          itemId,
          slot,
          mainImage: updated.mainImage,
          attachmentImages: updated.attachmentImages,
        }),
        rateLimitCheck.rateLimit
      );
    }

    if (existing.attachmentImages.length === 0) {
      return attachRateLimitHeaders(
        createBadRequestResponse('没有可删除的附图'),
        rateLimitCheck.rateLimit
      );
    }

    if (imageIndex === undefined || imageIndex >= existing.attachmentImages.length) {
      return attachRateLimitHeaders(
        createBadRequestResponse('无效的图片索引'),
        rateLimitCheck.rateLimit
      );
    }

    const nextAttachments = [...existing.attachmentImages];
    nextAttachments.splice(imageIndex, 1);

    const updated = await adapter.setImages(itemId, { attachmentImages: nextAttachments });
    return attachRateLimitHeaders(
      createSuccessResponse({
        deleted: true,
        module: moduleRaw,
        itemId,
        slot,
        imageIndex,
        mainImage: updated.mainImage,
        attachmentImages: updated.attachmentImages,
      }),
      rateLimitCheck.rateLimit
    );
  } catch (error) {
    if (error instanceof RecordNotFoundError) {
      return createNotFoundResponse(error.resource);
    }
    return createInternalErrorResponse('删除图片失败', error);
  }
}
