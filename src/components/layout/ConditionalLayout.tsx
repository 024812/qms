'use client';

import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/routing';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { AppHeader } from './AppHeader';
import { CommandPalette } from '@/components/CommandPalette';

/**
 * Conditional Layout Wrapper
 *
 * Excludes the application shell for the public login page.
 * Dashboard pages use the shared sidebar/header shell from this component.
 */
export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations('common');

  // Pages that should not use the authenticated app shell
  const publicPages = ['/login'];

  if (publicPages.includes(pathname)) {
    return <main id="main-content">{children}</main>;
  }

  // For pages not in the (dashboard) route group, provide the layout
  // (dashboard) route group has its own layout.tsx
  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-primary focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {t('skipToContent')}
      </a>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 p-4 focus:outline-none md:p-6 md:px-8"
        >
          {children}
        </main>
      </SidebarInset>
      <CommandPalette />
    </SidebarProvider>
  );
}
