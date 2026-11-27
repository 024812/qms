'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { AppBreadcrumb } from './AppBreadcrumb';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export function AppHeader() {
  const t = useTranslations('header');

  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/85 px-4 backdrop-blur-md md:px-6">
      {/* Left: Sidebar trigger + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
        <Separator orientation="vertical" className="mr-1 h-4" />
        <div className="hidden min-w-0 md:flex">
          <AppBreadcrumb />
        </div>
      </div>

      {/* Right: Command search + Locale switcher + Theme toggle */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={openCommandPalette}
          className="h-8 w-auto justify-between gap-3 border-border/80 bg-muted/40 px-2.5 text-xs font-normal text-muted-foreground hover:bg-muted/80 hover:text-foreground sm:w-52 md:w-64"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">{t('commandPaletteTrigger')}</span>
            <span className="sm:hidden">{t('commandPaletteTriggerCompact')}</span>
          </span>
          <kbd className="pointer-events-none hidden h-5 select-none items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
            Ctrl K
          </kbd>
        </Button>

        <div className="flex items-center gap-1 border-l border-border/70 pl-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
