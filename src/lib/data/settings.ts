import { randomUUID } from 'node:crypto';
import packageJson from '../../../package.json';

import { countQuilts } from '@/lib/data/quilts';
import { getSimpleUsageStats } from '@/lib/data/stats';
import {
  authAccount,
  authSession,
  db,
  type Tx,
  users,
  quilts,
  usageRecords,
  systemSettings,
} from '@/db';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { dbLogger } from '@/lib/logger';
import { cacheLife, cacheTag, revalidateTag } from 'next/cache';
import { and, eq, sql } from 'drizzle-orm';
import { settingsCacheTags } from '@/modules/core/cache-tags';

import type {
  AppSettings,
  ChangePasswordInput,
  DatabaseStats,
  ExportData,
  SystemInfo,
  UpdateAppSettingsInput,
} from '@/lib/types/settings';

export interface CardSettingsData {
  azureOpenAIApiKey: string;
  azureOpenAIEndpoint: string;
  azureOpenAIDeployment: string;
  ebayAppId: string;
  ebayCertId: string;
  ebayDevId: string;
  rapidApiKey: string;
  tavilyApiKey: string;
}

export type UpdateCardSettingsData = CardSettingsData;

// ============================================================================
// System Settings Low-Level Helpers (replaces legacy SystemSettingsRepository)
// ============================================================================

export async function getSetting(key: string, tx?: Tx): Promise<string | null> {
  const d = tx || db;
  const rows = await d
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, key))
    .limit(1);

  return rows[0]?.value || null;
}

export async function setSetting(
  key: string,
  value: string,
  description?: string,
  tx?: Tx
): Promise<void> {
  const d = tx || db;
  const now = new Date();

  await d
    .insert(systemSettings)
    .values({
      id: randomUUID(),
      key,
      value,
      description: description ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: {
        value,
        description:
          description !== undefined
            ? description
            : sql`COALESCE(${description ?? null}::text, system_settings.description)`,
        updatedAt: now,
      },
    });

  dbLogger.info('Setting updated', { key });
}

export async function getAllSettings(tx?: Tx): Promise<Record<string, string>> {
  const d = tx || db;
  const rows = await d
    .select({ key: systemSettings.key, value: systemSettings.value })
    .from(systemSettings);

  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key] = row.value;
  }

  return settings;
}

export async function deleteSetting(key: string, tx?: Tx): Promise<boolean> {
  const d = tx || db;
  const result = await d
    .delete(systemSettings)
    .where(eq(systemSettings.key, key))
    .returning({ key: systemSettings.key });

  const success = result.length > 0;
  if (success) {
    dbLogger.info('Setting deleted', { key });
  }
  return success;
}

export async function getAzureOpenAIConfig(tx?: Tx) {
  const [apiKey, endpoint, deployment] = await Promise.all([
    getSetting('azure_openai_api_key', tx),
    getSetting('azure_openai_endpoint', tx),
    getSetting('azure_openai_deployment', tx),
  ]);

  return { apiKey, endpoint, deployment };
}

export async function getEbayApiConfig(tx?: Tx) {
  const [appId, certId, devId] = await Promise.all([
    getSetting('ebay_app_id', tx),
    getSetting('ebay_cert_id', tx),
    getSetting('ebay_dev_id', tx),
  ]);

  return { appId, certId, devId };
}

export async function getRapidApiKey(tx?: Tx): Promise<string | null> {
  return getSetting('rapid_api_key', tx);
}

export async function getTavilyApiKey(tx?: Tx): Promise<string | null> {
  return getSetting('tavily_api_key', tx);
}

export async function getAppSettings(): Promise<AppSettings> {
  'use cache';
  cacheLife('moduleItem');
  cacheTag(settingsCacheTags.root, settingsCacheTags.slice('scope', 'app'));

  return readAppSettings();
}

async function readAppSettings(tx?: Tx): Promise<AppSettings> {
  const [appName, doubleClickAction, usageDoubleClickAction] = await Promise.all([
    getSetting('app_name', tx),
    getSetting('double_click_action', tx),
    getSetting('usage_double_click_action', tx),
  ]);

  return {
    appName: appName || 'QMS - Quilt Management System',
    language: 'zh',
    itemsPerPage: 25,
    defaultView: 'list',
    doubleClickAction: (doubleClickAction as AppSettings['doubleClickAction']) || 'status',
    usageDoubleClickAction:
      (usageDoubleClickAction as AppSettings['usageDoubleClickAction']) || 'view',
  };
}

export async function getCardSettings(): Promise<CardSettingsData> {
  const [azureConfig, ebayConfig, rapidApiKey, tavilyApiKey] = await Promise.all([
    getAzureOpenAIConfig(),
    getEbayApiConfig(),
    getRapidApiKey(),
    getTavilyApiKey(),
  ]);

  return {
    azureOpenAIApiKey: azureConfig.apiKey || '',
    azureOpenAIEndpoint: azureConfig.endpoint || '',
    azureOpenAIDeployment: azureConfig.deployment || '',
    ebayAppId: ebayConfig.appId || '',
    ebayCertId: ebayConfig.certId || '',
    ebayDevId: ebayConfig.devId || '',
    rapidApiKey: rapidApiKey || '',
    tavilyApiKey: tavilyApiKey || '',
  };
}

export async function updateCardSettings(input: UpdateCardSettingsData): Promise<CardSettingsData> {
  const settings = await db.transaction(async tx => {
    await Promise.all([
      setSetting('azure_openai_api_key', input.azureOpenAIApiKey, 'Azure OpenAI API Key', tx),
      setSetting('azure_openai_endpoint', input.azureOpenAIEndpoint, 'Azure OpenAI Endpoint', tx),
      setSetting(
        'azure_openai_deployment',
        input.azureOpenAIDeployment,
        'Azure OpenAI Deployment Name',
        tx
      ),
      setSetting('ebay_app_id', input.ebayAppId, 'eBay App ID (Client ID)', tx),
      setSetting('ebay_cert_id', input.ebayCertId, 'eBay Cert ID (Client Secret)', tx),
      setSetting('ebay_dev_id', input.ebayDevId, 'eBay Dev ID', tx),
      setSetting('rapid_api_key', input.rapidApiKey, 'Rapid API Key for NBA API Free Data', tx),
      setSetting('tavily_api_key', input.tavilyApiKey, 'Tavily API Key for Player Stats AI', tx),
    ]);

    const [azureConfig, ebayConfig, rapidApiKey, tavilyApiKey] = await Promise.all([
      getAzureOpenAIConfig(tx),
      getEbayApiConfig(tx),
      getRapidApiKey(tx),
      getTavilyApiKey(tx),
    ]);

    return {
      azureOpenAIApiKey: azureConfig.apiKey || '',
      azureOpenAIEndpoint: azureConfig.endpoint || '',
      azureOpenAIDeployment: azureConfig.deployment || '',
      ebayAppId: ebayConfig.appId || '',
      ebayCertId: ebayConfig.certId || '',
      ebayDevId: ebayConfig.devId || '',
      rapidApiKey: rapidApiKey || '',
      tavilyApiKey: tavilyApiKey || '',
    };
  });

  revalidateTag(settingsCacheTags.root, { expire: 0 });
  return settings;
}

export async function updateAppSettings(input: UpdateAppSettingsInput): Promise<AppSettings> {
  const settings = await db.transaction(async tx => {
    if (input.appName !== undefined) {
      await setSetting('app_name', input.appName, 'Application display name', tx);
    }

    if (input.doubleClickAction !== undefined) {
      await setSetting(
        'double_click_action',
        input.doubleClickAction,
        'Double click behavior in quilt list',
        tx
      );
    }

    if (input.usageDoubleClickAction !== undefined) {
      await setSetting(
        'usage_double_click_action',
        input.usageDoubleClickAction,
        'Double click behavior in usage record list',
        tx
      );
    }

    return readAppSettings(tx);
  });

  revalidateTag(settingsCacheTags.root, { expire: 0 });
  revalidateTag(settingsCacheTags.slice('scope', 'app'), { expire: 0 });
  revalidateTag(settingsCacheTags.slice('scope', 'system-info'), { expire: 0 });

  return settings;
}

export async function getDatabaseStats(): Promise<DatabaseStats> {
  const [quiltCount, usageStats] = await Promise.all([
    countQuilts({ includeLost: true }),
    getSimpleUsageStats(),
  ]);

  return {
    totalQuilts: quiltCount,
    totalUsageRecords: usageStats.total,
    activeUsage: usageStats.active,
    provider: 'Neon Serverless PostgreSQL (via Drizzle)',
    connected: true,
  };
}

export async function getSystemInfo(): Promise<SystemInfo> {
  'use cache';
  cacheLife('moduleItem');
  cacheTag(settingsCacheTags.root, settingsCacheTags.slice('scope', 'system-info'));

  return {
    version: packageJson.version,
    framework: 'Next.js 16',
    deployment: 'Vercel',
    database: 'Neon PostgreSQL',
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || 'development',
  };
}

/** Why a password change was refused. */
export type PasswordChangeFailure = 'not-configured' | 'incorrect-current';

/** Expected, user-correctable password-change rejection (not a system fault). */
export class PasswordChangeError extends Error {
  readonly reason: PasswordChangeFailure;

  constructor(reason: PasswordChangeFailure) {
    super(
      reason === 'incorrect-current'
        ? 'Current password is incorrect'
        : 'Password is not configured for this user'
    );
    this.name = 'PasswordChangeError';
    this.reason = reason;
  }
}

/**
 * Change a user's password and revoke their other sessions.
 *
 * The caller passes `userId` explicitly: resolving the session is the Action
 * layer's job (blueprint §6.1 — a DAL must not call `auth()`).
 */
export async function changePassword(
  userId: string,
  input: ChangePasswordInput
): Promise<{ changed: true; message: string }> {
  const [account] = await db
    .select({ password: authAccount.password })
    .from(authAccount)
    .where(and(eq(authAccount.userId, userId), eq(authAccount.providerId, 'credential')))
    .limit(1);

  if (!account?.password) {
    throw new PasswordChangeError('not-configured');
  }

  const isValid = await verifyPassword(input.currentPassword, account.password);
  if (!isValid) {
    throw new PasswordChangeError('incorrect-current');
  }

  const newHash = await hashPassword(input.newPassword);

  await db.transaction(async tx => {
    await tx.delete(authSession).where(eq(authSession.userId, userId));
    await tx
      .update(authAccount)
      .set({ password: newHash, updatedAt: new Date() })
      .where(and(eq(authAccount.userId, userId), eq(authAccount.providerId, 'credential')));

    await tx
      .update(users)
      .set({ hashedPassword: newHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  });

  return {
    changed: true,
    message: 'Password changed successfully',
  };
}

export async function getExportData(): Promise<ExportData> {
  // Export the complete dataset from one snapshot, without UI pagination limits.
  return db.transaction(
    async tx => {
      const quiltRows = await tx.select().from(quilts);
      const usageRows = await tx.select().from(usageRecords);
      return {
        exportDate: new Date().toISOString(),
        quilts: quiltRows,
        usageRecords: usageRows,
      };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' }
  );
}
