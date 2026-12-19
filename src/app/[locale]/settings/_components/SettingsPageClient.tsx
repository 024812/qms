'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ChangePasswordDialog } from '@/components/settings/ChangePasswordDialog';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useDatabaseStats, useSystemInfo } from '@/hooks/useSettings';
import { toast } from '@/lib/toast';
import { getAllModules } from '@/modules/registry';
import { getUserActiveModules, toggleModuleSubscription } from '@/app/actions/modules';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Grid3x3,
  Info,
  KeyRound,
  Loader2,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  createUserApiKeyAction,
  listUserApiKeysAction,
  revokeUserApiKeyAction,
} from '@/app/actions/settings';

import type { DatabaseStats, SystemInfo } from '@/lib/types/settings';
import type { UserApiKeySummary } from '@/lib/data/user-api-keys';

interface SettingsPageClientProps {
  isAdmin: boolean;
  initialDatabaseStats: DatabaseStats | null;
  initialSystemInfo: SystemInfo | null;
  initialApiKeys: UserApiKeySummary[];
  initialActiveModules: string[];
}

export function SettingsPageClient({
  isAdmin,
  initialDatabaseStats,
  initialSystemInfo,
  initialApiKeys,
  initialActiveModules,
}: SettingsPageClientProps) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeModules, setActiveModules] = useState(initialActiveModules);
  const [loadingModules, setLoadingModules] = useState(false);
  const [apiKeys, setApiKeys] = useState(initialApiKeys);
  const [newApiKeyName, setNewApiKeyName] = useState('');
  const [createdApiKey, setCreatedApiKey] = useState<string | null>(null);
  const [apiKeyPending, setApiKeyPending] = useState(false);

  const allModules = getAllModules();

  const { data: dbStats, isLoading: dbLoading } = useDatabaseStats({
    initialData: initialDatabaseStats ?? undefined,
    enabled: isAdmin,
  });
  const { data: systemInfo, isLoading: systemLoading } = useSystemInfo({
    initialData: initialSystemInfo ?? undefined,
    enabled: isAdmin,
  });

  const refreshActiveModules = async () => {
    setLoadingModules(true);

    try {
      const modules = await getUserActiveModules();
      setActiveModules(modules);
    } catch {
      toast.error(t('common.error'), t('common.tryAgain'));
    } finally {
      setLoadingModules(false);
    }
  };

  const handleToggleModule = (moduleId: string) => {
    startTransition(async () => {
      try {
        const result = await toggleModuleSubscription(moduleId);

        setActiveModules(previous =>
          result.subscribed ? [...previous, moduleId] : previous.filter(id => id !== moduleId)
        );

        toast.success(
          result.subscribed ? t('settings.modules.subscribed') : t('settings.modules.subscribe'),
          result.subscribed
            ? t('settings.modules.subscribedToYourList')
            : t('settings.modules.removedFromYourList')
        );

        router.refresh();
      } catch (error) {
        await refreshActiveModules();
        toast.error(
          t('common.error'),
          error instanceof Error ? error.message : t('common.tryAgain')
        );
      }
    });
  };

  const refreshApiKeys = async () => {
    const result = await listUserApiKeysAction();
    if (result.success) {
      setApiKeys(result.data);
    }
  };

  const handleCreateApiKey = async () => {
    if (!newApiKeyName.trim()) return;
    setApiKeyPending(true);

    try {
      const result = await createUserApiKeyAction({ name: newApiKeyName });
      if (!result.success) {
        toast.error(t('settings.sections.apiKeys.createErrorTitle'), result.error.message);
        return;
      }

      setCreatedApiKey(result.data.key);
      setNewApiKeyName('');
      await refreshApiKeys();
      toast.success(
        t('settings.sections.apiKeys.createdToastTitle'),
        t('settings.sections.apiKeys.createdToastDesc')
      );
    } finally {
      setApiKeyPending(false);
    }
  };

  const handleRevokeApiKey = async (id: string) => {
    setApiKeyPending(true);

    try {
      const result = await revokeUserApiKeyAction({ id });
      if (!result.success) {
        toast.error(t('settings.sections.apiKeys.revokeErrorTitle'), result.error.message);
        return;
      }

      setApiKeys(previous => previous.filter(key => key.id !== id));
      toast.success(t('settings.sections.apiKeys.revokedToastTitle'));
    } finally {
      setApiKeyPending(false);
    }
  };

  const handleCopyCreatedApiKey = async () => {
    if (!createdApiKey) return;
    await navigator.clipboard.writeText(createdApiKey);
    toast.success(t('settings.sections.apiKeys.copiedToastTitle'));
  };

  if (isAdmin && (dbLoading || systemLoading)) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-96" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="mb-8">
          <h1 className="mb-2 text-3xl font-bold">{t('settings.title')}</h1>
          <p className="text-muted-foreground">{t('settings.subtitle')}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Grid3x3 className="h-5 w-5" />
              <span>{t('settings.modules.title')}</span>
            </CardTitle>
            <CardDescription>{t('settings.modules.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingModules ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {allModules.map(module => {
                  const isActive = activeModules.includes(module.id);

                  return (
                    <div
                      key={module.id}
                      className={`relative rounded-lg border p-4 transition-all ${
                        isActive
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium">{t(`users.modules.${module.id}`)}</h3>
                          <p className="mt-1 text-sm text-muted-foreground">{module.description}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={isActive ? 'default' : 'outline'}
                          onClick={() => handleToggleModule(module.id)}
                          disabled={isPending}
                          className="ml-4 shrink-0"
                        >
                          {isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : isActive ? (
                            <>
                              <Check className="mr-1 h-4 w-4" />
                              {t('settings.modules.subscribed')}
                            </>
                          ) : (
                            t('settings.modules.subscribe')
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Globe className="h-5 w-5" />
              <span>{t('settings.sections.app.language')}</span>
            </CardTitle>
            <CardDescription>{t('settings.sections.app.interface')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="language">{t('settings.sections.app.language')}</Label>
              <div className="flex items-center gap-3">
                <LanguageSwitcher />
                <span className="text-sm text-muted-foreground">
                  {t('settings.currentLanguage', {
                    locale: locale === 'zh' ? '中文' : 'English',
                  })}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{t('settings.languageHint')}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5" />
              <span>{t('settings.sections.security.title')}</span>
            </CardTitle>
            <CardDescription>{t('settings.sections.security.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordDialog />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
              <span>{t('settings.sections.apiKeys.title')}</span>
            </CardTitle>
            <CardDescription>{t('settings.sections.apiKeys.description')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={newApiKeyName}
                onChange={event => setNewApiKeyName(event.target.value)}
                placeholder={t('settings.sections.apiKeys.namePlaceholder')}
                disabled={apiKeyPending}
              />
              <Button
                onClick={handleCreateApiKey}
                disabled={apiKeyPending || !newApiKeyName.trim()}
                className="sm:w-32"
              >
                {apiKeyPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  t('settings.sections.apiKeys.createButton')
                )}
              </Button>
            </div>

            {createdApiKey && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900/60 dark:bg-amber-950/20">
                <div className="mb-2 font-medium text-amber-900 dark:text-amber-100">
                  {t('settings.sections.apiKeys.copyOnceNotice')}
                </div>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 overflow-x-auto rounded bg-background px-2 py-1 text-xs">
                    {createdApiKey}
                  </code>
                  <Button size="icon" variant="outline" onClick={handleCopyCreatedApiKey}>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">{t('settings.sections.apiKeys.copySrLabel')}</span>
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {apiKeys.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t('settings.sections.apiKeys.empty')}
                </p>
              ) : (
                apiKeys.map(apiKey => (
                  <div
                    key={apiKey.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium">{apiKey.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {apiKey.keyPrefix}... ·{' '}
                        {t('settings.sections.apiKeys.createdAt', {
                          date: new Date(apiKey.createdAt).toLocaleString(locale),
                        })}
                        {apiKey.lastUsedAt
                          ? ` · ${t('settings.sections.apiKeys.lastUsedAt', {
                              date: new Date(apiKey.lastUsedAt).toLocaleString(locale),
                            })}`
                          : ''}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      disabled={apiKeyPending}
                      onClick={() => handleRevokeApiKey(apiKey.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">
                        {t('settings.sections.apiKeys.revokeSrLabel', { name: apiKey.name })}
                      </span>
                    </Button>
                  </div>
                ))
              )}
            </div>

            <Button variant="outline" asChild>
              <a href="/AGENT_API.md" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                {t('settings.sections.apiKeys.viewDocs')}
              </a>
            </Button>
          </CardContent>
        </Card>

        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Info className="h-5 w-5" aria-hidden="true" />
                <span>{t('settings.sections.database.title')}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
                <div>
                  <span className="text-muted-foreground">
                    {t('settings.sections.app.version')}
                  </span>
                  <p className="font-medium">{systemInfo?.version || '-'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t('settings.sections.database.deployment')}
                  </span>
                  <p className="font-medium">{systemInfo?.deployment || 'Vercel'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t('settings.sections.database.status')}
                  </span>
                  <div className="flex items-center gap-1">
                    <div
                      className={`h-2 w-2 rounded-full ${
                        dbStats?.connected ? 'bg-emerald-500' : 'bg-destructive'
                      }`}
                    />
                    <span className="font-medium">
                      {dbStats?.connected
                        ? t('settings.sections.database.connected')
                        : t('settings.sections.database.disconnected')}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t('settings.sections.database.environment')}
                  </span>
                  <Badge
                    variant={systemInfo?.environment === 'production' ? 'default' : 'secondary'}
                    className="capitalize"
                  >
                    {systemInfo?.environment || 'production'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
