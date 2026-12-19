# QMS Project Summary

当前版本：`2026.12.19`

## 当前定位

QMS 是一个面向家庭共享使用的物品管理系统。系统刻意采用家庭级共享数据模型，不按登录用户隔离业务数据；认证用于保护访问入口、角色权限、模块开关和外部 Agent API key。

> **Review 决策记录：家庭业务数据不做用户级隔离。** `quilts`、`cards`、`usage`、统计和报表属于同一家庭的共享数据集。查询没有按 `userId` 过滤是明确的产品设计，不应在后续 review 中作为越权漏洞重复提交。只有账户私有数据（会话、密码、个人 API key）必须按用户隔离；角色、模块权限和外部入口仍必须鉴权。

项目当前的重点是保持模块可复制、数据入口清晰、部署流程可验证。`quilts` 和 `cards` 是第一批标准化模块。

## 当前架构

### 页面结构

- 页面位于 `src/app/[locale]/**`。
- 首屏数据优先在 Server Component 中获取。
- 交互状态下沉到模块私有 `_components/*`。
- 内部 UI 主要通过 Server Actions 和 canonical data layer 读写数据。

### API-first 与 Web UI

- 新模块必须同时提供正式 `/api/<module>`、`/api/<module>/<id>` 数据管理 API 和可用的 Web UI。
- API 与 Web UI 共享同一套 schema、授权、canonical DAL、事务、缓存标签和业务错误语义。
- Web UI 的 Server Page 负责首屏读取，Client Shell 负责交互，mutation 使用 Server Action；Web UI 不通过 HTTP 自调用自己的 API。
- API 负责稳定的 JSON envelope、HTTP 状态码、分页/筛选/排序契约、限流、幂等和 OpenAPI 文档。

### 数据真相源

- 每个模块只保留一个 canonical data layer：`src/lib/data/<module>.ts`。
- 每个模块只保留一个 canonical server action surface：`src/app/actions/<module>.ts`。
- `/api/**` 主要用于兼容、外部集成、健康检查或明确的 HTTP surface，不作为内部 UI 的默认读写路径。

### 数据库与迁移

- 生产和开发迁移目标均为 Neon Postgres。
- 不使用本地 `localhost:5432` 数据库作为本项目迁移目标。
- Drizzle schema 位于 `src/db/schema.ts`，SQL migrations 位于 `drizzle/`。
- 当前 Neon 迁移历史已应用到 `0011_harden_legacy_tables_and_cleanup`（含历史表/列清理、主键与时间戳默认值加固、Quilt 编号序列/单活跃使用记录唯一索引、新模块建表与扩展字段，以及补齐历史 `"QuiltStatus"` 枚举中的 `'LOST'` 值）。
- 历史 `src/lib/repositories/*` 与 `analysis-cache-service.ts` 已全面退役，`system_settings` 与统计查询全部收敛到 `src/lib/data/`。
- 标准迁移命令是 `npm run db:migrate`。

### 缓存策略

- 服务端共享数据使用 Next.js 16 的 `use cache`、`cacheLife`、`cacheTag` 和提交后立即失效 `revalidateTag(tag, { expire: 0 })`（保证 read-your-own-writes 语义）。
- 客户端保留 TanStack React Query 包装层，主要负责交互态、局部同步和用户体验。

### 路由与认证

- Next.js 16 路由保护使用 `src/proxy.ts`。
- Better Auth 负责登录、会话和认证表；公开注册已关闭，账号只能由管理员创建。
- 用户角色和启用模块保存在 `users.preferences`。
- 家庭共享业务数据不按用户隔离，这是产品设计，不是待修复问题。

### Agent API

- 外部 AI agent 使用 `/api/agent/openapi.json` 获取受限 OpenAPI 描述。
- 所有 agent 工具调用集中到 `/api/agent/tools`。
- 写入操作必须提供 `confirm=true` 和 `idempotencyKey`，也可以使用 `dryRun=true` 预览计划。
- 已成功写入的 `idempotencyKey` 会记录到 `agent_idempotency_keys`，重复请求可以安全重放。
- Agent API keys 存为数据库哈希，继承创建者的角色和模块权限，不暴露通用数据库访问能力。
- 每次 Agent 调用都绑定 API key 所属 `userId`；审计日志的 `userId` 和 metadata 中的 `actorUserId` 用于追踪责任主体。该绑定用于权限继承和审计，不改变家庭业务数据共享模型。

## 2026.12.19 全面架构审查、历史清理与模块标准化

- **Neon 迁移 `0011` 与数据清理**：在完整备份历史表后应用 `drizzle/0011_harden_legacy_tables_and_cleanup.sql`，补齐 `quilts`/`system_settings`/`users` 默认值，移除废弃列与 5 张历史空表，清理过期 `agent_idempotency_keys`，并退役 `src/lib/repositories/*` 与 `analysis-cache-service.ts`（删除 38 个无引用过时文件与 `/register`、`/api/nba/stats` 路由）。
- **端到端契约与可靠性加固**：统一 10 个 Server Action 的 `401 UNAUTHORIZED` / `403 FORBIDDEN` 语义与 UUID 校验，为全部 6 个模块 REST 路由接入 `rateLimiters.api` 限流，修复球星卡空白数字/图片字段误转 `0`、文玩编辑 `attachmentImages` 校验、`ActionClientError` 状态透传、非管理员设置页越权请求、使用记录编辑刷新、Agent `cards.update` 局部更新与 `maps.search` 省市筛选及 30 天幂等键自动清理。
- **跨模块标准化与现代 Web 实践**：在 `ModuleItemDialog` 接入统一的本地 WebP 压缩上传与外链图片组件 `ModuleImageField`（`spirits`/`paddles`/`antiques`/`maps` 与 `quilts`/`cards` 能力拉齐）；统一 `formatOptionalCurrency` 零值币种格式化与 6 模块 `types.ts`；将全部 DAL 写失效升级为 `revalidateTag(tag, { expire: 0 })`；完成无障碍键盘卡片导航、`aria-sort` 表格排序、`fetchPriority="high"`/`loading="lazy"`、生产 CSP `upgrade-insecure-requests` 及触屏 44px 点击热区增强，新增 6 模块枚举一致性测试与回归测试（`42` 套件 / `445` 测试通过、`114/114` 页面构建通过、`npm audit` 0 漏洞）。

## 2026.12.19 默认隐藏终态与跨模块一致性修复重点

- 统一全 6 个集合模块的默认列表可见性规则：未显式按状态筛选且未开启包含开关时，`spirits` 默认排除 `status IN ('EMPTY', 'SOLD')` 与 `bottleStatus = 'EMPTY'`（`includeInactive`），`paddles` / `antiques` / `maps` / `cards` 默认排除 `SOLD`（`includeSold`），`quilts` 默认排除 `LOST`（`includeLost`）；六个模块列表页统一提供无障碍切换开关与状态提示，REST API 与 Agent API / OpenAPI 同步支持并文档化。
- 为藏酒写入增加 `resolveSyncedSpiritStatuses` 自动保持 `status` 与 `bottleStatus` 一致（允许 `SOLD + SEALED`）；修复 `GET /api/cards` 无查询参数时反转 `includeSold` 的缺陷、`getCardStats().totalCards` 计入已售出的问题及 `CardsPageClient` 条件查询误命中 `initialData` 缓存的问题，并在 `CardToolbar` 补齐 `OTHER` / `SGC` / `CGC` / `GRADING` / `DISPLAY` 与已售开关。
- 将 `QuiltsPageClient` 的防抖搜索、受控 `AdvancedFilters`、服务端排序、分页及 `includeLost` 完整接入服务端查询并透传状态变更日期；仪表盘、报表与数据库统计完整纳入 `LOST` 口径；补齐 `paddles` / `maps` / `quilts` Server Page 枚举白名单、文玩/地图 `hasMore` 与 `soldDate` 归一化、底板与文玩详情页扩展字段展示、模块估值排除终态以及 `TOOL` / `ATLAS` 标签和 `¥` 币种格式（`40` 套件 / `432` 测试通过、`118/118` 页面构建通过）。

## 2026.12.14 API 增强与修复重点

- 新增通用图片上传与附件绑定接口 `POST` / `DELETE /api/upload`（`src/lib/image-upload.ts`、`src/app/api/upload/route.ts`），支持 `multipart/form-data` 与 JSON Base64、魔数校验、Web Session 与 Agent Bearer 双鉴权，覆盖全部 6 个已注册模块。
- 为 Agent API 新增被子历史使用记录的查询、编辑与删除工具（`usage.get`、`usage.update`、`usage.delete`），补齐 `dryRun` 原记录预览、日期范围校验、领域错误 `400`/`404`/`409` 状态码映射及审计日志 `Date` ISO 序列化，并同步更新 OpenAPI 与 `public/AGENT_API.md` / `docs/API_REFERENCE.md`。
- 修复 `updateQuiltSchema` 对 `currentStatus` 隐式注入默认值 `'STORAGE'` 导致仅修改备注等局部更新误中断使用中记录的 Bug，并支持传 `null` 清空可空字段；为 `updateUsageRecord` 重开历史记录补齐 `FOR UPDATE` 活跃冲突行锁与 REST `/api/usage/[id]` 的 `PATCH` / `usageType` / `409` 支持（`38` 套件 / `402` 测试通过、`118/118` 页面构建通过）。

## 2026.12.9 UI 体系与外壳升级重点

- 确立深色优先（`defaultTheme="dark"`，`storageKey="qms-theme-v2"`）的现代 SaaS 视觉体系（Linear / Vercel / Raycast 风格）：三层黑曜石玻璃纵深色板（`#07080b` 外壳 -> `#0b0d12` 悬浮画布 -> `#11141c` 卡片）、半透明细高光边框、顶部 `1px` 镜面内高光、`ambient-glow` / `bg-grid-subtle` / `surface-glass` 工具类（统一采用 `color-mix(in oklab, ...)` 并提供 `@media (prefers-contrast: more)` 高对比增强），同步升级 `Button`、`Card`（新增 `glass` 变体）、`Input`、`Badge`、`Tabs`、`Dialog`、`DropdownMenu`。
- 重构内嵌悬浮画布外壳（`Sidebar variant="inset"` + `SidebarInset`，修复双层 `<main>` 地标嵌套并支持 `md:overflow-clip` 吸顶兼容）：将侧边栏整合为紧凑 `13px` **工作台 / 收藏模块 / 系统管理** 三组结构，内置立体品牌徽标、`⌘K` 快速搜索触发器、单路由模块一键直达与底部悬浮用户菜单；升级 `h-12` 毛玻璃顶栏、响应式面包屑、语言/主题一体化控制舱以及带快捷键提示底栏的 Raycast 风格命令面板。
- 重塑聚光灯渐隐网格登录页（单层毛玻璃认证卡）与首页智能工作台（环境光晕欢迎横幅、内联 `⌘K` 跳转栏、带专属宝石色微光与内嵌子路由托盘的 Bento 模块卡片），补齐 `messages/{en,zh}.json` 双语词条并在 `C:\temp\qms-review-20261204` 通过全量验证（`lint:check` 0/0、`type-check` 0、`35` 套件 / `376` 测试、`117/117` 页面构建通过）。

## 2026.12.4 升级与加固重点

- 消除 `cross-spawn` 严重漏洞（`GHSA-ghv9-86vm-4v8m`），升级 15 个依赖至最新稳定版（Next.js `16.5.0`、Better Auth `1.7.29`、next-intl `4.16.3`、`@neondatabase/serverless` `1.2.2`、`lucide-react` `1.87.0` 等，`npm audit` 0 漏洞），移除未使用依赖与过时 `dev:turbo`。
- 修复 Agent `settings.read` 权限泄露、4 处 REST 路由 ID 覆盖、Azure OpenAI SSRF、4 个收藏模块图片校验缺失、`/sw.js` 被 proxy 重定向、`getDashboardStatsAction` 缺少 `quilts` 权限、`createUsageRecord` 并发冲突锁及 `clear-cache.html` CSP 拦截；迁移全部 19 张 Drizzle 表至数组索引语法与 Zod v4 顶层校验器，重新启用 4 条 React Compiler ESLint 规则。
- 清理 `globals.css` 82 个冲突/废弃工具类、恢复 JS 加载前暗色 token、移除失效 `mobile.css` 与 `useToast` 并接入主题同步 `<ThemedToaster />`、修复空态 `<QuiltDialog />` 与 render 内 `next/dynamic`、统一 `CardImageUpload` / `UnifiedCardDashboard` / `cards/overview` / `MapDetail` / `MapsPageClient` / `AppBreadcrumb` / `LoginPage` 视觉与无障碍，补齐 `[locale]/{loading,error,not-found}.tsx`（`35` 个测试文件 / `376` 项测试、`117/117` 页面构建通过）。

## 2026.11.27 升级与加固重点

- 完成全栈依赖升级与零漏洞治理（Next.js `16.4.6`、React `19.3.1`、Better Auth `1.7.28`、Drizzle ORM `0.45.4`、Zod `4.6.7`、next-intl `4.16.2`、`npm audit` 0 漏洞），启用 `partialPrefetching` 与延迟日期 schema 校验。
- 强化 `/cards` 子页面服务端模块授权、全量设置导出、CSV 公式注入转义、限流器、`GET /api/nba/stats` 校验及 `cards`/`quilts`/`usage` DAL 行锁事务与提交后缓存失效。
- 升级本地 `.agent/skills/ui-ux-pro-max` 至 `v2.15.0` 并联合 `Modern Web Guidance` 完成 UI、深色模式、无障碍（skip link、`aria-sort` 表格排序、表单输入属性、`prefers-reduced-motion`）、ES2023 `toSorted()` 与双语键改造（`34` 个测试文件 / `369` 项测试通过）。

## 2026.9.11 收口重点

- 将新模块标准明确为 API-first + Web UI：计划中的 `paddles`、`antiques`、`maps`、`spirits` 必须同时提供 API 和管理界面。
- API、Web UI、Server Actions、Agent tools 共享模块 schema、权限、DAL 和数据不变量。

- 关闭公开注册页面、Server Action 和 `/api/auth/sign-up/*` 服务端入口，仅保留管理员创建账号。
- 为 AI、天气、旧 items actions 和兼容 API 补齐会话校验、限流、输入边界与错误脱敏。
- 将 Quilt 状态与使用记录变更收敛到事务路径，并在数据库层限制每个 Quilt 只能有一条活跃记录。
- 增加管理员专用 `.xlsx` 导入预览与确认流程，限制文件大小并检测重复数据。
- 删除被追踪的生产环境文件，统一图片、附件、日期和请求体校验。
- 补齐 PWA manifest 与安全的静态资源 Service Worker，修复 i18n 和移动端缩放问题。
- 整理文档目录，将架构、指南、报告和历史资料分开维护。

## 新模块复制时的最小模板

1. 在 `src/modules/<module>/` 放入 `blueprint.ts`、`schema.ts`、`types.ts`。
2. 在 `src/lib/data/<module>.ts` 实现唯一的数据读写与缓存失效。
3. 在 `src/app/actions/<module>.ts` 暴露唯一的内部 action 入口。
4. 在 `src/app/[locale]/<module>/page.tsx` 建立 server page shell。
5. 在 `src/app/[locale]/<module>/_components/*` 放置 client shell 和交互组件。
6. 为模块定义清晰的 cache tags 和 query keys。

## 持续约束

- 不新增第二套并行 repository 或 cached repository。
- 不让页面重新直接拼装数据库查询。
- 不让内部 UI 重新依赖 `/api/**` 作为主路径。
- 数据库迁移默认指向 Neon，不指向本地 PostgreSQL。
- 文档更新必须和 `package.json` 版本、根 README、`docs/README.md`、`CHANGELOG.md` 同步。
