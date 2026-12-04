'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('common');

  useEffect(() => {
    console.error('Route error boundary caught:', error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle>{t('error')}</CardTitle>
          <CardDescription>{t('pleaseTryAgain')}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-2">
          <Button type="button" onClick={reset} variant="default" size="sm">
            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {t('retry')}
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <Home className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {t('backToHome')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
