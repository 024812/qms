/**
 * Login Page
 *
 * This page provides a login form using Next.js 16 Form component with Server Actions.
 * Implements progressive enhancement - works without JavaScript.
 *
 * Requirements: 8.1 (User authentication)
 */

import { redirect } from '@/i18n/routing';
import { auth } from '@/auth';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from './LoginForm';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/theme-toggle';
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
    <div className="relative min-h-dvh flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="absolute right-4 top-4 flex items-center gap-1">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <div className="mx-auto w-11 h-11 bg-foreground text-background rounded-lg flex items-center justify-center mb-4 shadow-xs">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t('loginHeading')}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{t('adminManagedAccount')}</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
