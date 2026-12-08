'use client';

import { Link, usePathname } from '@/i18n/routing';
import { useSession } from '@/lib/auth/client';
import { useLocale, useTranslations } from 'next-intl';
import { useState, useEffect } from 'react';
import {
  Package,
  BarChart3,
  Settings,
  Calendar,
  CreditCard,
  Bed,
  Users,
  ChevronRight,
  ChevronsUpDown,
  LucideIcon,
  LogOut,
  Wine,
  Disc3,
  Gem,
  Map,
  LayoutGrid,
  Blocks,
  Search,
  ShieldCheck,
} from 'lucide-react';
import packageJson from '../../../package.json';
import { getAllModules } from '@/modules/registry';
import { logoutUser } from '@/app/actions/logout';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const moduleIcons: Record<string, LucideIcon> = {
  Bed,
  CreditCard,
  Package,
  Wine,
  Disc3,
  Gem,
  Map,
};

const moduleIconAccents: Record<string, string> = {
  quilts: 'text-indigo-500 dark:text-indigo-400',
  cards: 'text-violet-500 dark:text-violet-400',
  spirits: 'text-rose-500 dark:text-rose-400',
  paddles: 'text-orange-500 dark:text-orange-400',
  antiques: 'text-amber-500 dark:text-amber-400',
  maps: 'text-sky-500 dark:text-sky-400',
};

export function AppSidebar() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations();
  const { data: session, isPending } = useSession();

  const allModules = getAllModules();

  const activeModuleIds = (session?.user?.activeModules as string[]) || [];
  const isAdmin = session?.user?.role === 'admin';

  const subscribedModules = isAdmin
    ? allModules
    : allModules.filter(module => activeModuleIds.includes(module.id));

  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  const getModuleNavigation = (moduleId: string) => {
    switch (moduleId) {
      case 'quilts':
        return [
          { name: t('sidebar.quiltsList'), href: '/quilts', icon: Package },
          { name: t('navigation.usage'), href: '/usage', icon: Calendar },
          { name: t('navigation.analytics'), href: '/analytics', icon: BarChart3 },
        ];
      case 'cards':
        return [
          { name: t('sidebar.cardOverview'), href: '/cards/overview', icon: BarChart3 },
          { name: t('sidebar.cardsList'), href: '/cards', icon: CreditCard },
          { name: t('sidebar.soldCards'), href: '/cards/sold', icon: CreditCard },
        ];
      case 'spirits':
        return [{ name: t('navigation.spirits'), href: '/spirits', icon: Wine }];
      case 'paddles':
        return [{ name: t('navigation.paddles'), href: '/paddles', icon: Disc3 }];
      case 'antiques':
        return [{ name: t('navigation.antiques'), href: '/antiques', icon: Gem }];
      case 'maps':
        return [{ name: t('navigation.maps'), href: '/maps', icon: Map }];
      default:
        return [];
    }
  };

  // Determine which module is currently active based on pathname
  const getCurrentModuleId = () => {
    if (
      pathname.startsWith('/quilts') ||
      pathname.startsWith('/usage') ||
      pathname.startsWith('/analytics')
    ) {
      return 'quilts';
    }
    if (pathname.startsWith('/cards')) {
      return 'cards';
    }
    if (pathname.startsWith('/spirits')) {
      return 'spirits';
    }
    if (pathname.startsWith('/paddles')) {
      return 'paddles';
    }
    if (pathname.startsWith('/antiques')) {
      return 'antiques';
    }
    if (pathname.startsWith('/maps')) {
      return 'maps';
    }
    return null;
  };

  const currentModuleId = getCurrentModuleId();
  const isHomePage = pathname === '/' || pathname === '/modules';

  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isPending) return;

    const newOpenStates: Record<string, boolean> = {};
    subscribedModules.forEach(module => {
      newOpenStates[module.id] = module.id === currentModuleId || isHomePage;
    });
    setOpenModules(newOpenStates);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, currentModuleId, isHomePage, isPending]);

  const BrandHeader = (
    <SidebarHeader className="gap-2.5 px-2.5 pt-2.5 pb-1.5">
      <Link
        href="/"
        className="group/brand flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition-colors hover:bg-sidebar-accent/70 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-b from-indigo-400 via-indigo-500 to-violet-600 text-white shadow-[0_2px_10px_-2px_rgba(99,102,241,0.6),inset_0_1px_0_0_rgba(255,255,255,0.35)] ring-1 ring-indigo-400/30 transition-transform duration-150 group-hover/brand:scale-[1.03]">
          <Package className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-semibold tracking-tight text-sidebar-accent-foreground leading-none">
              {t('common.appName')}
            </span>
            <span className="rounded bg-primary/15 px-1 py-0.5 font-mono text-[9px] font-medium leading-none text-indigo-600 dark:text-indigo-300">
              PRO
            </span>
          </div>
          <span className="mt-0.5 truncate text-[11px] text-sidebar-foreground/55">
            {t('common.appDescription')}
          </span>
        </div>
      </Link>

      {/* Quick Command Search Trigger inside Sidebar (Linear / Raycast style) */}
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            type="button"
            onClick={openCommandPalette}
            tooltip={t('sidebar.quickSearch')}
            className="h-8 border border-sidebar-border bg-sidebar-accent/45 text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:bg-white/[0.03] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
          >
            <Search
              className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/55"
              aria-hidden="true"
            />
            <span className="text-xs">{t('sidebar.quickSearch')}</span>
            <kbd className="ml-auto rounded border border-sidebar-border bg-background/60 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-sidebar-foreground/55 group-data-[collapsible=icon]:hidden">
              ⌘K
            </kbd>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  );

  if (isPending) {
    return (
      <Sidebar variant="inset" collapsible="icon">
        {BrandHeader}
        <SidebarContent className="px-1.5 py-2">
          <SidebarGroup className="p-1.5">
            <SidebarMenu className="gap-1">
              <SidebarMenuSkeleton showIcon />
              <SidebarMenuSkeleton showIcon />
              <SidebarMenuSkeleton showIcon />
              <SidebarMenuSkeleton showIcon />
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    );
  }

  return (
    <Sidebar variant="inset" collapsible="icon">
      {BrandHeader}

      <SidebarContent className="gap-1 px-1">
        {/* Workspace Group */}
        <SidebarGroup className="px-2 py-1">
          <SidebarGroupLabel>{t('sidebar.workspace')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === '/'}
                  tooltip={t('sidebar.overview')}
                >
                  <Link href="/">
                    <LayoutGrid
                      className={
                        pathname === '/'
                          ? 'h-4 w-4 text-primary'
                          : 'h-4 w-4 text-sidebar-foreground/65'
                      }
                      aria-hidden="true"
                    />
                    <span>{t('sidebar.overview')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith('/modules')}
                  tooltip={t('sidebar.manageModules')}
                >
                  <Link href="/modules" prefetch={false}>
                    <Blocks
                      className={
                        pathname.startsWith('/modules')
                          ? 'h-4 w-4 text-primary'
                          : 'h-4 w-4 text-sidebar-foreground/65'
                      }
                      aria-hidden="true"
                    />
                    <span>{t('sidebar.manageModules')}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Subscribed Collection Modules - Unified High-Density Group */}
        {subscribedModules.length > 0 && (
          <SidebarGroup className="px-2 py-1">
            <SidebarGroupLabel>{t('sidebar.collections')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {subscribedModules.map(module => {
                  const IconComponent = moduleIcons[module.icon] || Package;
                  const moduleNav = getModuleNavigation(module.id);
                  const isModuleActive =
                    currentModuleId === module.id &&
                    pathname !== '/quilts/settings' &&
                    pathname !== '/cards/settings';
                  const hasMultiSubNav = moduleNav.length > 1;
                  const moduleName = t(`users.modules.${module.id}`) || module.name;
                  const accentClass =
                    moduleIconAccents[module.id] || 'text-indigo-500 dark:text-indigo-400';

                  if (hasMultiSubNav) {
                    return (
                      <Collapsible
                        key={module.id}
                        asChild
                        open={openModules[module.id] || false}
                        onOpenChange={open =>
                          setOpenModules(prev => ({ ...prev, [module.id]: open }))
                        }
                        className="group/collapsible"
                      >
                        <SidebarMenuItem>
                          <CollapsibleTrigger asChild>
                            <SidebarMenuButton tooltip={moduleName} isActive={isModuleActive}>
                              <IconComponent
                                className={`h-4 w-4 ${isModuleActive ? accentClass : 'text-sidebar-foreground/70'}`}
                                aria-hidden="true"
                              />
                              <span>{moduleName}</span>
                              <ChevronRight
                                className="ml-auto h-3.5 w-3.5 text-sidebar-foreground/45 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90"
                                aria-hidden="true"
                              />
                            </SidebarMenuButton>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <SidebarMenuSub>
                              {moduleNav.map(item => (
                                <SidebarMenuSubItem key={item.href}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={
                                      item.href === '/cards' || item.href === '/quilts'
                                        ? pathname === item.href
                                        : pathname === item.href ||
                                          pathname.startsWith(item.href + '/')
                                    }
                                  >
                                    <Link href={item.href} prefetch={false}>
                                      <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{item.name}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </SidebarMenuItem>
                      </Collapsible>
                    );
                  }

                  return (
                    <SidebarMenuItem key={module.id}>
                      <SidebarMenuButton asChild isActive={isModuleActive} tooltip={moduleName}>
                        <Link href={`/${module.id}`} prefetch={false}>
                          <IconComponent
                            className={`h-4 w-4 ${isModuleActive ? accentClass : 'text-sidebar-foreground/70'}`}
                            aria-hidden="true"
                          />
                          <span>{moduleName}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Admin Section - Compact Direct Group */}
        {isAdmin && (
          <SidebarGroup className="px-2 py-1">
            <SidebarGroupLabel>{t('sidebar.system')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith('/users')}
                    tooltip={t('users.title')}
                  >
                    <Link href="/users" prefetch={false}>
                      <Users
                        className={
                          pathname.startsWith('/users')
                            ? 'h-4 w-4 text-primary'
                            : 'h-4 w-4 text-sidebar-foreground/65'
                        }
                        aria-hidden="true"
                      />
                      <span>{t('users.title')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === '/admin/settings'}
                    tooltip={t('sidebar.configuration')}
                  >
                    <Link href="/admin/settings" prefetch={false}>
                      <Settings
                        className={
                          pathname === '/admin/settings'
                            ? 'h-4 w-4 text-primary'
                            : 'h-4 w-4 text-sidebar-foreground/65'
                        }
                        aria-hidden="true"
                      />
                      <span>{t('sidebar.configuration')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === '/quilts/settings'}
                    tooltip={t('sidebar.quiltSettings')}
                  >
                    <Link href="/quilts/settings" prefetch={false}>
                      <Bed
                        className={
                          pathname === '/quilts/settings'
                            ? 'h-4 w-4 text-primary'
                            : 'h-4 w-4 text-sidebar-foreground/65'
                        }
                        aria-hidden="true"
                      />
                      <span>{t('sidebar.quiltSettings')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === '/cards/settings'}
                    tooltip={t('sidebar.cardSettings')}
                  >
                    <Link href="/cards/settings" prefetch={false}>
                      <CreditCard
                        className={
                          pathname === '/cards/settings'
                            ? 'h-4 w-4 text-primary'
                            : 'h-4 w-4 text-sidebar-foreground/65'
                        }
                        aria-hidden="true"
                      />
                      <span>{t('sidebar.cardSettings')}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="gap-1.5 px-2.5 pb-2.5 pt-1.5">
        {session?.user ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <SidebarMenuButton
                    size="lg"
                    className="rounded-xl border border-sidebar-border/80 bg-sidebar-accent/35 px-2 hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground dark:bg-white/[0.025] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
                    tooltip={session.user.name || t('common.user')}
                  >
                    <Avatar className="h-7 w-7 rounded-lg border border-indigo-400/25">
                      <AvatarImage src={session.user.image || ''} alt={session.user.name || ''} />
                      <AvatarFallback className="rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/25 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                        {(session.user.name || session.user.email || 'U').slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                      <span className="truncate text-xs font-medium text-sidebar-accent-foreground">
                        {session.user.name || t('common.user')}
                      </span>
                      <span className="truncate text-[11px] text-sidebar-foreground/55">
                        {session.user.email}
                      </span>
                    </div>
                    <ChevronsUpDown
                      className="ml-auto h-3.5 w-3.5 text-sidebar-foreground/50 group-data-[collapsible=icon]:hidden"
                      aria-hidden="true"
                    />
                  </SidebarMenuButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-56 rounded-xl"
                  side="top"
                  align="start"
                  sideOffset={8}
                >
                  <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-2.5 px-2.5 py-2 text-left text-sm">
                      <Avatar className="h-8 w-8 rounded-lg border border-indigo-400/25">
                        <AvatarImage src={session.user.image || ''} alt={session.user.name || ''} />
                        <AvatarFallback className="rounded-lg bg-gradient-to-br from-indigo-500/20 to-violet-500/25 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                          {(session.user.name || session.user.email || 'U')
                            .slice(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid flex-1 text-left leading-tight">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {session.user.name || t('common.user')}
                          </span>
                          {isAdmin && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                              <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
                              {t('users.roles.admin')}
                            </span>
                          )}
                        </div>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {session.user.email}
                        </span>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/modules" prefetch={false}>
                      <Blocks className="h-4 w-4" aria-hidden="true" />
                      <span>{t('sidebar.manageModules')}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" prefetch={false}>
                      <Settings className="h-4 w-4" aria-hidden="true" />
                      <span>{t('sidebar.userSettings')}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => logoutUser(`/${locale}/login`)}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t('auth.signOut')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : (
          <div className="py-1">
            <Link
              href="/login"
              className="flex h-8 items-center justify-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-3 text-xs font-medium text-sidebar-accent-foreground transition-colors hover:bg-sidebar-accent group-data-[collapsible=icon]:px-0"
              title={t('auth.login')}
              aria-label={t('auth.login')}
            >
              <LogOut className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
              <span className="group-data-[collapsible=icon]:hidden">{t('auth.login')}</span>
            </Link>
          </div>
        )}

        {/* Minimalist Footer Meta Row */}
        <div className="flex items-center justify-between px-1.5 pt-0.5 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-2.5">
            <a
              href="https://github.com/024812/qms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sidebar-foreground/45 transition-colors hover:text-sidebar-accent-foreground"
              title={t('common.github')}
              aria-label={t('common.github')}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2C6.477 2 2 6.589 2 12.248c0 4.526 2.865 8.367 6.839 9.722.5.096.683-.221.683-.492 0-.243-.009-.887-.014-1.741-2.782.617-3.369-1.37-3.369-1.37-.454-1.176-1.11-1.489-1.11-1.489-.908-.636.069-.623.069-.623 1.004.072 1.532 1.054 1.532 1.054.892 1.565 2.341 1.113 2.91.851.091-.665.349-1.113.635-1.369-2.22-.258-4.555-1.137-4.555-5.061 0-1.118.389-2.033 1.029-2.75-.103-.259-.446-1.3.098-2.711 0 0 .84-.276 2.75 1.05A9.303 9.303 0 0 1 12 6.86a9.27 9.27 0 0 1 2.503.35c1.909-1.326 2.747-1.05 2.747-1.05.546 1.411.203 2.452.1 2.711.64.717 1.027 1.632 1.027 2.75 0 3.934-2.339 4.8-4.566 5.053.359.318.678.944.678 1.903 0 1.374-.012 2.482-.012 2.819 0 .273.18.593.688.491C19.137 20.611 22 16.772 22 12.248 22 6.589 17.523 2 12 2Z" />
              </svg>
            </a>
            <a
              href="https://vercel.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sidebar-foreground/45 transition-colors hover:text-sidebar-accent-foreground"
              title={t('common.deployedOnVercel')}
              aria-label={t('common.deployedOnVercel')}
            >
              <svg className="h-3 w-3" viewBox="0 0 76 65" fill="currentColor" aria-hidden="true">
                <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
              </svg>
            </a>
          </div>
          <span className="font-mono text-[10px] tabular-nums text-sidebar-foreground/45">
            v{packageJson.version}
          </span>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
