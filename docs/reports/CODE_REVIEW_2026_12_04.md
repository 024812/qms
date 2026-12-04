# QMS Full-Stack Code Review Report (2026-12-04)

- **Review Date**: `2026-12-04`
- **Project**: QMS (家庭物品管理系统, `qms-app@2026.12.4`)
- **Isolated Verification Environment**: `C:\temp\qms-review-20261204` (preserving the OneDrive exclusion rule)
- **Standards Referenced**:
  - Official framework best practices via **Context7 MCP** (Next.js `16.5` `cacheComponents` / `partialPrefetching` / `updateTag` vs `revalidateTag` / `unstable_rethrow` / `proxy.ts`, React `19.3` & React Compiler lint rules, Better Auth `1.7`, Drizzle ORM `0.45` array index syntax, Zod `4.6` top-level format validators & `z.strictObject`, Tailwind CSS `4.3` `@theme inline` & `@utility`, `next-intl` `4.16` `hasLocale`)
  - Project architecture standard: [`docs/architecture/MODULE_BLUEPRINT_V3.md`](../architecture/MODULE_BLUEPRINT_V3.md)
  - UI/UX & Modern Web standards: `.agent/skills/ui-ux-pro-max` + **Modern Web Guidance** (`modern-web-guidance@latest`)

---

## 1. Executive Summary

A comprehensive full-stack review, dependency/CVE refresh, security hardening, and UI/UX modernization pass was completed across QMS and verified in `C:\temp\qms-review-20261204`.

- **Security & Dependencies**: Eliminated a newly published **Critical** vulnerability in `cross-spawn` (`GHSA-ghv9-86vm-4v8m`, Windows batch command injection) via `overrides`, upgraded all 15 compatible outdated packages (`next@16.5.0`, `eslint-config-next@16.5.0`, `better-auth@1.7.29`, `next-intl@4.16.3`, `@neondatabase/serverless@1.2.2`, `lucide-react@1.87.0`, `openai@7.69.0`, `recharts@3.11.3`, `tailwind-merge@3.7.3`, `vite@8.4.1`, etc.), pruned 3 unused packages (`@radix-ui/react-toast`, `@axe-core/react`, `eslint-import-resolver-typescript`) and 3 dead `overrides`, achieving `0` audit vulnerabilities across `838` dependencies.
- **Backend & Architecture Hardening**: Fixed admin-to-member disclosure in Agent `settings.read`, route-parameter ID overwrites in 4 REST endpoints, `azureOpenAIEndpoint` SSRF & deployment path traversal, missing image URL validation in 4 collection schemas, `/sw.js` being redirected by `src/proxy.ts`, missing `quilts` module auth on `getDashboardStatsAction`, password trimming in `changePasswordAction`, CSP-blocked inline `onclick` handlers in `public/clear-cache.html`, missing lock/conflict check in `createUsageRecord`, and blueprint/runtime cache-tag divergence.
- **Modern Stack Alignment**: Migrated all 19 Drizzle `pgTable` index callbacks to Drizzle `0.45` array syntax, migrated deprecated Zod v3 validators (`z.string().url/email/uuid`, `.strict()`) to Zod v4 (`z.url/email/uuid`, `z.strictObject`), adopted `next-intl` v4 `hasLocale` and Next.js 16 `unstable_rethrow`, removed obsolete `ignoreDeprecations: "6.0"` from `tsconfig.json` and `dev:turbo` from `package.json`, and re-enabled 4 React Compiler ESLint rules (`purity`, `refs`, `static-components`, `incompatible-library`).
- **UI/UX & Styling Modernization**: Removed 82 colliding/dead classes from `src/app/globals.css` `@layer utilities` (unblocking Tailwind v4 `@theme inline` radii/shadows across 64+ files), restored pre-JS `@media (prefers-color-scheme: dark)` parity, removed dead `src/styles/mobile.css` (fixing double focus rings), replaced broken `useToast()` with Sonner + theme-synced `<ThemedToaster />`, fixed empty-state `<QuiltDialog />` mounting and render-time `next/dynamic`, fixed `UnifiedCardDashboard` sticky header overlap and `CardImageUpload` / `MapDetail` / `UsageStatistics` / `MonthlyChart` dark-mode breakage, fixed `AppBreadcrumb` locale-safe navigation, added `[locale]/{loading,error,not-found}.tsx` route boundaries, and improved keyboard/ARIA accessibility.

---

## 2. Dependencies & Security Audit

### 2.1 Upgraded Dependencies (`package.json` & `package-lock.json`)

| Package | Before | After | Notes |
|---|---|---|---|
| `next` / `eslint-config-next` | `^16.4.6` | `^16.5.0` | Latest Next.js 16.5 |
| `better-auth` | `^1.7.28` | `^1.7.29` | Latest Better Auth |
| `next-intl` | `^4.16.2` | `^4.16.3` | Latest App Router i18n |
| `@neondatabase/serverless` | `^1.2.1` | `^1.2.2` | Latest Neon driver |
| `@hookform/resolvers` | `^7.0.9` | `^7.0.10` | Latest resolver |
| `lucide-react` | `^1.81.0` | `^1.87.0` | Latest icons |
| `openai` | `^7.65.0` | `^7.69.0` | Latest OpenAI SDK |
| `recharts` | `^3.11.1` | `^3.11.3` | Latest charts |
| `tailwind-merge` | `^3.7.1` | `^3.7.3` | Latest TW4 class merge |
| `ws` | `^8.23.0` | `^8.23.1` | Latest WS |
| `vite` / `@vitejs/plugin-react` | `^8.4.0` / `^6.3.0` | `^8.4.1` / `^6.3.1` | Latest Vite 8 test stack |
| `prettier` / `lint-staged` | `^3.10.1` / `^17.6.2` | `^3.10.2` / `^17.6.3` | Latest tooling |

- **Removed Unused Packages**: `@radix-ui/react-toast`, `@axe-core/react`, `eslint-import-resolver-typescript`.
- **Overrides Cleanup**: Added `"cross-spawn": "^7.1.0"` (fixes **Critical** `GHSA-ghv9-86vm-4v8m`); removed dead overrides for `rollup`, `glob`, and `minimatch@9.0.9`.
- **Deliberate Upstream Holds** (`npm outdated --include=dev --json`):
  - `eslint` (`9.39.5` vs `10.16.0`): `eslint-config-next@16.5.0` still pulls `eslint-plugin-react@7.37.5`, `eslint-plugin-import@2.32.0`, and `eslint-plugin-jsx-a11y@6.10.2`, whose peer ranges cap at ESLint 9.
  - `typescript` (`6.0.3` vs `7.0.2`): `eslint-config-next@16.5.0` and `typescript-eslint@8.74.0` declare `peer typescript >=4.8.4 <6.1.0`.

---

## 3. Backend, Security & Stack Modernization Fixes

1. **Agent `settings.read` Admin Scoping & Replay Audit** ([`src/app/api/agent/tools/route.ts`](../../src/app/api/agent/tools/route.ts), [`src/lib/agent/scopes.ts`](../../src/lib/agent/scopes.ts)): Restricted `databaseStats` and `systemInfo` in `settings.read` to callers holding `*` or `admin:settings`, and audited 409 idempotency conflicts as `action: 'conflict', success: false` instead of `replay, success: true`.
2. **Route Parameter ID Overwrite Hardening**: Reordered spreads so URL `[id]` always wins over JSON body in [`src/app/api/quilts/[id]/route.ts`](../../src/app/api/quilts/%5Bid%5D/route.ts), [`src/app/api/quilts/[id]/status/route.ts`](../../src/app/api/quilts/%5Bid%5D/status/route.ts), [`src/app/api/antiques/[id]/route.ts`](../../src/app/api/antiques/%5Bid%5D/route.ts), and [`src/app/api/paddles/[id]/route.ts`](../../src/app/api/paddles/%5Bid%5D/route.ts) (plus strict JSON-object validation on paddles PATCH).
3. **Azure OpenAI SSRF & Deployment Hardening** ([`src/app/actions/cards.ts`](../../src/app/actions/cards.ts), [`src/modules/cards/services/ai-card-service.ts`](../../src/modules/cards/services/ai-card-service.ts)): Enforced HTTPS and Azure AI/OpenAI hostname allowlists (`*.openai.azure.com`, `*.cognitiveservices.azure.com`, `*.services.ai.azure.com`) plus strict deployment name regex (`^[A-Za-z0-9._-]{1,128}$`).
4. **Collection Image Validation & Zod v4 Migration**: Adopted shared `imageReferenceSchema` / `attachmentImagesSchema` across [`antiques/schema.ts`](../../src/modules/antiques/schema.ts), [`maps/schema.ts`](../../src/modules/maps/schema.ts), [`paddles/schema.ts`](../../src/modules/paddles/schema.ts), and [`spirits/schema.ts`](../../src/modules/spirits/schema.ts) (blocking `javascript:`, `file:`, and SVG data URLs), and migrated deprecated Zod v3 validators (`z.string().url/email/uuid`, `.strict()`) across schemas, [`src/lib/env.ts`](../../src/lib/env.ts), [`src/app/actions/auth.ts`](../../src/app/actions/auth.ts), and [`src/app/actions/users.ts`](../../src/app/actions/users.ts).
5. **Proxy, Service Worker & Auth Hygiene**: Excluded `/sw.js` in [`src/proxy.ts`](../../src/proxy.ts), tightened `/api` prefix matching, normalized `activeModules` in [`src/auth.ts`](../../src/auth.ts), updated [`src/__tests__/proxy.matcher.test.ts`](../../src/__tests__/proxy.matcher.test.ts) to test the live exported matcher, switched [`src/app/actions/auth.ts`](../../src/app/actions/auth.ts) to public `unstable_rethrow` from `next/navigation`, preserved percent-encoded query strings in [`src/lib/redirect-validation.ts`](../../src/lib/redirect-validation.ts), enforced `requireModuleAccess(session, 'quilts')` in [`src/app/actions/dashboard.ts`](../../src/app/actions/dashboard.ts), enforced `requireApiModule('cards')` + `AbortSignal.timeout(10_000)` in [`src/app/api/nba/stats/route.ts`](../../src/app/api/nba/stats/route.ts), and stopped trimming passwords in [`src/app/actions/settings.ts`](../../src/app/actions/settings.ts).
6. **Usage DAL Integrity & Cache Parity**: Added row-locked active-record conflict detection (`ConflictError`) to `createUsageRecord` and `quiltsCacheTags.root` to `getUsageRecordsWithQuilts` in [`src/lib/data/usage.ts`](../../src/lib/data/usage.ts) (mapped to `conflictErrorResult` in [`src/app/actions/usage.ts`](../../src/app/actions/usage.ts)). Unified [`src/modules/core/blueprint.ts`](../../src/modules/core/blueprint.ts) to re-export `createModuleCacheTags` from `./cache-tags` and removed dead `src/lib/card-value-tracking.ts`.
7. **Drizzle 0.45, `next-intl` v4, TypeScript 6 & PWA**: Migrated all 19 `pgTable` index callbacks in [`src/db/schema.ts`](../../src/db/schema.ts) to Drizzle 0.45 array syntax and exported `Paddle`/`MapRecord`/`Spirit` types; adopted `hasLocale` and validated locale before `setRequestLocale` in [`src/i18n/request.ts`](../../src/i18n/request.ts) and [`src/app/[locale]/layout.tsx`](../../src/app/%5Blocale%5D/layout.tsx); removed `"ignoreDeprecations": "6.0"` from [`tsconfig.json`](../../tsconfig.json) and obsolete `dev:turbo` from [`package.json`](../../package.json); replaced CSP-blocked `onclick=` handlers in [`public/clear-cache.html`](../../public/clear-cache.html) and aligned [`public/manifest.json`](../../public/manifest.json) theme colors and icon purposes.

---

## 4. UI/UX, Tailwind CSS v4, Dark Mode & React 19 Fixes

1. **Tailwind CSS v4 & Dark Mode Integrity**:
   - Cleaned [`src/app/globals.css`](../../src/app/globals.css): restored pre-JS `@media (prefers-color-scheme: dark)` `:root:not(.light)` dark tokens, removed 82 dead/colliding `@layer utilities` classes (fixing `.rounded-lg`/`.rounded-xl`/`.shadow-*`/`.backdrop-blur-*` across 64+ files), migrated `.animate-shimmer` to `@utility animate-shimmer` with subtle contrast, and scoped WebKit scrollbar fallback inside `@supports not (scrollbar-color: auto)`.
   - Removed dead `src/styles/mobile.css` (fixing double focus rings on `<1024px` viewports) and dead `src/components/mobile/MobileAppWrapper.tsx`.
   - Added [`src/components/providers/ThemedToaster.tsx`](../../src/components/providers/ThemedToaster.tsx) so Sonner toasts sync with `next-themes`, and fixed [`src/components/providers/QueryProvider.tsx`](../../src/components/providers/QueryProvider.tsx) (`mutations.retry: false` + locale-aware toast titles).
   - Fixed invalid `hsl(var(--...))` wrappers on HEX CSS tokens in [`src/components/cards/MonthlyChart.tsx`](../../src/components/cards/MonthlyChart.tsx) and [`src/components/ui/sidebar.tsx`](../../src/components/ui/sidebar.tsx), plus removed Tailwind v3 `bg-opacity-50` in [`src/components/quilts/ImageUpload.tsx`](../../src/components/quilts/ImageUpload.tsx).
2. **Critical UI Bugs & React Compiler Compliance**:
   - Fixed empty-state `<QuiltDialog />` mounting in [`src/app/[locale]/quilts/_components/QuiltsPageClient.tsx`](../../src/app/%5Blocale%5D/quilts/_components/QuiltsPageClient.tsx).
   - Hoisted `next/dynamic(() => import('./ImageUpload'))` out of render in [`src/components/quilts/QuiltDialog.tsx`](../../src/components/quilts/QuiltDialog.tsx) (fixing remount-on-keystroke thrashing) and matched `id="season"` on `<SelectTrigger>`.
   - Migrated all 6 broken `useToast` / `useToastContext` callers (`UsersPageClient`, `ModuleSelector`, `CardDetailActions`, `ImportPreview`, `ImportUpload`, `UsageTracker`) to Sonner (`@/lib/toast`) and deleted dead `src/hooks/useToast.tsx`, `src/components/ui/toast.tsx`, and `src/components/ui/toaster.tsx`.
   - Replaced `import * as LucideIcons` in [`ModuleSelector.tsx`](<../../src/app/%5Blocale%5D/(dashboard)/modules/ModuleSelector.tsx>) with explicit icon imports and `router.refresh()`.
   - Fixed React Compiler `purity` & `useSyncExternalStore` patterns in [`sidebar.tsx`](../../src/components/ui/sidebar.tsx), [`UsageStatistics.tsx`](../../src/components/usage/UsageStatistics.tsx), [`theme-toggle.tsx`](../../src/components/ui/theme-toggle.tsx), and [`useMobile.ts`](../../src/hooks/useMobile.ts), re-enabling `react-hooks/purity`, `react-hooks/refs`, `react-hooks/static-components`, and `react-hooks/incompatible-library` in [`eslint.config.mjs`](../../eslint.config.mjs).
3. **Aesthetic Unification, Navigation & Accessibility**:
   - Modernized [`CardImageUpload.tsx`](../../src/components/cards/CardImageUpload.tsx) (light/dark semantic tokens + reduced-motion), [`UnifiedCardDashboard.tsx`](../../src/app/%5Blocale%5D/cards/components/UnifiedCardDashboard.tsx) (`sticky top-16 z-30` below `AppHeader`, monochrome ink CTA, clean hairline panels, `tabular-nums`), [`cards/overview/page.tsx`](../../src/app/%5Blocale%5D/cards/overview/page.tsx) (`<Card>` + `tabular-nums` + dark P&L), [`login/page.tsx`](../../src/app/%5Blocale%5D/login/page.tsx) (`min-h-dvh` + `LanguageSwitcher` & `ThemeToggle`), [`WelcomePage.tsx`](<../../src/app/%5Blocale%5D/(dashboard)/WelcomePage.tsx>) (per-link `group/link` arrow hover), [`AnalyticsPageClient.tsx`](../../src/app/%5Blocale%5D/analytics/_components/AnalyticsPageClient.tsx) (removed legacy purple gradient), [`MapDetail.tsx`](../../src/modules/maps/ui/MapDetail.tsx), [`MapsPageClient.tsx`](../../src/app/%5Blocale%5D/maps/_components/MapsPageClient.tsx) (removed nested interactive button + dark tokens), and [`WeatherForecast.tsx`](../../src/components/weather/WeatherForecast.tsx) (snow icon contrast + responsive skeleton).
   - Upgraded [`AppBreadcrumb.tsx`](../../src/components/layout/AppBreadcrumb.tsx) to locale-safe `next-intl` `<Link>` and non-clickable `/admin` segment.
   - Added localized App Router boundaries: [`src/app/[locale]/loading.tsx`](../../src/app/%5Blocale%5D/loading.tsx), [`src/app/[locale]/error.tsx`](../../src/app/%5Blocale%5D/error.tsx), and [`src/app/[locale]/not-found.tsx`](../../src/app/%5Blocale%5D/not-found.tsx).
   - Fixed icon-only button `aria-label`s in `UsersPageClient`, `CardsPageClient`, `ImageViewerDialog`, and `ChangePasswordDialog` (plus missing `common.tryAgain` i18n key bug), adding symmetric `common.show`/`common.hide` keys to [`messages/en.json`](../../messages/en.json) and [`messages/zh.json`](../../messages/zh.json).

---

## 5. Verification Results (`C:\temp\qms-review-20261204`)

| Check | Result | Notes |
|---|---|---|
| `npm run lint:check` | **Passed** (`exit 0`, 0 errors, 0 warnings) | ESLint `9.39.5` + `eslint-config-next@16.5.0`; 4 React Compiler rules newly enabled |
| `npm run type-check` | **Passed** (`exit 0`) | TypeScript `6.0.3` without `ignoreDeprecations` |
| `npm test` | **Passed** (`35` suites, `376` tests) | Vitest `5.1.2` (`jsdom` + `vmThreads`, `4.56s`), incl. new [`review-20261204-regressions.test.ts`](../../src/lib/__tests__/review-20261204-regressions.test.ts) |
| `npm run build` | **Passed** (`exit 0`, `117/117` pages) | Next.js `16.5.0` (Turbopack) with `cacheComponents` + `partialPrefetching` |
| `npm audit --json` | **Passed** (`0` vulnerabilities / `838` deps) | Critical `cross-spawn` CVE resolved |

---

## 6. Remaining Follow-Up Backlog (Lower Priority / Architectural Choices)

1. **Self-Service Module Subscription vs. Agent Scopes**: Decide whether `subscribeToModule` (`src/app/actions/modules.ts`) should remain open to all family members (with Agent `write:<id>` inherited) or be restricted to admins / separated into `allowedModules` vs. `activeModules`.
2. **Auth Rate Limiting**: Add rate limiting to `loginUser`, `changePasswordAction`, and `/api/auth/[...all]` (note: Better Auth has built-in `rateLimit` config support).
3. **Remaining React 19 / UI Polish**:
   - Migrate remaining 14 `src/components/ui/*` primitives from `React.forwardRef` to React 19 `ref`-as-prop.
   - Refactor the remaining 8 dialog/filter `useEffect` resets to `key`-based remounting so `react-hooks/set-state-in-effect` can be enabled, then evaluate `reactCompiler: true` in `next.config.ts`.
   - Complete i18n migration for remaining hardcoded strings (`AnalyticsPageClient`, `admin/settings`, `CardSettingsPageClient`, `ImportPreview`/`ImportResults`, `module.description`, and `generateMetadata` in `[locale]/layout.tsx`).
   - Retire legacy `src/lib/repositories/system-settings.repository.ts` by routing `settings.ts` and `modules/cards/services/*` directly through the DAL.
   - Standardize collection pages (`Paddles`, `Antiques`, `Maps`, `Spirits`) onto shadcn `<Input>`/`<Select>`/`<EmptyState>` and `next/image`.
   - Re-evaluate `eslint@10` and `typescript@7` once `eslint-config-next` and `typescript-eslint` publish matching peer ranges.
