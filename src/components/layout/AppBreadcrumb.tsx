'use client';

import { Link, usePathname } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { LayoutGrid } from 'lucide-react';
import React from 'react';

const NON_ROUTABLE_SEGMENTS = new Set(['admin']);

const getRouteNames = (t: (key: string) => string): Record<string, string> => ({
  '': t('sidebar.overview'),
  quilts: t('navigation.quilts'),
  usage: t('navigation.usage'),
  analytics: t('navigation.analytics'),
  reports: t('navigation.reports'),
  settings: t('navigation.settings'),
  cards: t('navigation.cards'),
  overview: t('sidebar.cardOverview'),
  sold: t('sidebar.soldCards'),
  paddles: t('navigation.paddles'),
  antiques: t('navigation.antiques'),
  maps: t('navigation.maps'),
  spirits: t('navigation.spirits'),
  users: t('users.title'),
  admin: t('sidebar.system'),
  modules: t('modules.title'),
  edit: t('common.edit'),
});

export function AppBreadcrumb() {
  const pathname = usePathname();
  const t = useTranslations();
  const routeNames = getRouteNames(t);

  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <LayoutGrid className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span>{t('sidebar.overview')}</span>
      </div>
    );
  }

  const breadcrumbItems = segments.map((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/');
    const isLast = index === segments.length - 1;

    let name = routeNames[segment];
    if (!name) {
      const looksLikeId =
        /^\d+$/.test(segment) || (/^[a-z0-9-]{8,}$/i.test(segment) && !routeNames[segment]);
      name = looksLikeId ? t('common.viewDetails') : segment;
    }

    return { href, name, isLast, isNonRoutable: NON_ROUTABLE_SEGMENTS.has(segment) };
  });

  return (
    <Breadcrumb>
      <BreadcrumbList className="flex-nowrap gap-1.5 text-xs">
        <BreadcrumbItem className="hidden sm:inline-flex">
          <BreadcrumbLink
            asChild
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Link href="/">
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">{t('sidebar.overview')}</span>
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {breadcrumbItems.map((item, idx) => (
          <React.Fragment key={item.href}>
            <BreadcrumbSeparator
              className={
                idx === 0
                  ? 'hidden text-muted-foreground/50 sm:inline-flex'
                  : 'text-muted-foreground/50'
              }
            />
            <BreadcrumbItem className={!item.isLast ? 'hidden sm:inline-flex' : 'min-w-0'}>
              {item.isLast ? (
                <BreadcrumbPage className="truncate rounded-md bg-muted/60 px-2 py-0.5 font-medium text-foreground dark:bg-white/[0.05]">
                  {item.name}
                </BreadcrumbPage>
              ) : item.isNonRoutable ? (
                <span className="px-1 text-muted-foreground">{item.name}</span>
              ) : (
                <BreadcrumbLink
                  asChild
                  className="rounded-md px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <Link href={item.href}>{item.name}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
