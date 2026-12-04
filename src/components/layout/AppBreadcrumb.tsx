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
import { Home } from 'lucide-react';
import React from 'react';

const NON_ROUTABLE_SEGMENTS = new Set(['admin']);

// 路由到面包屑名称的映射
const getRouteNames = (t: (key: string) => string): Record<string, string> => ({
  '': t('navigation.dashboard'),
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

  // 解析路径段
  const segments = pathname.split('/').filter(Boolean);

  // 如果是首页，不显示面包屑
  if (segments.length === 0) {
    return null;
  }

  // 构建面包屑项
  const breadcrumbItems = segments.map((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/');
    const isLast = index === segments.length - 1;

    // 获取显示名称；若为纯数字或长 ID（如 UUID/CUID）则显示详情文案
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
      <BreadcrumbList className="text-xs">
        {/* 首页链接 */}
        <BreadcrumbItem>
          <BreadcrumbLink asChild className="flex items-center gap-1 hover:text-foreground">
            <Link href="/">
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">{t('navigation.dashboard')}</span>
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {breadcrumbItems.map(item => (
          <React.Fragment key={item.href}>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {item.isLast ? (
                <BreadcrumbPage className="font-medium text-foreground">{item.name}</BreadcrumbPage>
              ) : item.isNonRoutable ? (
                <span className="text-muted-foreground">{item.name}</span>
              ) : (
                <BreadcrumbLink asChild className="hover:text-foreground">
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
