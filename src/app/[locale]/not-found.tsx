import { useTranslations } from 'next-intl';
import { FileQuestion, Home } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LocaleNotFound() {
  const t = useTranslations('common');

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FileQuestion className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="font-mono text-2xl tabular-nums">404</CardTitle>
          <CardDescription>{t('error')}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button asChild size="sm">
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
