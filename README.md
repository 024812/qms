# QMS

QMS is a modular family item management system built with Next.js 16, React 19, Better Auth, Neon Serverless PostgreSQL, Drizzle ORM, and Vercel.

Current release: `2026.12.19`

## What Is Standardized

- `quilts` and `cards` are the first copyable module blueprints.
- Each module keeps one canonical data layer in `src/lib/data/<module>.ts`.
- Each module keeps one canonical server action surface in `src/app/actions/<module>.ts`.
- Each module exposes both a versioned API surface and a `Server Page -> private client shell` Web UI under `src/app/[locale]/<module>`.
- API and Web UI share the same schema, authorization, DAL, transactions, cache tags, and response contract.
- Route Handlers are the formal external API surface for module data; they do not contain a second data-access implementation.
- Route protection follows the Next.js 16 `src/proxy.ts` convention, with explicit authorization in every Page, Action, API, and Agent entry.
- External AI agents can use the restricted Agent OpenAPI surface instead of general-purpose database access.

For the module blueprint rules, see `docs/architecture/MODULE_BLUEPRINT_V3.md`.

## Current Modules

### Quilts

- Household quilt and bedding inventory management.
- Transactional status changes with usage record synchronization.
- Server-side filtering, pagination, and cache-tag invalidation.

### Cards

- Trading card collection management with list, detail, overview, sold, and settings flows.
- AI-assisted workflows with Azure OpenAI-compatible providers and external market/search services.
- Standardized around the same module pattern used by quilts.

### Paddles

- Table tennis paddle, blade, and rubber configuration management.
- Detailed physical characteristics (weight, handle type, speed/control ratings), rubber sponge thickness, and valuation tracking.
- Complete Web UI CRUD, REST API, and Agent API tool support.

### Antiques

- Antique and cultural collectibles management across jade, woodwork, ceramics, metal, stone, and paper.
- Dimensions, dynasty/era attribution, appraisal records, certification, and value appreciation tracking.
- Complete Web UI CRUD, REST API, and Agent API tool support.

### Maps

- Historical and modern map collection management.
- Map classification (topographic, road, city, historical, thematic), materials, publishers, cartographers, dimensions, and preservation status.
- Complete Web UI CRUD, REST API, and Agent API tool support.

### Spirits

- Fine spirits, vintage wine, and alcohol collection management.
- Categorization (whisky, cognac, baijiu, wine, etc.), region, vintage, age, ABV, cask types, bottle seal status, and tasting notes.
- Complete Web UI CRUD, REST API, and Agent API tool support.

### Shared Areas

- Settings, dashboard, users, admin, analytics, reports, and authentication all live inside the same App Router shell and reuse the same server-first principles where possible.

## REST API

All modules provide a uniform external REST API with an `ApiResponse<T>` envelope: successful payloads use `data`, failures use `error`, and pagination is carried by top-level `meta`. Validation field errors are nested under `error.details.errors`; `cards` and `paddles` retain additional legacy pagination fields inside `data`. See [docs/API_REFERENCE.md](docs/API_REFERENCE.md) for full documentation and curl examples.

- `GET /api/<module>` — List records with filtering, search, sorting, and pagination (terminal/departed statuses such as `SOLD`, `EMPTY`, and `LOST` are excluded by default unless explicitly filtered or opted in via `includeSold` / `includeInactive` / `includeLost`)
- `POST /api/<module>` — Create a record
- `GET /api/<module>/:id` — Get a single record
- `PATCH /api/<module>/:id` — Partial update (send `null` to clear fields)
- `DELETE /api/<module>/:id` — Delete a record
- `GET / POST /api/usage` & `GET / PATCH / PUT / DELETE /api/usage/:id` — Quilt usage record management
- `POST / DELETE /api/upload` — Universal image upload & attachment across all modules (Session cookie or Agent Bearer token)

Supported modules: `quilts`, `cards`, `paddles`, `antiques`, `maps`, `spirits`.

## Tech Stack

Versions below are the **actual resolved versions from `package-lock.json`** (the declared caret range is shown in parentheses). Per `docs/architecture/MODULE_BLUEPRINT_V3.md` §15, `package.json` + `package-lock.json` are the source of truth for dependency versions — not this list.

- Next.js `16.5.0` (`^16.5.0`)
- React / React DOM `19.3.1` (`^19.3.1`)
- TypeScript `6.0.3`
- next-intl `4.16.3` (`^4.16.3`)
- Better Auth `1.7.29` (`^1.7.29`)
- Neon Serverless PostgreSQL (`@neondatabase/serverless` `1.2.2`)
- Drizzle ORM `0.45.4` (`^0.45.4`)
- Zod `4.6.7` (`^4.6.7`)
- Tailwind CSS `4.3.5` (`^4.3.5`)
- TanStack React Query `5.108.4` (`^5.108.4`)
- lucide-react `1.87.0` (`^1.87.0`)
- Vercel deployment

## Repository Layout

```text
src/
  proxy.ts
  auth.ts
  app/
    [locale]/
      (dashboard)/
      quilts/
      cards/
      paddles/
      antiques/
      maps/
      spirits/
      settings/
      users/
      admin/
      analytics/
      reports/
      usage/
      login/
      register/
    actions/
    api/
  components/
  db/
  hooks/
  i18n/
  lib/
    data/          # one canonical DAL per module
    repositories/  # legacy, being retired
  modules/
    core/
    quilts/
    cards/
    paddles/
    antiques/
    maps/
    spirits/
  styles/
  types/
  __tests__/       # API / auth / proxy suite, included in type-check
docs/
scripts/           # one-off data import and repair scripts (run with tsx; see each file header)
```

## Environment Variables

Copy `.env.example` to `.env.local` and keep only the values your deployment actually uses.

### Required

```env
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
NEXT_PUBLIC_BETTER_AUTH_URL=
```

`BETTER_AUTH_URL` is required for deployed environments and recommended locally. `AUTH_SECRET` is an optional fallback alias for `BETTER_AUTH_SECRET`; setting the latter is enough.

### Optional Platform And Infrastructure

```env
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
REDIS_URL=
VERCEL_URL=
WEBHOOK_ERROR_URL=
NODE_ENV=development
```

### Optional Card AI And Data Providers

```env
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_ENDPOINT=
AZURE_OPENAI_DEPLOYMENT=gpt-5-mini
PERPLEXITY_API_KEY=
RAPID_API_KEY=
EBAY_APP_ID=
EBAY_CERT_ID=
EBAY_DEV_ID=
EBAY_ENVIRONMENT=production
```

Some card-provider settings can also be managed from the application settings UI and stored in the database. Environment variables remain useful for bootstrap and server-only fallback cases.

## Agent API

Users create their own Agent API keys from **Settings -> Agent API Keys**. Keys inherit the same subsystem access as the user who created them, so an AI agent can only operate on modules that user can access.

QMS uses a household-shared business data model: module records are shared by authenticated household members rather than isolated per login. A record or Agent `userId` is retained for provenance and audit attribution. See `docs/PROJECT_SUMMARY.md` for the review decision and security boundaries.

The public agent guide is available at `/AGENT_API.md`. The Agent API exposes a narrow OpenAPI surface at `/api/agent/openapi.json` and a single tool endpoint at `/api/agent/tools`. Write tools require `confirm=true` and an `idempotencyKey`; successful responses are recorded in `agent_idempotency_keys` so a repeated request can replay the recorded response. Reservation, business write, and success recording are separate commits, so this is not an exactly-once or crash-proof transaction guarantee.

## Local Development

Use Node.js 24.x LTS and `npm ci` for reproducible installs. The Node major is pinned to prevent automatic major upgrades on Vercel. Dependency install-script approvals in `package.json#allowScripts` are version-specific; review them when upgrading dependencies. See the [2026-12-04 review](docs/reports/CODE_REVIEW_2026_12_04.md) for verified dependency versions, compatibility exceptions, and remaining findings.

> **Critical constraint**: Because this workspace is synced in real-time via OneDrive across multiple devices, **never run `npm install`, `npm ci`, `npm test`, or `npm run build` directly inside OneDrive folders**. Doing so triggers cloud sync conflicts and freezes disk I/O. Always clone/copy the workspace to `C:\temp\<project>` (e.g. `C:\temp\qms`) to install dependencies, run dev/build, or run tests.

```powershell
# In C:\temp\qms:
npm ci
Copy-Item .env.example .env.local
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`.

If you are on macOS or Linux, replace `Copy-Item` with `cp`.

Database migrations target Neon Postgres. Keep the real Neon `DATABASE_URL` in `.env.local` or your deployment environment, and do not use a local `localhost:5432` database for this project.

## Useful Scripts

```bash
# development
npm run dev

# quality
npm run lint
npm run lint:check
npm run format
npm run format:check
npm run type-check
npm test
npm run build

# database
npm run db:generate
npm run db:migrate
npm run db:studio
npm run db:drop
```

Use `npm run db:migrate` for Neon schema changes. `npm run db:push` remains available for deliberate development experiments only and should not be used against production.

`npm run db:setup` and `npm run health:check` are convenience commands for a running local server.

## Recommended Release Verification

Before cutting a release, run:

```bash
npm run lint:check
npm run type-check
npm test
npm run build
npm audit --omit=optional
```

`npm audit --omit=optional` guards the dependency surface. Note that `type-check` includes `src/__tests__`, so the API/auth/proxy test suite is type-checked as well as executed.

## Documentation

- English docs index: `docs/README.md`
- Legacy module standard: `docs/archive/MODULE_STANDARD.md`
- Active module blueprint: `docs/architecture/MODULE_BLUEPRINT_V3.md`
- Authentication summary: `docs/architecture/AUTH_IMPLEMENTATION_SUMMARY.md`
- Deployment env guide: `docs/guides/VERCEL-ENV-SETUP.md`
- Database migrations: `docs/guides/DATABASE_MIGRATIONS.md`
- Changelog: `CHANGELOG.md`

## License

MIT. See `LICENSE`.
