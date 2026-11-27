# QMS Full-Stack Code Review Report (2026-11-27)

- **Review Date**: `2026-11-27`
- **Project**: QMS (家庭物品管理系统, `qms-app@2026.11.27`)
- **Isolated Verification Environment**: `C:\temp\qms-review-20261127` (preserving the OneDrive exclusion rule)
- **Standards Referenced**:
  - Official framework best practices via **Context7 MCP** (Next.js 16.4 `cacheComponents` / `partialPrefetching` / `proxy.ts`, React 19.3, Better Auth 1.7, Drizzle ORM 0.45, Zod v4, next-intl 4.16)
  - Project architecture standard: [`docs/architecture/MODULE_BLUEPRINT_V3.md`](../architecture/MODULE_BLUEPRINT_V3.md)
  - UI/UX & Modern Web standards: `.agent/skills/ui-ux-pro-max` (`v2.15.0`) + **Modern Web Guidance** (`modern-web-guidance@latest`)

---

## 1. Executive Summary

A full-stack review, dependency modernization, and UI/UX audit was completed across the QMS repository. All compatible dependencies were updated to their latest stable releases with `0` npm audit vulnerabilities across `833` total packages. Schema validation, Next.js 16.4 configuration, transaction locking, module authorization, rate limiting, CSV export sanitization, accessibility (`jsx-a11y`), dark-mode parity, and i18n coverage were hardened and verified in `C:\temp\qms-review-20261127`.

---

## 2. Dependency Upgrades, CVE Audit & Compatibility Holds

### 2.1 Core Dependency Versions (`package.json` & `package-lock.json`)

| Package                                   | Declared (`package.json`)      | Resolved (`package-lock.json`) | Notes                                     |
| ----------------------------------------- | ------------------------------ | ------------------------------ | ----------------------------------------- |
| `next` / `eslint-config-next`             | `^16.4.6`                      | `16.4.6`                       | Latest Next.js 16.4 + ESLint config       |
| `react` / `react-dom`                     | `^19.3.1`                      | `19.3.1`                       | Paired with `@types/react@^19.3.3`        |
| `better-auth`                             | `^1.7.28`                      | `1.7.28`                       | Latest auth runtime                       |
| `zod`                                     | `^4.6.7`                       | `4.6.7`                        | Zod v4 validation                         |
| `next-intl`                               | `^4.16.2`                      | `4.16.2`                       | Latest App Router i18n                    |
| `drizzle-orm`                             | `^0.45.4`                      | `0.45.4`                       | Latest Drizzle ORM                        |
| `@neondatabase/serverless`                | `^1.2.1`                       | `1.2.1`                        | Latest Neon serverless driver             |
| `tailwindcss` / `@tailwindcss/postcss`    | `^4.3.5`                       | `4.3.5`                        | Tailwind CSS v4                           |
| `@tanstack/react-query`                   | `^5.108.4`                     | `5.108.4`                      | Client query cache                        |
| `@radix-ui/*` (20 packages)               | latest                         | latest                         | Updated UI primitives                     |
| `lucide-react`                            | `^1.81.0`                      | `1.81.0`                       | Icon suite                                |
| `openai`                                  | `^7.65.0`                      | `7.65.0`                       | AI card integration                       |
| `react-hook-form` / `@hookform/resolvers` | `^7.92.0` / `^7.0.9`           | `7.92.0` / `7.0.9`             | Form & resolver v7                        |
| `framer-motion`                           | `^14.14.0`                     | `14.14.0`                      | Motion primitives                         |
| `recharts`                                | `^3.11.1`                      | `3.11.1`                       | Analytics & card charts                   |
| `react-day-picker`                        | `^10.0.2`                      | `10.0.2`                       | Date picker                               |
| `read-excel-file`                         | `^9.3.20`                      | `9.3.20`                       | Excel import parser                       |
| `tailwind-merge` / `ws`                   | `^3.7.1` / `^8.23.0`           | `3.7.1` / `8.23.0`             | Class merging & WS (`@types/ws@^8.18.2`)  |
| `vitest` / `@vitest/ui` / `vite`          | `^5.1.2` / `^5.1.2` / `^8.4.0` | `5.1.2` / `5.1.2` / `8.4.0`    | Paired with `@vitejs/plugin-react@^6.3.0` |
| `jsdom` / `@testing-library/jest-dom`     | `^31.0.1` / `^8.0.0`           | `31.0.1` / `8.0.0`             | DOM test environment                      |
| `@axe-core/react`                         | `^4.14.1`                      | `4.14.1`                       | Runtime a11y checks                       |
| `prettier` / `lint-staged`                | `^3.10.1` / `^17.6.2`          | `3.10.1` / `17.6.2`            | Tooling                                   |
| `@types/node`                             | `^26.6.11`                     | `26.6.11`                      | Node typings                              |

- **Security Overrides (`package.json#overrides`)**: Pinned `"source-map-js": "^1.2.4"` and `"@typescript-eslint/typescript-estree": { "minimatch": "^11.0.1" }` to clear transitive advisories.
- **Install Script Allowlist (`package.json#allowScripts`)**: Verified exact approved versions (`esbuild@0.28.2`, `esbuild@0.25.12`, `@parcel/watcher@2.6.0`, `@swc/core@1.16.2`, `unrs-resolver@1.12.2`).
- **Security Audit (`npm audit --json`)**: `0` vulnerabilities across `833` total dependencies (`prod: 273`, `dev: 390`, `optional: 215`, `peer: 9`).

### 2.2 Deliberate Major-Version Holds (`npm outdated --include=dev --json`)

| Package      | Current  | Latest    | Upstream Constraint                                                                                                                           |
| ------------ | -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `eslint`     | `9.39.5` | `10.15.0` | `eslint-config-next@16.4.6` pulls `eslint-plugin-react@^7.37.0` (`peer eslint <=9.7`) and `eslint-plugin-import@^2.32.0` (`peer eslint <=9`). |
| `typescript` | `6.0.3`  | `7.0.2`   | `typescript-eslint@^8.56.0` declares `peer typescript >=4.8.4 <6.0.0`.                                                                        |

---

## 3. Tech-Stack, Security & Architecture Fixes

### 3.1 Next.js 16.4 & Schema Compliance

- [`next.config.ts`](../../next.config.ts): Enabled `partialPrefetching: true` (Context7 Next.js 16.4 companion flag with `cacheComponents: true`) and disabled `images.dangerouslyAllowSVG` (`false`) after verifying zero `<Image>` usages render `.svg`.
- **Zod v4 & Lazy Date/Year Validation**:
  - Replaced deprecated `z.ZodIssueCode.custom` with `'custom'` in [`src/lib/validations/quilt.ts`](../../src/lib/validations/quilt.ts) and [`src/app/actions/users.ts`](../../src/app/actions/users.ts).
  - Replaced module-load-frozen `new Date()` / `new Date().getFullYear()` ceilings with lazy `.refine(...)` predicates in [`src/lib/validations/quilt.ts`](../../src/lib/validations/quilt.ts) (`createUsagePeriodSchema`, `createCurrentUsageSchema`, `endCurrentUsageSchema`) and [`src/app/api/agent/tools/route.ts`](../../src/app/api/agent/tools/route.ts) (`publishedYear`, `printYear`) so long-lived server processes evaluate dates against the current clock.

### 3.2 Authorization, Data Export, Rate Limiting & API Hardening

- **Server Page Module Authorization**: Added `requirePageModuleAccess(await auth(), 'cards')` before loading data in [`src/app/[locale]/cards/overview/page.tsx`](../../src/app/[locale]/cards/overview/page.tsx), [`src/app/[locale]/cards/sold/page.tsx`](../../src/app/[locale]/cards/sold/page.tsx), and [`src/app/[locale]/cards/[id]/edit/page.tsx`](../../src/app/[locale]/cards/%5Bid%5D/edit/page.tsx).
- **Full Settings Export**: Updated [`src/app/api/settings/export/route.ts`](../../src/app/api/settings/export/route.ts) to read via `getExportData()` instead of paginated `getQuilts()` / `getUsageRecords()` calls that truncated exports at 20 rows.
- **CSV Formula Injection Hardening**: Updated `escapeCsvValue` in [`src/lib/export.ts`](../../src/lib/export.ts) to prefix untrusted values beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`, while keeping plain numeric and negative numeric values unquoted as numbers.
- **Rate Limiter Hardening**: Updated [`src/lib/rate-limit.ts`](../../src/lib/rate-limit.ts) to use `Map` instead of a plain object store, call `cleanupTimer.unref?.()`, repair Upstash keys missing TTL (`ttl === -1`), and trim forwarded/real IP headers in `generateKey`.
- **NBA Stats Route**: Updated [`src/app/api/nba/stats/route.ts`](../../src/app/api/nba/stats/route.ts) with `withRateLimit(request, rateLimiters.api, ...)`, Zod input validation (`playerId`, optional `season`), dynamic `getCurrentNbaSeason()`, `apiLogger`, and removal of inline `eslint-disable` and raw internal error leakage.

### 3.3 Transactional DAL Locking & Server Action Hygiene

- [`src/lib/data/cards.ts`](../../src/lib/data/cards.ts): Switched search to `searchAnyColumn`, wrapped `saveCard` and `updateCard` in `db.transaction` with `.limit(1).for('update')` row locks and post-commit `invalidateCardCaches`, refactored `deleteCard` to a single atomic `DELETE ... RETURNING`, and removed dead `*CardRecord` helpers.
- [`src/lib/data/quilts.ts`](../../src/lib/data/quilts.ts): Updated `deleteQuilt` to lock and load inside `db.transaction` (`.limit(1).for('update')`) rather than relying on a cached read prior to the transaction.
- [`src/lib/data/usage.ts`](../../src/lib/data/usage.ts): Updated `updateUsageRecord`, `endUsageRecord`, and `deleteUsageRecord` to lock and inspect rows inside `db.transaction` (`.limit(1).for('update')`).
- [`src/app/actions/cards.ts`](../../src/app/actions/cards.ts) & [`src/app/actions/usage.ts`](../../src/app/actions/usage.ts): Standardized `notFoundErrorResult` / `internalErrorResult` usage and removed the redundant pre-read in `deleteUsageRecordAction`.
- [`src/app/actions/maps.ts`](../../src/app/actions/maps.ts), [`src/app/actions/spirits.ts`](../../src/app/actions/spirits.ts), & [`src/app/actions/antiques.ts`](../../src/app/actions/antiques.ts): Passed Zod-validated filter payloads to `toDataLayerFilters` (`maps` / `spirits`) and added `getAntiquesFiltersSchema` + `sanitizeApiInput` in `getAntiquesAction`.
- [`src/app/actions/upload.ts`](../../src/app/actions/upload.ts): Aligned comment and validation error message to `512KB` (`MAX_STORED_IMAGE_BYTES`) and removed dead synchronous helpers (`validateImageUrl`, `getImageMetadata`) from the `'use server'` module.

---

## 4. UI/UX, Dark Mode, Accessibility & Modern Web Improvements (`ui-ux-pro-max` v2.15.0 + `modern-web-guidance`)

- **Updated UI/UX Audit Tooling**: Upgraded local [`.agent/skills/ui-ux-pro-max`](../../.agent/skills/ui-ux-pro-max/SKILL.md) to upstream `v2.15.0` and combined its design-system / shadcn / Next.js audit with `modern-web-guidance@latest`.
- **Design Tokens, Color Scheme, Reduced Motion & CSS**:
  - In [`src/app/globals.css`](../../src/app/globals.css), removed the CSP-blocked external Google Fonts `@import`, set `color-scheme: light`, `accent-color: var(--primary)`, `--scrollbar-track` / `--scrollbar-thumb`, and standard `scrollbar-color` on `:root` (wrapped WebKit `::-webkit-scrollbar*` fallbacks inside `@supports not (scrollbar-color: auto)`), added pre-JS `@media (prefers-color-scheme: dark)` `:root:not(.light)` `color-scheme: dark` alongside `.dark`, added `::selection` highlighting, `body { line-height: 1.5; }`, and `h1`–`h6 { text-wrap: balance; }`, and replaced the global `* { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }` rule with targeted `@media (prefers-reduced-motion: reduce)` handling.
  - In [`src/styles/mobile.css`](../../src/styles/mobile.css), replaced hardcoded `#1f2937` `@media (prefers-color-scheme: dark)` overrides and `:focus` `#3b82f6` / global `button` borders / `*` 0.01ms animation overrides with `:focus-visible` `var(--ring)`, semantic tokens across mobile cards/inputs/skeletons, scoped reduced-motion rules, and `@media (forced-colors: active), (prefers-contrast: more)` support.
  - In [`src/app/[locale]/layout.tsx`](../../src/app/[locale]/layout.tsx), configured `viewport.colorScheme: 'light dark'` and light/dark `themeColor` entries (`#7c3aed` / `#0f172a`).
- **Navigation, Landmarks, Forms & Heading Hierarchy**:
  - Added Skip-to-Main-Content link (`href="#main-content"`, `t('skipToContent')`) and `<main id="main-content" tabIndex={-1}>` landmark in [`src/components/layout/ConditionalLayout.tsx`](../../src/components/layout/ConditionalLayout.tsx), plus `aria-hidden="true"` on the header search icon in [`src/components/layout/AppHeader.tsx`](../../src/components/layout/AppHeader.tsx).
  - Promoted the login card heading from `<h2>` to `<h1>` for single-`h1` page structure in [`src/app/[locale]/login/page.tsx`](../../src/app/%5Blocale%5D/login/page.tsx) and disabled autocorrect/autocapitalize/spellcheck on email input in [`src/app/[locale]/login/LoginForm.tsx`](../../src/app/%5Blocale%5D/login/LoginForm.tsx).
  - Removed nested interactive `<Button>` inside `<button type="button">` accordion trigger in [`src/components/usage/UsageTimeline.tsx`](../../src/components/usage/UsageTimeline.tsx) and modernized light-only primitives in [`src/components/ui/select.tsx`](../../src/components/ui/select.tsx), [`src/components/ui/loading.tsx`](../../src/components/ui/loading.tsx), and [`src/components/ui/error-boundary.tsx`](../../src/components/ui/error-boundary.tsx).
  - Updated [`src/components/CommandPalette.tsx`](../../src/components/CommandPalette.tsx) (`analytics`/`reports` gated on `'quilts'`; added `spirits`, `paddles`, `antiques`, and `maps` routes) and [`src/components/layout/AppSidebar.tsx`](../../src/components/layout/AppSidebar.tsx) (`text-primary` / `text-destructive` semantic tokens, `aria-hidden="true"`, and `t('auth.login')`).
- **Accessible Sortable Tables & Immutable `toSorted()`**:
  - Updated [`CardListView.tsx`](../../src/app/%5Blocale%5D/cards/components/CardListView.tsx), [`SoldCardListView.tsx`](../../src/app/%5Blocale%5D/cards/components/SoldCardListView.tsx), and [`QuiltListView.tsx`](../../src/app/%5Blocale%5D/quilts/components/QuiltListView.tsx) with `<caption className="sr-only">`, inner `<button type="button">` sort controls inside `<TableHead scope="col" aria-sort={...}>` (omitting `aria-sort` when unsorted), accessible action button `aria-label`s, and dark-mode badge/P&L pairings.
  - Replaced `[...array].sort()` / `.slice().sort()` with ES2023 `Array.prototype.toSorted()` across `CardListView.tsx`, `SoldCardListView.tsx`, [`DashboardAlerts.tsx`](../../src/components/dashboard/DashboardAlerts.tsx), [`src/lib/usage-statistics.ts`](../../src/lib/usage-statistics.ts), and [`src/modules/cards/services/ai-card-service.ts`](../../src/modules/cards/services/ai-card-service.ts), cutting `modern-web-guidance legacy-scan src --json` findings from `11` to `2` intentionally retained items.
- **Dashboard, Glass Panel, Forms & Auxiliary Views**:
  - Updated [`UnifiedCardDashboard.tsx`](../../src/app/%5Blocale%5D/cards/components/UnifiedCardDashboard.tsx) (`useReducedMotion()`, theme tokens, ROI `text-[10px]` label, icon-button `aria-label`s, localized `clickPrompt` and `playerStats` tab), [`GradingAnalysisTab.tsx`](../../src/app/%5Blocale%5D/cards/components/analysis/GradingAnalysisTab.tsx) (dark tokens & `t('grading.retry')`), [`MarketAnalysisTab.tsx`](../../src/app/%5Blocale%5D/cards/components/analysis/MarketAnalysisTab.tsx) (`group-focus-within` exclude controls & Lucide `<Sparkles>`), [`src/app/[locale]/cards/[id]/edit/page.tsx`](../../src/app/%5Blocale%5D/cards/%5Bid%5D/edit/page.tsx) (`bg-card` container), and card form parts `Section{ValueCost,PlayerTeam,Features,GradingCert}.tsx` (Lucide icons replacing section emojis).
  - Updated [`DashboardContent.tsx`](<../../src/app/%5Blocale%5D/(dashboard)/DashboardContent.tsx>), [`WelcomePage.tsx`](<../../src/app/%5Blocale%5D/(dashboard)/WelcomePage.tsx>), [`ModuleSelector.tsx`](<../../src/app/%5Blocale%5D/(dashboard)/modules/ModuleSelector.tsx>), [`glass-panel.tsx`](../../src/components/ui/glass-panel.tsx), [`StatisticsCards.tsx`](../../src/components/dashboard/StatisticsCards.tsx), [`QuickActions.tsx`](../../src/components/dashboard/QuickActions.tsx), [`RecentUsageList.tsx`](../../src/components/dashboard/RecentUsageList.tsx), [`AdvancedFilters.tsx`](../../src/components/quilts/AdvancedFilters.tsx), [`QuiltCard.tsx`](../../src/modules/quilts/ui/QuiltCard.tsx), [`src/modules/cards/utils.ts`](../../src/modules/cards/utils.ts), native `<AlertDialog>` confirmations across module pages, and symmetric keys in [`messages/en.json`](../../messages/en.json) & [`messages/zh.json`](../../messages/zh.json) (`common.skipToContent`, `cards.analysis.clickPrompt`).

---

## 5. Regression Tests & Verification Results

### 5.1 New & Updated Tests

- [`src/__tests__/page-module-authorization.test.ts`](../../src/__tests__/page-module-authorization.test.ts): Added server-page module authorization regression tests for `/cards/overview`, `/cards/sold`, and `/cards/[id]/edit`, plus `@/i18n/routing` and chart/list component mocks.
- [`src/lib/__tests__/quilt-cache-invalidation.test.ts`](../../src/lib/__tests__/quilt-cache-invalidation.test.ts): Updated delete tests to stub `txMock.select` directly, matching transactional `FOR UPDATE` locking inside `deleteQuilt`.
- [`src/lib/__tests__/review-regressions.test.ts`](../../src/lib/__tests__/review-regressions.test.ts): Added 6 targeted tests covering `GET /api/settings/export` full export delegation, `exportToCSV` formula neutralization, `updateCard` transactional slice invalidation, `endUsageRecord` transactional not-found handling, `getAntiquesAction` filter validation, and lazy usage date schema checks.

### 5.2 Verification Commands (in `C:\temp\qms-review-20261127`)

| Check                                                      | Result                                                        | Notes                                                                                                                                                                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run lint:check`                                       | **Passed** (`exit 0`, 0 errors, 0 warnings)                   | Verified with ESLint `9.39.5` after final UI pass                                                                                                                                                                              |
| `npm run type-check`                                       | **Passed** (`exit 0`)                                         | Covers `src/` and `src/__tests__` (`tsc --noEmit`)                                                                                                                                                                             |
| `npm test`                                                 | **Passed** (`34` files, `369` tests)                          | Vitest `5.1.2` (`jsdom` + `vmThreads`, `4.19s`)                                                                                                                                                                                |
| `npm run build`                                            | **Passed** (`exit 0`, `117/117` static pages)                 | Next.js `16.4.6` (Turbopack) with `cacheComponents` + `partialPrefetching`; built with placeholder `postgresql://` `DATABASE_URL` / `BETTER_AUTH_SECRET`                                                                       |
| `npx -y modern-web-guidance@latest legacy-scan src --json` | **2 retained findings** (down from `11`; `364` files scanned) | Cleared `dark-mode` (`mobile.css`) and all 8 `js/copying-array-methods` findings; intentionally retained `lib/formatters.ts:170` (`Temporal` Safari support) and `lib/stats.ts:152` (ES2022 `Record<K, T[]>` prototype safety) |
| `npm audit --json`                                         | **Passed** (`0` vulnerabilities across `833` deps)            | `prod: 273`, `dev: 390`, `optional: 215`, `peer: 9`                                                                                                                                                                            |
| `npm run format:check`                                     | Reported `205` files                                          | Pre-existing Windows CRLF vs `.prettierrc` (`"endOfLine": "lf"`) across repo files; unrelated files were not mass-reformatted                                                                                                  |

---

## 6. Remaining Out-of-Scope Observations

1. **Vitest Native Config Notice**: Vitest 5 / Vite 8 emits an informational warning that `vitest.config.ts` loads ESM syntax as CJS (planned future default `configLoader: 'native'`).
2. **Upstream Tooling Upgrades**: Re-evaluate `eslint@10` and `typescript@7` once `eslint-config-next` and `typescript-eslint` publish matching peer dependency ranges.
3. **Intentionally Retained Legacy Scan Items**: [`src/lib/formatters.ts`](../../src/lib/formatters.ts#L170) (`formatDuration`, `Temporal.Duration` lacks Baseline / Safari support) and [`src/lib/stats.ts`](../../src/lib/stats.ts#L152) (`StatFunctions.groupBy`, `target: ES2022` and public `Record<K, T[]>` object-prototype compatibility).
