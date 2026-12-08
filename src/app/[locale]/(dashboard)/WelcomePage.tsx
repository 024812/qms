'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Package,
  BarChart3,
  Blocks,
  Calendar,
  CreditCard,
  Bed,
  Wine,
  Disc3,
  Gem,
  Map,
  ArrowRight,
  ArrowUpRight,
  Search,
  Sparkles,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { useSession } from '@/lib/auth/client';
import { getAllModules } from '@/modules/registry';
import type { AppSession } from '@/auth';

const moduleIcons: Record<string, LucideIcon> = {
  Bed,
  CreditCard,
  Package,
  Wine,
  Disc3,
  Gem,
  Map,
};

interface SubNavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

const moduleThemeMap: Record<
  string,
  { iconText: string; iconBg: string; iconBorder: string; glow: string }
> = {
  quilts: {
    iconText: 'text-indigo-600 dark:text-indigo-300',
    iconBg: 'bg-indigo-500/12 dark:bg-indigo-500/15',
    iconBorder: 'border-indigo-500/25 dark:border-indigo-400/25',
    glow: 'bg-indigo-500/20',
  },
  cards: {
    iconText: 'text-violet-600 dark:text-violet-300',
    iconBg: 'bg-violet-500/12 dark:bg-violet-500/15',
    iconBorder: 'border-violet-500/25 dark:border-violet-400/25',
    glow: 'bg-violet-500/20',
  },
  spirits: {
    iconText: 'text-rose-600 dark:text-rose-300',
    iconBg: 'bg-rose-500/12 dark:bg-rose-500/15',
    iconBorder: 'border-rose-500/25 dark:border-rose-400/25',
    glow: 'bg-rose-500/20',
  },
  paddles: {
    iconText: 'text-orange-600 dark:text-orange-300',
    iconBg: 'bg-orange-500/12 dark:bg-orange-500/15',
    iconBorder: 'border-orange-500/25 dark:border-orange-400/25',
    glow: 'bg-orange-500/20',
  },
  antiques: {
    iconText: 'text-amber-600 dark:text-amber-300',
    iconBg: 'bg-amber-500/12 dark:bg-amber-500/15',
    iconBorder: 'border-amber-500/25 dark:border-amber-400/25',
    glow: 'bg-amber-500/20',
  },
  maps: {
    iconText: 'text-sky-600 dark:text-sky-300',
    iconBg: 'bg-sky-500/12 dark:bg-sky-500/15',
    iconBorder: 'border-sky-500/25 dark:border-sky-400/25',
    glow: 'bg-sky-500/20',
  },
};

export function WelcomePage({ initialSession }: { initialSession: AppSession }) {
  const t = useTranslations();
  const { data: session } = useSession();
  const currentSession = session ?? initialSession;

  const allModules = getAllModules();
  const activeModuleIds = currentSession.user.activeModules;
  const isAdmin = currentSession.user.role === 'admin';
  const subscribedModules = isAdmin
    ? allModules
    : allModules.filter(m => activeModuleIds.includes(m.id));

  const userName = currentSession.user.name?.trim();

  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  const getModuleNavigation = (moduleId: string): SubNavItem[] => {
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

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-2">
      {/* Hero Command Center Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card/80 p-6 backdrop-blur-xl sm:p-8 dark:bg-card/70 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_12px_36px_-10px_rgba(0,0,0,0.55)]">
        {/* Subtle decorative ambient glows & architectural grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-violet-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-grid-subtle [mask-image:radial-gradient(ellipse_75%_70%_at_80%_20%,#000_15%,transparent_80%)]"
        />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="gap-1.5 px-2.5 py-0.5">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {t('welcome.badge')}
              </Badge>
              <Badge variant="secondary" className="px-2 py-0.5">
                {t('welcome.activeModulesCount', { count: subscribedModules.length })}
              </Badge>
              {isAdmin && (
                <Badge variant="outline" className="gap-1 px-2 py-0.5">
                  <ShieldCheck className="h-3 w-3 text-indigo-400" aria-hidden="true" />
                  {t('users.roles.admin')}
                </Badge>
              )}
            </div>

            <div>
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {userName ? t('welcome.greeting', { name: userName }) : t('welcome.title')}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">{t('welcome.subtitle')}</p>
            </div>
          </div>

          {/* Inline Raycast Command Trigger + Module Settings Action */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={openCommandPalette}
              className="group inline-flex h-9 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-background/80 px-3 text-xs text-muted-foreground transition-all duration-150 hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-64 dark:bg-white/[0.035] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:hover:border-white/[0.18] dark:hover:bg-white/[0.06]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search
                  className="h-3.5 w-3.5 shrink-0 text-primary transition-transform group-hover:scale-105"
                  aria-hidden="true"
                />
                <span className="truncate">{t('welcome.quickSearchPrompt')}</span>
              </span>
              <kbd className="pointer-events-none shrink-0 rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground dark:bg-white/[0.06]">
                ⌘K
              </kbd>
            </button>

            <Button variant="outline" size="default" asChild className="shrink-0">
              <Link href="/modules">
                <Blocks className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('welcome.manageModulesLink')}</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Subscribed Collections Bento Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t('welcome.sectionCollections')}
          </h2>
        </div>

        {subscribedModules.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {subscribedModules.map(module => {
              const IconComponent = moduleIcons[module.icon] || Package;
              const theme = moduleThemeMap[module.id] || moduleThemeMap.quilts;
              const navItems = getModuleNavigation(module.id);
              const primaryHref = navItems[0]?.href || `/${module.id}`;

              return (
                <Card
                  key={module.id}
                  variant="elevated"
                  className="group relative justify-between gap-4 overflow-hidden py-4"
                >
                  {/* Subtle per-module corner glow on hover */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-12 -right-12 h-28 w-28 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100 ${theme.glow}`}
                  />

                  <CardContent className="relative z-10 flex flex-1 flex-col justify-between gap-4 px-5">
                    {/* Top: Icon Badge + Title + Description */}
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${theme.iconBorder} ${theme.iconBg} shadow-xs`}
                        >
                          <IconComponent
                            className={`h-4.5 w-4.5 ${theme.iconText}`}
                            aria-hidden="true"
                          />
                        </div>
                        <Link
                          href={primaryHref}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-transparent px-2 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-accent hover:text-foreground"
                        >
                          <span>{t('welcome.openModule')}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>

                      <div>
                        <Link
                          href={primaryHref}
                          className="font-heading text-[15px] font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary"
                        >
                          {t(`users.modules.${module.id}`)}
                        </Link>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {module.description}
                        </p>
                      </div>
                    </div>

                    {/* Bottom: Recessed Quick Sub-Navigation Tray */}
                    <div className="rounded-lg border border-border/70 bg-muted/35 p-1 dark:bg-white/[0.025]">
                      {navItems.map(item => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="group/link flex h-7.5 items-center gap-2 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-background/90 hover:text-foreground dark:hover:bg-white/[0.06]"
                        >
                          <item.icon
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground/75 transition-colors group-hover/link:text-primary"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.name}</span>
                          <ArrowRight
                            className="ml-auto h-3 w-3 shrink-0 opacity-0 transition-all group-hover/link:translate-x-0.5 group-hover/link:opacity-80"
                            aria-hidden="true"
                          />
                        </Link>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card variant="glass" className="border-dashed">
            <CardContent className="py-12 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-muted/50">
                <Package className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="mb-4 text-sm text-muted-foreground">{t('welcome.noModules')}</p>
              <Button asChild>
                <Link href="/modules">{t('welcome.subscribeModules')}</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
