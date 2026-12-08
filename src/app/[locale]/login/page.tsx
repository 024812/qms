/**
 * Login Page
 *
 * Dark-first Linear / Raycast inspired authentication screen using Next.js 16
 * Server Actions with progressive enhancement.
 *
 * Requirements: 8.1 (User authentication)
 */

import { redirect } from '@/i18n/routing';
import { auth } from '@/auth';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from './LoginForm';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Package, ShieldCheck } from 'lucide-react';
import { connection } from 'next/server';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  // Opt-in to dynamic rendering for auth check
  await connection();

  // Redirect if already authenticated
  const session = await auth();

  if (session) {
    redirect({ href: '/', locale });
  }

  const t = await getTranslations({ locale, namespace: 'auth' });

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-sidebar px-4 py-12 sm:px-6 lg:px-8">
      {/* Ambient Radial Spotlight + Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_0%,rgba(99,102,241,0.22),rgba(139,92,246,0.07)_50%,transparent_80%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-subtle [mask-image:radial-gradient(ellipse_55%_50%_at_50%_35%,#000_30%,transparent_100%)]"
      />

      {/* Top-Right Glass Utility Capsule */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-0.5 rounded-xl border border-border bg-card/70 p-0.5 backdrop-blur-xl dark:bg-white/[0.03] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
        <LanguageSwitcher />
        <div className="h-3.5 w-px bg-border/80" aria-hidden="true" />
        <ThemeToggle />
      </div>

      {/* Centered Auth Stack */}
      <div className="relative z-10 w-full max-w-[400px] space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-b from-indigo-400 via-indigo-500 to-violet-600 text-white shadow-[0_10px_30px_-6px_rgba(99,102,241,0.65),inset_0_1px_0_0_rgba(255,255,255,0.4)] ring-1 ring-indigo-400/35">
            <Package className="h-5 w-5" aria-hidden="true" />
          </div>

          <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" aria-hidden="true" />
            QMS · {t('brandTagline')}
          </span>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t('loginHeading')}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{t('loginSubtitle')}</p>
        </div>

        <LoginForm />

        <div className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-indigo-400/80" aria-hidden="true" />
          <span>{t('adminManagedAccount')}</span>
        </div>
      </div>
    </div>
  );
}
