# QMS REST API Reference

QMS provides a standardized REST API surface for all inventory modules. All endpoints share the same `ApiResponse<T>` envelope, authentication checks, Zod validation, and error contract. The **list payload inside `data` currently has three variants** — see [List response shapes](#list-response-shapes--three-variants-in-current-code) before writing a client.

## Overview

### Base URL

```text
https://qms.414080.xyz/api
```

Locally: `http://localhost:3000/api`

### Modules Available

| Module     | Identifier | Description                                          |
| ---------- | ---------- | ---------------------------------------------------- |
| 被子管理   | `quilts`   | Household quilt and bedding inventory                |
| 球星卡     | `cards`    | Sports trading card collection                       |
| 乒乓球底板 | `paddles`  | Table tennis blade and rubber collection             |
| 文玩管理   | `antiques` | Jade, ceramics, woodwork, and antique collectibles   |
| 地图管理   | `maps`     | Historical, topographic, and thematic map collection |
| 藏酒管理   | `spirits`  | Fine spirits, wine, and vintage alcohol collection   |

---

## Authentication & Authorization

All API endpoints require an active session or authenticated user context.

- **Web session**: Cookies managed by Better Auth.
- **Module access**: Users must have the corresponding module enabled in their `activeModules` (or role `admin`).
- **Rate limiting**: All 6 collection module REST routes (`/api/{quilts,cards,paddles,antiques,maps,spirits}` and sub-routes) enforce `rateLimiters.api`, returning `429 RATE_LIMITED` with standard rate-limit headers when exceeded.
- **ID & payload validation**: Record `:id` route parameters are strictly validated (UUID for `cards`/`paddles`/`antiques`/`maps`/`spirits`; valid quilt ID pattern for `quilts`) and JSON mutation bodies require a plain JSON object (`400 VALIDATION_FAILED` / `BAD_REQUEST` on mismatch).
- Unauthenticated requests return `401 Unauthorized` (`UNAUTHORIZED`).
- Authenticated requests without required module subscription or admin role consistently return `403 Forbidden` (`FORBIDDEN`).

---

## Response Envelope

### Top-level envelope

All API endpoints return the `ApiResponse<T>` envelope defined in `src/lib/api/response.ts`:

```ts
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: Record<string, unknown> };
  meta?: { page?: number; limit?: number; total?: number; hasMore?: boolean };
}
```

- `meta` is the **standard pagination carrier** and is always top-level (never nested inside `data`).
- On failure, `data` is absent; on success, `error` is absent.

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "输入数据校验失败",
    "details": {
      "errors": {
        "name": ["Name is required"]
      }
    }
  }
}
```

Note the nesting: per-field validation messages live at **`error.details.errors`**, not at `error.fieldErrors`. The mapping is performed by `actionResultToApiResponse` in `src/lib/api/action-response.ts`, which reads the Action's `fieldErrors` and re-wraps it as `details.errors`.

Standard error codes and their HTTP status (`STATUS_BY_CODE` in `src/lib/api/action-response.ts`):

| Code                            | Status | Meaning                               |
| ------------------------------- | ------ | ------------------------------------- |
| `BAD_REQUEST` / `INVALID_INPUT` | 400    | Malformed request                     |
| `VALIDATION_FAILED`             | 400    | Payload failed Zod validation         |
| `UNAUTHORIZED`                  | 401    | Missing or invalid authentication     |
| `FORBIDDEN`                     | 403    | Authenticated but lacks module access |
| `NOT_FOUND`                     | 404    | Resource does not exist               |
| `ALREADY_EXISTS`                | 409    | Conflict                              |
| `RATE_LIMITED`                  | 429    | Too many requests                     |
| `INTERNAL_ERROR`                | 500    | Server-side error                     |

### List response shapes and pagination

All list endpoints return the standard top-level `meta` envelope (`total`, `limit`, `hasMore`, and optional `page`):

```json
{
  "success": true,
  "data": { "<module>": [...] },
  "meta": { "total": 42, "limit": 20, "hasMore": true }
}
```

For backward compatibility with existing clients:

- **`quilts`**, **`antiques`**, **`maps`**, **`spirits`**: Standard shape — items array under `data.<module>`, pagination strictly in top-level `meta`.
- **`cards`**: Also includes convenient flattened pagination in `data` (`total`, `page`, `pageSize`, `totalPages`), with canonical pagination mirrored to top-level `meta`.
- **`paddles`**: Also includes convenient `data.pagination` (`total`, `offset`, `limit`, `hasMore`), with canonical pagination in top-level `meta`.

Every API client can safely consume top-level `meta` uniformly across all 6 modules.

### Default terminal-status filtering

Across all 6 modules, list endpoints hide finished/departed items by default whenever no explicit status filter is supplied. Pass an explicit `status` (or `bottleStatus` for spirits) **or** the module's opt-in boolean flag to include them:

| Module     | Hidden by default                                         | Opt-in query parameter |
| ---------- | --------------------------------------------------------- | ---------------------- |
| `spirits`  | `status IN ('EMPTY', 'SOLD')` or `bottleStatus = 'EMPTY'` | `includeInactive=true` |
| `paddles`  | `status = 'SOLD'` (`RETIRED` stays visible)               | `includeSold=true`     |
| `antiques` | `status = 'SOLD'`                                         | `includeSold=true`     |
| `maps`     | `status = 'SOLD'`                                         | `includeSold=true`     |
| `cards`    | `status = 'SOLD'`                                         | `includeSold=true`     |
| `quilts`   | `currentStatus = 'LOST'`                                  | `includeLost=true`     |

---

## Endpoints by Module

### 1. Table Tennis Paddles (`/api/paddles`)

#### List Paddles

- **Endpoint**: `GET /api/paddles`
- **Query Parameters**:
  - `search` (string): Keyword search on name, bladeBrand, bladeModel, rubber.
  - `status` (string): `ACTIVE` | `RETIRED` | `FOR_SALE` | `SOLD` | `DISPLAY`. When omitted, `SOLD` paddles are excluded unless `includeSold=true`.
  - `includeSold` (boolean): Set `true` to include `SOLD` paddles in default listings (default: `false`).
  - `bladeBrand` (string): Filter by blade brand (e.g. `Butterfly`, `Stiga`).
  - `handleType` (string): `FL` | `ST` | `CS` | `AN`.
  - `sortBy` (string): `itemNumber` | `name` | `bladeBrand` | `bladeWeightG` | `createdAt` | `updatedAt`.
  - `sortOrder` (string): `asc` | `desc` (default: `asc`).
  - `limit` (number): Page size, 1-100 (default: 20).
  - `offset` (number): Offset for pagination (default: 0).

#### Create Paddle

- **Endpoint**: `POST /api/paddles`
- **Request Body**:
  ```json
  {
    "name": "Viscaria FL",
    "bladeBrand": "Butterfly",
    "bladeModel": "VISCARIA",
    "bladeWeightG": 86,
    "handleType": "FL",
    "forehandRubber": "Hurricane 3 Neo",
    "backhandRubber": "Donic Baracuda",
    "rubberThicknessMm": 2.1,
    "bladeSpeed": 9,
    "bladeControl": 8,
    "status": "ACTIVE",
    "purchasePrice": 1200,
    "currentValue": 1100
  }
  ```

#### Get Paddle by ID

- **Endpoint**: `GET /api/paddles/:id`

#### Update Paddle

- **Endpoint**: `PATCH /api/paddles/:id`
- **Request Body**: Partial update object. Set clearable fields to `null` to remove them.

#### Delete Paddle

- **Endpoint**: `DELETE /api/paddles/:id`

---

### 2. Antiques (`/api/antiques`)

#### List Antiques

- **Endpoint**: `GET /api/antiques`
- **Query Parameters**:
  - `search` (string): Search across name, brand, model, subCategory, material, era, dynasty, notes.
  - `category` (string): `JADE` | `WOOD` | `CERAMIC` | `METAL` | `STONE` | `PAPER` | `TOOL` | `OTHER`.
  - `status` (string): `COLLECTION` | `FOR_SALE` | `SOLD` | `DISPLAY` | `APPRAISAL`. When omitted, `SOLD` antiques are excluded unless `includeSold=true`.
  - `includeSold` (boolean): Set `true` to include `SOLD` antiques in default listings (default: `false`).
  - `era` (string): Era (e.g. `清代`, `民国`).
  - `dynasty` (string): Dynasty (e.g. `清朝`, `明朝`).
  - `minValue` / `maxValue` (number): Valuation range filter.
  - `sortBy` (string): `itemNumber` | `name` | `category` | `currentValue` | `createdAt` | `updatedAt`.
  - `sortOrder` (string): `asc` | `desc`.
  - `limit` / `offset` (number): Pagination.

#### Create Antique

- **Endpoint**: `POST /api/antiques`
- **Request Body**:
  ```json
  {
    "name": "清代和田白玉佩",
    "category": "JADE",
    "material": "和田白玉",
    "era": "清代",
    "dynasty": "清朝",
    "weightG": 68.5,
    "condition": "包浆温润，无磕碰",
    "status": "COLLECTION",
    "purchasePrice": 35000,
    "currentValue": 48000
  }
  ```

#### Get / Update / Delete Antique

- `GET /api/antiques/:id`
- `PATCH /api/antiques/:id`
- `DELETE /api/antiques/:id`

---

### 3. Maps (`/api/maps`)

#### List Maps

- **Endpoint**: `GET /api/maps`
- **Query Parameters**:
  - `search` (string): Search name, region, province, city, publisher.
  - `mapType` (string): `TOPOGRAPHIC` | `ROAD` | `CITY` | `HISTORICAL` | `THEMATIC` | `NAUTICAL` | `AERONAUTICAL` | `ATLAS` | `OTHER`.
  - `status` (string): `COLLECTION` | `FOR_SALE` | `SOLD` | `DISPLAY` | `FRAMED`. When omitted, `SOLD` maps are excluded unless `includeSold=true`.
  - `includeSold` (boolean): Set `true` to include `SOLD` maps in default listings (default: `false`).
  - `material` (string): `PAPER` | `CLOTH` | `DIGITAL` | `OTHER`.
  - `region` / `country` / `province` / `city` (string): Geographic location filters (case-insensitive substring match).
  - `sortBy`: `itemNumber` | `name` | `mapType` | `publishedYear` | `createdAt` | `updatedAt`.
  - `sortOrder`: `asc` | `desc`.
  - `limit` / `offset` (number): Pagination.

#### Create Map

- **Endpoint**: `POST /api/maps`
- **Request Body**:
  ```json
  {
    "name": "1985年北京城市详细规划图",
    "mapType": "CITY",
    "publishedYear": 1985,
    "publisher": "中国地图出版社",
    "material": "PAPER",
    "widthCm": 78,
    "heightCm": 105,
    "isOriginal": true,
    "status": "COLLECTION"
  }
  ```

#### Get / Update / Delete Map

- `GET /api/maps/:id`
- `PATCH /api/maps/:id`
- `DELETE /api/maps/:id`

---

### 4. Spirits (`/api/spirits`)

#### List Spirits

- **Endpoint**: `GET /api/spirits`
- **Query Parameters**:
  - `search` (string): Search name, brand, distillery, tasting notes.
  - `spiritType` (string): `WHISKY` | `COGNAC` | `BRANDY` | `RUM` | `VODKA` | `GIN` | `TEQUILA` | `BAIJIU` | `WINE` | `OTHER`.
  - `status` (string): `COLLECTION` | `AGING` | `FOR_SALE` | `SOLD` | `OPENED` | `EMPTY`. When both `status` and `bottleStatus` are omitted, `EMPTY`, `SOLD`, and `bottleStatus=EMPTY` records are excluded unless `includeInactive=true`.
  - `bottleStatus` (string): `SEALED` | `OPENED` | `EMPTY`. Automatically kept in sync with `status` on `POST`/`PATCH` writes (while preserving `SOLD` + `SEALED` for unopened sales/gifts).
  - `includeInactive` (boolean): Set `true` to include `EMPTY`, `SOLD`, and empty-bottle spirits in default listings (default: `false`).
  - `brand` / `country` / `region` (string): Brand or origin.
  - `limitedEdition` (boolean): Filter limited edition bottles.
  - `sortBy`: `itemNumber` | `name` | `spiritType` | `vintage` | `age` | `createdAt` | `updatedAt`.
  - `sortOrder`: `asc` | `desc`.
  - `limit` / `offset` (number): Pagination.

#### Create Spirit

- **Endpoint**: `POST /api/spirits`
- **Request Body**:
  ```json
  {
    "name": "Macallan 18 Years Sherry Oak",
    "spiritType": "WHISKY",
    "brand": "The Macallan",
    "distillery": "The Macallan Distillery",
    "country": "Scotland",
    "region": "Speyside",
    "vintage": 2004,
    "age": 18,
    "abv": 43,
    "volumeMl": 700,
    "caskType": "Sherry Oak",
    "status": "COLLECTION",
    "bottleStatus": "SEALED",
    "purchasePrice": 2800,
    "currentValue": 3600
  }
  ```

#### Get / Update / Delete Spirit

- `GET /api/spirits/:id`
- `PATCH /api/spirits/:id`
- `DELETE /api/spirits/:id`

---

### 5. Quilts (`/api/quilts`)

#### List Quilts

- **Endpoint**: `GET /api/quilts`
- **Query Parameters**:
  - `search` (string): Keyword search across quilt name and notes.
  - `season` (string): `WINTER` | `SPRING_AUTUMN` | `SUMMER`.
  - `status` (string): `IN_USE` | `MAINTENANCE` | `STORAGE` | `LOST`. `LOST` records a quilt
    that has gone missing; like `MAINTENANCE` and `STORAGE` it carries no active usage record. When omitted, `LOST` quilts are excluded unless `includeLost=true`.
  - `includeLost` (boolean): Set `true` to include `LOST` quilts in default listings (default: `false`).
  - `location` (string): Physical storage location.
  - `brand` (string): Brand or manufacturer.
  - `sortBy` (string): `itemNumber` | `name` | `season` | `lengthCm` | `weightGrams` | `fillMaterial` | `color` | `location` | `currentStatus` | `createdAt` | `updatedAt`.
  - `sortOrder` (string): `asc` | `desc` (default: `asc`).
  - `limit` (number): Page size, 1-100 (default: 20).
  - `offset` (number): Pagination offset (default: 0).

#### Create Quilt

- **Endpoint**: `POST /api/quilts`
- **Request Body**:
  ```json
  {
    "name": "冬季加厚蚕丝被",
    "season": "WINTER",
    "lengthCm": 220,
    "widthCm": 200,
    "weightGrams": 3000,
    "fillMaterial": "100% 桑蚕丝",
    "color": "米白",
    "location": "主卧衣柜上层",
    "brand": "罗莱家纺",
    "currentStatus": "STORAGE"
  }
  ```

#### Get Quilt by ID

- **Endpoint**: `GET /api/quilts/:id`

#### Update Quilt

- **Endpoint**: `PATCH /api/quilts/:id` (also accepts `PUT`)
- **Request Body**: Partial or full update object. Omitting `currentStatus` preserves the stored status (never resets an active quilt to `STORAGE`); send `null` to clear nullable optional fields (`notes`, `brand`, `packagingInfo`, `materialDetails`, `purchaseDate`).

#### Delete Quilt

- **Endpoint**: `DELETE /api/quilts/:id`

#### Quilt Usage Records (`/api/usage`)

Session-authenticated REST surface for quilt usage history (external AI agents should use the `usage.*` tools on `POST /api/agent/tools` instead).

- **List Usage Records**: `GET /api/usage`
  - Query parameters: `quiltId` (optional), `limit` (1–100, default `50`), `offset` (default `0`).
- **Create Usage Record**: `POST /api/usage`
  - Request body: `quiltId` (required), `startDate` (ISO date, required), `endDate` (ISO date or `null`, optional), `usageType` (`REGULAR` | `GUEST` | `SPECIAL_OCCASION` | `SEASONAL_ROTATION`, default `REGULAR`), `notes` (string <= 500 chars or `null`, optional).
  - Returns `201 Created`; returns `409 ALREADY_EXISTS` if creating an active record (`endDate: null`) when the quilt already has an active record.
- **Get Usage Record by ID**: `GET /api/usage/:id`
- **Update Usage Record**: `PATCH /api/usage/:id` (also accepts `PUT`)
  - Request body: partial update accepting `startDate`, `endDate` (nullable to reopen a closed record; returns `409 ALREADY_EXISTS` if another active record exists for the quilt), `usageType`, and `notes` (nullable). Automatically keeps the quilt's `IN_USE`/`STORAGE` status in sync.
- **End Active Usage Record**: `POST /api/usage/end`
  - Request body: `quiltId` (required), `endDate` (ISO date, required), `notes` (optional).
- **Delete Usage Record**: `DELETE /api/usage/:id`
  - Deletes the record and syncs the quilt's status if the deleted record was active.

---

### 6. Sports Cards (`/api/cards`)

#### List Cards

- **Endpoint**: `GET /api/cards`
- **Query Parameters**:
  - `search` (string): Search player name, team, brand, notes.
  - `sport` (string): `BASKETBALL` | `SOCCER` | `OTHER`.
  - `status` (string): `COLLECTION` | `FOR_SALE` | `SOLD` | `GRADING` | `DISPLAY`. When omitted, `SOLD` cards are excluded unless `includeSold=true`.
  - `gradingCompany` (string): `UNGRADED` | `PSA` | `BGS` | `SGC` | `CGC`.
  - `includeSold` (boolean): Set `true` to include `SOLD` cards in default listings (default: `false`, consistent whether or not other query parameters are passed).
  - `page` (number): Page number (1-indexed).
  - `pageSize` (number): Items per page (default: 20).

#### Create Card

- **Endpoint**: `POST /api/cards`
- **Request Body**:
  ```json
  {
    "playerName": "Luka Dončić",
    "sport": "BASKETBALL",
    "team": "Dallas Mavericks",
    "year": 2018,
    "brand": "Panini Prizm",
    "cardNumber": "280",
    "gradingCompany": "PSA",
    "grade": 10,
    "status": "COLLECTION",
    "purchasePrice": 2500,
    "currentValue": 3200
  }
  ```

#### Get Card by ID

- **Endpoint**: `GET /api/cards/:id`

#### Update Card

- **Endpoint**: `PATCH /api/cards/:id`
- **Request Body**: Partial update object with fields to change.

#### Delete Card

- **Endpoint**: `DELETE /api/cards/:id`

---

### 7. Universal Image Upload (`/api/upload`)

Supports uploading images for **all registered modules** (`quilts`, `cards`, `paddles`, `antiques`, `maps`, `spirits`) — either standalone (returning a canonical Data URL to include in subsequent `POST`/`PATCH` calls) or directly attached to an existing item record in one request.

- **Authentication**: Accepts **Better Auth session cookie** OR **Agent API Bearer token** (`Authorization: Bearer <key>`). When `module` + `itemId` are provided, enforces module access (`hasModuleAccess` for sessions; `write:<module>` scope for Bearer keys).
- **Rate Limit**: 10 requests / minute per authenticated user (`429 RATE_LIMITED`).
- **Validation**: Binary magic-byte inspection for `image/jpeg`, `image/png`, `image/gif`, `image/webp` (SVG rejected); maximum `512 KB` per image; up to `6` images per batch (`1` main + `5` attachments); maximum `5` attachment images per record.

#### Upload Image(s)

- **Endpoint**: `POST /api/upload`
- **Option A — `multipart/form-data` (recommended for files / curl / mobile)**:
  - `file` or `files`: Binary image file(s) (`JPEG` / `PNG` / `GIF` / `WebP`, <= 512 KB each).
  - `module` (optional): Target module (`quilts` | `cards` | `paddles` | `antiques` | `maps` | `spirits`). Must be paired with `itemId`.
  - `itemId` (optional): Target record ID.
  - `slot` (optional): `main` (default, single image only) or `attachment` (appends to `attachmentImages`, up to 5 total).

  ```bash
  # Standalone upload (returns data.url)
  curl -X POST https://qms.414080.xyz/api/upload \
    -H "Authorization: Bearer <YOUR_API_KEY>" \
    -F "file=@macallan-18.jpg"

  # Upload and attach directly to a spirit or antique record
  curl -X POST https://qms.414080.xyz/api/upload \
    -H "Authorization: Bearer <YOUR_API_KEY>" \
    -F "file=@jade-vase.webp" \
    -F "module=antiques" \
    -F "itemId=<ANTIQUE_ID>" \
    -F "slot=main"
  ```

- **Option B — `application/json`**:

  ```json
  {
    "base64Data": "<raw-base64-or-data-url>",
    "mimeType": "image/jpeg",
    "fileName": "bottle.jpg",
    "module": "spirits",
    "itemId": "<SPIRIT_ID>",
    "slot": "attachment"
  }
  ```

  Batch uploads can pass `"images": [{ "base64Data": "...", "mimeType": "image/png" }, ...]` instead of `base64Data`.

- **Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "data": {
      "url": "data:image/jpeg;base64,...",
      "mimeType": "image/jpeg",
      "sizeBytes": 42180,
      "fileName": "bottle.jpg",
      "images": [
        {
          "url": "data:image/jpeg;base64,...",
          "mimeType": "image/jpeg",
          "sizeBytes": 42180,
          "fileName": "bottle.jpg"
        }
      ],
      "attached": {
        "module": "spirits",
        "itemId": "<SPIRIT_ID>",
        "slot": "attachment",
        "mainImage": null,
        "attachmentImages": ["data:image/jpeg;base64,..."]
      }
    }
  }
  ```
  (`attached` is present when `module` and `itemId` are supplied.)

#### Delete Attached Image

- **Endpoint**: `DELETE /api/upload`
- **Query Parameters**:
  - `module` (required): Target module ID.
  - `itemId` (required): Target record ID.
  - `slot` (required): `main` (clears `mainImage` to `null`) or `attachment` (removes item at `imageIndex`).
  - `imageIndex` (required when `slot=attachment`): 0-based index in `attachmentImages`.

---

## AI Agent API

If you are building or integrating an AI agent (such as OpenClaw), do **not** call the REST endpoints directly. Use the dedicated **Agent API**:

- **Endpoint**: `POST /api/agent/tools`
- **OpenAPI Document**: `GET /api/agent/openapi.json`
- **Documentation**: `/AGENT_API.md`
- **Authentication**: Bearer token created under **Settings -> Agent API Keys**.
- Supports idempotency keys, dry runs, and audit logging. A successful response can be replayed for the same key and request, but reservation, business write, and success recording are separate commits; exactly-once execution and crash-proof recovery are not guaranteed.

Each tool requires one scope, derived from the API key owner's active modules rather than configured per key. Every registered module grants `read:<module>` and `write:<module>`; `quilts` additionally grants `read:usage` / `write:usage` (covering `usage.search`, `usage.get`, `usage.create`, `usage.update`, `usage.end`, and `usage.delete`); `read:settings` is granted to every valid key; administrators receive `*`. Registering a new module therefore adds its scope pair automatically — no API change is required. A tool whose scope the key does not hold returns `403` with `Missing agent scope: <scope>`. Domain errors map to standard HTTP status codes (`400` validation/business rule failures, `404` missing record, `409` active-record or idempotency conflict).

The tool list is defined once in `src/lib/agent/tool-names.ts`; the dispatcher's Zod enum and the published OpenAPI `tool` enum both read it, and a test asserts the two sets are identical. For image uploads with an Agent API key, call `POST` / `DELETE /api/upload` directly with the same Bearer token.
