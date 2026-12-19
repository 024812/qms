import { auth } from '@/auth';
import {
  getDatabaseStatsAction,
  listUserApiKeysAction,
  getSystemInfoAction,
} from '@/app/actions/settings';
import { getUserActiveModules } from '@/app/actions/modules';
import { connection } from 'next/server';

import { SettingsPageClient } from './_components/SettingsPageClient';

export default async function SettingsPage() {
  await connection();

  const session = await auth();
  const isAdmin = session?.user?.role === 'admin';

  const [databaseStatsResult, systemInfoResult, apiKeysResult, activeModules] = await Promise.all([
    isAdmin ? getDatabaseStatsAction() : Promise.resolve(null),
    isAdmin ? getSystemInfoAction() : Promise.resolve(null),
    listUserApiKeysAction(),
    getUserActiveModules().catch(() => []),
  ]);

  return (
    <SettingsPageClient
      isAdmin={isAdmin}
      initialDatabaseStats={databaseStatsResult?.success ? databaseStatsResult.data : null}
      initialSystemInfo={systemInfoResult?.success ? systemInfoResult.data : null}
      initialApiKeys={apiKeysResult.success ? apiKeysResult.data : []}
      initialActiveModules={activeModules}
    />
  );
}
