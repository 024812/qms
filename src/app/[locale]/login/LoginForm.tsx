/**
 * Login Form Component
 *
 * Client component that handles user login with:
 * - Progressive enhancement using Server Actions
 * - Client-side validation feedback
 * - Error handling and display
 *
 * Requirements: 8.1 (User authentication)
 */

'use client';

import { useActionState } from 'react';
import { loginUser } from '@/app/actions/auth';
import type { LoginActionState } from '@/app/actions/auth.types';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Loader2, Lock, Mail } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useLocale, useTranslations } from 'next-intl';

export function LoginForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || `/${locale}`;

  const [state, formAction, isPending] = useActionState<LoginActionState | null, FormData>(
    loginUser,
    null
  );

  return (
    <Card variant="glass" className="py-6">
      <CardContent className="px-6">
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl} />

          {/* Email field */}
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium text-foreground/90">
              {t('email')}
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              placeholder={t('emailPlaceholder')}
              disabled={isPending}
              icon={<Mail className="h-4 w-4" aria-hidden="true" />}
              className="h-10 w-full"
            />
          </div>

          {/* Password field */}
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-medium text-foreground/90">
              {t('password')}
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder={t('passwordPlaceholder')}
              disabled={isPending}
              icon={<Lock className="h-4 w-4" aria-hidden="true" />}
              className="h-10 w-full"
            />
          </div>

          {/* Error message */}
          {state && !state.success && (
            <Alert variant="destructive" className="py-2.5 text-xs">
              <AlertDescription>
                {state.message}
                {state.error && <div className="mt-1 text-xs opacity-90">{state.error}</div>}
              </AlertDescription>
            </Alert>
          )}

          {/* Submit button */}
          <Button type="submit" size="lg" disabled={isPending} className="mt-2 w-full">
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t('loggingIn')}</span>
              </>
            ) : (
              <>
                <span>{t('loginButton')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
