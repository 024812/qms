// @vitest-environment node

import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockAuth,
  mockFindUserByApiKey,
  mockUploadRateLimitCheckKey,
  mockGetSpiritById,
  mockUpdateSpirit,
  mockGetAntiqueById,
  mockUpdateAntique,
  mockGetQuiltById,
  mockSaveQuilt,
  mockGetCardById,
  mockUpdateCard,
  mockGetMapById,
  mockUpdateMap,
  mockGetPaddleById,
  mockUpdatePaddle,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockFindUserByApiKey: vi.fn(),
  mockUploadRateLimitCheckKey: vi.fn(),
  mockGetSpiritById: vi.fn(),
  mockUpdateSpirit: vi.fn(),
  mockGetAntiqueById: vi.fn(),
  mockUpdateAntique: vi.fn(),
  mockGetQuiltById: vi.fn(),
  mockSaveQuilt: vi.fn(),
  mockGetCardById: vi.fn(),
  mockUpdateCard: vi.fn(),
  mockGetMapById: vi.fn(),
  mockUpdateMap: vi.fn(),
  mockGetPaddleById: vi.fn(),
  mockUpdatePaddle: vi.fn(),
}));

vi.mock('@/auth', () => ({
  auth: mockAuth,
}));

vi.mock('@/lib/data/user-api-keys', () => ({
  findUserByApiKey: mockFindUserByApiKey,
}));

vi.mock('@/lib/rate-limit', () => ({
  rateLimiters: {
    upload: {
      checkKey: mockUploadRateLimitCheckKey,
    },
  },
}));

vi.mock('@/lib/data/spirits', () => ({
  getSpiritById: mockGetSpiritById,
  updateSpirit: mockUpdateSpirit,
}));

vi.mock('@/lib/data/antiques', () => ({
  getAntiqueById: mockGetAntiqueById,
  updateAntique: mockUpdateAntique,
}));

vi.mock('@/lib/data/quilts', () => ({
  getQuiltById: mockGetQuiltById,
  saveQuilt: mockSaveQuilt,
}));

vi.mock('@/lib/data/cards', () => ({
  getCardById: mockGetCardById,
  updateCard: mockUpdateCard,
}));

vi.mock('@/lib/data/maps', () => ({
  getMapById: mockGetMapById,
  updateMap: mockUpdateMap,
}));

vi.mock('@/lib/data/paddles', () => ({
  getPaddleById: mockGetPaddleById,
  updatePaddle: mockUpdatePaddle,
}));

import { DELETE, POST } from '@/app/api/upload/route';
import {
  detectImageMimeType,
  processBase64Image,
  processImageBuffer,
  sanitizeUploadFileName,
} from '@/lib/image-upload';
import { MAX_STORED_IMAGE_BYTES } from '@/lib/validations/image';

// Minimal valid binary payloads with real magic headers
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);
const GIF_BYTES = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00]);
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

const PNG_BASE64 = Buffer.from(PNG_BYTES).toString('base64');
const JPEG_BASE64 = Buffer.from(JPEG_BYTES).toString('base64');

describe('image-upload helpers', () => {
  it('detects JPEG, PNG, GIF, and WebP from magic bytes and rejects SVG/text', () => {
    expect(detectImageMimeType(JPEG_BYTES)).toBe('image/jpeg');
    expect(detectImageMimeType(PNG_BYTES)).toBe('image/png');
    expect(detectImageMimeType(GIF_BYTES)).toBe('image/gif');
    expect(detectImageMimeType(WEBP_BYTES)).toBe('image/webp');
    expect(detectImageMimeType(SVG_BYTES)).toBeNull();
  });

  it('normalizes image/jpg to image/jpeg and rejects MIME spoofing', () => {
    const ok = processImageBuffer(JPEG_BYTES, {
      declaredMimeType: 'image/jpg',
      fileName: '../../secret/bottle.jpg',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.image.mimeType).toBe('image/jpeg');
      expect(ok.image.url).toBe(`data:image/jpeg;base64,${JPEG_BASE64}`);
      expect(ok.image.fileName).toBe('bottle.jpg');
    }

    const spoofed = processImageBuffer(PNG_BYTES, { declaredMimeType: 'image/jpeg' });
    expect(spoofed.ok).toBe(false);

    const svgSpoof = processImageBuffer(SVG_BYTES, { declaredMimeType: 'image/png' });
    expect(svgSpoof.ok).toBe(false);
  });

  it('rejects oversized buffers and sanitizes file names', () => {
    const oversized = new Uint8Array(MAX_STORED_IMAGE_BYTES + 1);
    oversized.set(PNG_BYTES, 0);
    const res = processImageBuffer(oversized, { declaredMimeType: 'image/png' });
    expect(res.ok).toBe(false);

    expect(sanitizeUploadFileName('C:\\fakepath\\vase\u0000.png')).toBe('vase.png');
  });

  it('parses base64 strings with or without data URL prefix', () => {
    const raw = processBase64Image({ base64Data: PNG_BASE64, mimeType: 'image/png' });
    expect(raw.ok).toBe(true);

    const prefixed = processBase64Image({
      base64Data: `data:image/png;base64,${PNG_BASE64}`,
    });
    expect(prefixed.ok).toBe(true);
  });
});

describe('/api/upload route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUploadRateLimitCheckKey.mockResolvedValue({
      allowed: true,
      remaining: 9,
      resetTime: Date.now() + 60_000,
    });
  });

  it('returns 401 for unauthenticated requests', async () => {
    mockAuth.mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data: PNG_BASE64, mimeType: 'image/png' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('uploads standalone multipart binary image for authenticated session', async () => {
    mockAuth.mockResolvedValue({
      user: { id: 'u1', role: 'member', activeModules: ['spirits'] },
    });

    const formData = new FormData();
    formData.append(
      'file',
      new File([JPEG_BYTES], 'macallan-18.jpg', { type: 'image/jpeg' }),
      'macallan-18.jpg'
    );

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      body: formData,
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.success).toBe(true);
    expect(json.data.url).toBe(`data:image/jpeg;base64,${JPEG_BASE64}`);
    expect(json.data.mimeType).toBe('image/jpeg');
    expect(json.data.fileName).toBe('macallan-18.jpg');
    expect(json.data.images).toHaveLength(1);
  });

  it('uploads and directly attaches mainImage to a spirit via session auth', async () => {
    mockAuth.mockResolvedValue({
      user: { id: 'u1', role: 'member', activeModules: ['spirits'] },
    });
    mockGetSpiritById.mockResolvedValue({
      id: 'sp-1',
      mainImage: null,
      attachmentImages: [],
    });
    mockUpdateSpirit.mockResolvedValue({
      id: 'sp-1',
      mainImage: `data:image/jpeg;base64,${JPEG_BASE64}`,
      attachmentImages: [],
    });

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        base64Data: JPEG_BASE64,
        mimeType: 'image/jpeg',
        fileName: 'maotai.jpg',
        module: 'spirits',
        itemId: 'sp-1',
        slot: 'main',
      }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(mockUpdateSpirit).toHaveBeenCalledWith('sp-1', {
      mainImage: `data:image/jpeg;base64,${JPEG_BASE64}`,
    });
    expect(json.data.attached).toEqual({
      module: 'spirits',
      itemId: 'sp-1',
      slot: 'main',
      mainImage: `data:image/jpeg;base64,${JPEG_BASE64}`,
      attachmentImages: [],
    });
  });

  it('uploads and appends attachmentImages to an antique via Agent Bearer token', async () => {
    mockFindUserByApiKey.mockResolvedValue({
      userId: 'u-agent',
      apiKeyId: 'k-1',
      name: 'Collector',
      email: 'collector@example.com',
      role: 'member',
      activeModules: ['antiques'],
    });
    mockGetAntiqueById.mockResolvedValue({
      id: 'ant-1',
      mainImage: 'https://example.com/main.jpg',
      attachmentImages: ['https://example.com/old.jpg'],
    });
    mockUpdateAntique.mockResolvedValue({
      id: 'ant-1',
      mainImage: 'https://example.com/main.jpg',
      attachmentImages: ['https://example.com/old.jpg', `data:image/png;base64,${PNG_BASE64}`],
    });

    const formData = new FormData();
    formData.append('files', new File([PNG_BYTES], 'detail.png', { type: 'image/png' }));
    formData.append('module', 'antiques');
    formData.append('itemId', 'ant-1');
    formData.append('slot', 'attachment');

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: { Authorization: 'Bearer qms_test_token' },
      body: formData,
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(mockUpdateAntique).toHaveBeenCalledWith({
      id: 'ant-1',
      attachmentImages: ['https://example.com/old.jpg', `data:image/png;base64,${PNG_BASE64}`],
    });
    expect(json.data.attached.attachmentImages).toHaveLength(2);
  });

  it('returns 403 when user lacks module permission for target module', async () => {
    mockAuth.mockResolvedValue({
      user: { id: 'u1', role: 'member', activeModules: ['quilts'] },
    });

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        base64Data: PNG_BASE64,
        mimeType: 'image/png',
        module: 'antiques',
        itemId: 'ant-1',
        slot: 'main',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockGetAntiqueById).not.toHaveBeenCalled();
  });

  it('rejects attachment uploads that exceed MAX_ATTACHMENT_IMAGES', async () => {
    mockAuth.mockResolvedValue({
      user: { id: 'u1', role: 'admin', activeModules: [] },
    });
    mockGetAntiqueById.mockResolvedValue({
      id: 'ant-1',
      mainImage: null,
      attachmentImages: ['a', 'b', 'c', 'd', 'e'],
    });

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        base64Data: PNG_BASE64,
        mimeType: 'image/png',
        module: 'antiques',
        itemId: 'ant-1',
        slot: 'attachment',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockUpdateAntique).not.toHaveBeenCalled();
  });

  it('returns 429 when upload rate limit is exceeded', async () => {
    mockAuth.mockResolvedValue({
      user: { id: 'u1', role: 'member', activeModules: ['spirits'] },
    });
    mockUploadRateLimitCheckKey.mockResolvedValue({
      allowed: false,
      remaining: 0,
      resetTime: Date.now() + 30_000,
      retryAfter: 30,
    });

    const req = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data: PNG_BASE64, mimeType: 'image/png' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('30');
  });

  it('supports DELETE /api/upload for clearing mainImage or removing an attachment by index', async () => {
    mockAuth.mockResolvedValue({
      user: { id: 'u1', role: 'member', activeModules: ['spirits', 'antiques'] },
    });

    mockGetSpiritById.mockResolvedValue({
      id: 'sp-1',
      mainImage: 'data:image/png;base64,abc',
      attachmentImages: [],
    });
    mockUpdateSpirit.mockResolvedValue({
      id: 'sp-1',
      mainImage: null,
      attachmentImages: [],
    });

    const delMain = await DELETE(
      new NextRequest('http://localhost:3000/api/upload?module=spirits&itemId=sp-1&slot=main', {
        method: 'DELETE',
      })
    );
    expect(delMain.status).toBe(200);
    expect(mockUpdateSpirit).toHaveBeenCalledWith('sp-1', { mainImage: null });

    mockGetAntiqueById.mockResolvedValue({
      id: 'ant-1',
      mainImage: null,
      attachmentImages: ['img-0', 'img-1'],
    });
    mockUpdateAntique.mockResolvedValue({
      id: 'ant-1',
      mainImage: null,
      attachmentImages: ['img-1'],
    });

    const delAttachment = await DELETE(
      new NextRequest(
        'http://localhost:3000/api/upload?module=antiques&itemId=ant-1&slot=attachment&imageIndex=0',
        { method: 'DELETE' }
      )
    );
    const delJson = await delAttachment.json();
    expect(delAttachment.status).toBe(200);
    expect(mockUpdateAntique).toHaveBeenCalledWith({
      id: 'ant-1',
      attachmentImages: ['img-1'],
    });
    expect(delJson.data.attachmentImages).toEqual(['img-1']);
  });
});
