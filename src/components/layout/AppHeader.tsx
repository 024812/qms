'use client';

import * as React from 'react';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { AppBreadcrumb } from './AppBreadcrumb';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const emptySubscribe = () => () => {};

export function AppHeader() {
  const t = useTranslations('header');
  const shortcutLabel = React.useSyncExternalStore(
    emptySubscribe,
    () => (/Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'),
    () => '⌘K'
  );

  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border/75 bg-background/75 px-3.5 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 md:px-6">
      {/* Left: Sidebar trigger + Hairline divider + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="-ml-1 size-7 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground" />
        <div className="h-3.5 w-px shrink-0 bg-border" aria-hidden="true" />
        <div className="flex min-w-0 items-center">
          <AppBreadcrumb />
        </div>
      </div>

      {/* Right: Raycast Glass Command Trigger + Unified Utility Capsule */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={openCommandPalette}
          className="group inline-flex h-8 w-auto cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-all duration-150 hover:border-foreground/20 hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52 md:w-64 dark:bg-white/[0.03] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] dark:hover:border-white/[0.16] dark:hover:bg-white/[0.06]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground/80 transition-colors group-hover:text-primary"
              aria-hidden="true"
            />
            <span className="hidden truncate sm:inline">{t('commandPaletteTrigger')}</span>
            <span className="sm:hidden">{t('commandPaletteTriggerCompact')}</span>
          </span>
          <kbd className="pointer-events-none hidden h-5 select-none items-center rounded border border-border bg-background/80 px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex dark:bg-white/[0.05]">
            {shortcutLabel}
          </kbd>
        </button>

        <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/35 p-0.5 dark:bg-white/[0.03] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
          <LanguageSwitcher />
          <div className="h-3.5 w-px bg-border/80" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
