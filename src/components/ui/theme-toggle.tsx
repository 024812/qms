'use client';

import * as React from 'react';
import { Check, Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { useTranslations } from 'next-intl';

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const t = useTranslations('common');

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="size-7 rounded-md text-muted-foreground"
        aria-label={t('toggleTheme')}
      >
        <Sun className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">{t('toggleTheme')}</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-7 rounded-md text-muted-foreground hover:text-foreground"
          aria-label={t('toggleTheme')}
        >
          <Sun
            className="h-3.5 w-3.5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0"
            aria-hidden="true"
          />
          <Moon
            className="absolute h-3.5 w-3.5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100"
            aria-hidden="true"
          />
          <span className="sr-only">{t('toggleTheme')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}>
          <Sun className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>{t('theme.light')}</span>
          {theme === 'light' && (
            <Check className="ml-auto h-3.5 w-3.5 text-primary" aria-hidden="true" />
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          <Moon className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>{t('theme.dark')}</span>
          {theme === 'dark' && (
            <Check className="ml-auto h-3.5 w-3.5 text-primary" aria-hidden="true" />
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}>
          <Monitor className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>{t('theme.system')}</span>
          {theme === 'system' && (
            <Check className="ml-auto h-3.5 w-3.5 text-primary" aria-hidden="true" />
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
