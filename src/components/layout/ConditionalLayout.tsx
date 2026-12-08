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
 * Authenticated routes render inside an elevated Linear/Raycast inset canvas.
 */
export function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations('common');

  // Pages that should not use the authenticated app shell
  const publicPages = ['/login'];

  if (publicPages.includes(pathname)) {
    return <main id="main-content">{children}</main>;
  }

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {t('skipToContent')}
      </a>
      <AppSidebar />
      <SidebarInset>
        {/* Subtle ambient indigo radial spotlight across top of inset canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-64 ambient-glow"
        />
        <AppHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 p-4 focus:outline-none md:p-6 md:px-8"
        >
          {children}
        </main>
      </SidebarInset>
      <CommandPalette />
    </SidebarProvider>
  );
}
