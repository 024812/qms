/**
 * Universal Image Upload Validation & Encoding Helpers
 *
 * Single source of truth shared by `POST /api/upload` and `src/app/actions/upload.ts`.
 * Enforces:
 * - Maximum decoded byte size (`MAX_STORED_IMAGE_BYTES`, 512KB)
 * - Real binary magic-byte inspection (JPEG, PNG, GIF, WebP) so spoofed/SVG payloads are rejected
 * - Canonical `data:<mime>;base64,<payload>` output guaranteed to satisfy `imageReferenceSchema`
 */

import {
  MAX_ATTACHMENT_IMAGES,
  MAX_IMAGE_DATA_URL_LENGTH,
  MAX_STORED_IMAGE_BYTES,
} from '@/lib/validations/image';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
] as const;

export type AllowedUploadMimeType = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

/** Maximum images accepted in a single batch upload (1 main + up to 5 attachments). */
export const MAX_UPLOAD_IMAGES_PER_REQUEST = MAX_ATTACHMENT_IMAGES + 1;

export interface UploadedImageAsset {
  url: string;
  mimeType: AllowedUploadMimeType;
  sizeBytes: number;
  fileName?: string;
}

export type ImageUploadProcessResult =
  { ok: true; image: UploadedImageAsset } | { ok: false; message: string };

const DATA_URL_PREFIX_PATTERN = /^data:([^;,]+);base64,(.+)$/i;
const STRICT_BASE64_PATTERN = /^[A-Za-z0-9+/]+=*$/;

/**
 * Normalize a declared MIME type (mapping legacy `image/jpg` to `image/jpeg`).
 * Returns `null` if the value is unsupported.
 */
export function normalizeUploadMimeType(
  mimeType: string | null | undefined
): AllowedUploadMimeType | null {
  if (!mimeType) return null;
  const normalized = mimeType.trim().toLowerCase().split(';')[0]?.trim();
  if (!normalized) return null;
  if (normalized === 'image/jpg' || normalized === 'image/jpeg') return 'image/jpeg';
  if (normalized === 'image/png') return 'image/png';
  if (normalized === 'image/gif') return 'image/gif';
  if (normalized === 'image/webp') return 'image/webp';
  return null;
}

/**
 * Inspect binary magic bytes to detect the actual image format.
 * Explicitly rejects SVG, HTML, scripts, and other non-raster formats.
 */
export function detectImageMimeType(bytes: Uint8Array): AllowedUploadMimeType | null {
  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // GIF: "GIF87a" or "GIF89a"
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return 'image/gif';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function sanitizeUploadFileName(fileName: string | null | undefined): string | undefined {
  if (!fileName) return undefined;
  const baseName = fileName.replace(/^.*[\\/]/, '');
  const withoutControls = Array.from(baseName)
    .filter(ch => {
      const code = ch.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f;
    })
    .join('');
  const cleaned = withoutControls.trim().slice(0, 200);
  return cleaned || undefined;
}

/**
 * Validate raw image bytes and convert them to a canonical Data URL.
 */
export function processImageBuffer(
  bytes: Uint8Array,
  options: { declaredMimeType?: string | null; fileName?: string | null } = {}
): ImageUploadProcessResult {
  if (bytes.byteLength === 0) {
    return { ok: false, message: '图片数据不能为空' };
  }

  if (bytes.byteLength > MAX_STORED_IMAGE_BYTES) {
    return {
      ok: false,
      message: `图片大小超过限制（最大 ${Math.round(MAX_STORED_IMAGE_BYTES / 1024)}KB）`,
    };
  }

  const rawDeclared = options.declaredMimeType?.trim().toLowerCase();
  let normalizedDeclared: AllowedUploadMimeType | null = null;

  if (rawDeclared && rawDeclared !== 'application/octet-stream') {
    normalizedDeclared = normalizeUploadMimeType(rawDeclared);
    if (!normalizedDeclared) {
      return { ok: false, message: '不支持的图片格式（仅支持 JPEG、PNG、GIF、WebP）' };
    }
  }

  const detectedMimeType = detectImageMimeType(bytes);
  if (!detectedMimeType) {
    return {
      ok: false,
      message: '无效的图片文件内容（仅支持合法的 JPEG、PNG、GIF、WebP 二进制图片）',
    };
  }

  if (normalizedDeclared && normalizedDeclared !== detectedMimeType) {
    return {
      ok: false,
      message: `图片声明格式 (${normalizedDeclared}) 与实际文件内容 (${detectedMimeType}) 不匹配`,
    };
  }

  const base64 = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  const url = `data:${detectedMimeType};base64,${base64}`;
  const fileName = sanitizeUploadFileName(options.fileName);

  return {
    ok: true,
    image: {
      url,
      mimeType: detectedMimeType,
      sizeBytes: bytes.byteLength,
      ...(fileName ? { fileName } : {}),
    },
  };
}

/**
 * Validate a base64 string (raw or data URL) and convert it to a canonical Data URL.
 */
export function processBase64Image(input: {
  base64Data: string;
  mimeType?: string | null;
  fileName?: string | null;
}): ImageUploadProcessResult {
  const trimmed = input.base64Data.trim();
  if (!trimmed) {
    return { ok: false, message: '图片数据不能为空' };
  }

  if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
    return {
      ok: false,
      message: `图片大小超过限制（最大 ${Math.round(MAX_STORED_IMAGE_BYTES / 1024)}KB）`,
    };
  }

  let declaredMimeType = input.mimeType ?? null;
  let base64Payload = trimmed;

  const prefixMatch = DATA_URL_PREFIX_PATTERN.exec(trimmed);
  if (prefixMatch) {
    const prefixMime = prefixMatch[1];
    base64Payload = prefixMatch[2];

    if (declaredMimeType) {
      const normalizedParam = normalizeUploadMimeType(declaredMimeType);
      const normalizedPrefix = normalizeUploadMimeType(prefixMime);
      if (!normalizedParam || !normalizedPrefix) {
        return { ok: false, message: '不支持的图片格式（仅支持 JPEG、PNG、GIF、WebP）' };
      }
      if (normalizedParam !== normalizedPrefix) {
        return { ok: false, message: '图片 MIME 类型与 data URL 前缀不一致' };
      }
    } else {
      declaredMimeType = prefixMime;
    }
  } else if (trimmed.startsWith('data:')) {
    return { ok: false, message: '无效的图片 data URL 格式' };
  }

  if (!STRICT_BASE64_PATTERN.test(base64Payload) || base64Payload.length % 4 === 1) {
    return { ok: false, message: '无效的图片数据格式' };
  }

  const decoded = Buffer.from(base64Payload, 'base64');
  return processImageBuffer(decoded, {
    declaredMimeType,
    fileName: input.fileName,
  });
}
