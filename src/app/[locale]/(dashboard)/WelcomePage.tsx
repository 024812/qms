'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Package,
  BarChart3,
  Calendar,
  CreditCard,
  Bed,
  Wine,
  Disc3,
  Gem,
  Map,
  ArrowRight,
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

export function WelcomePage({ initialSession }: { initialSession: AppSession }) {
  const t = useTranslations();
  const { data: session } = useSession();
  const currentSession = session ?? initialSession;

  const allModules = getAllModules();
  const activeModuleIds = currentSession.user.activeModules;
  const subscribedModules =
    currentSession.user.role === 'admin'
      ? allModules
      : allModules.filter(m => activeModuleIds.includes(m.id));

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

  const moduleColorMap: Record<string, { text: string; bg: string }> = {
    blue: {
      text: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-100 dark:bg-blue-950/60',
    },
    purple: {
      text: 'text-purple-600 dark:text-purple-400',
      bg: 'bg-purple-100 dark:bg-purple-950/60',
    },
    green: {
      text: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-950/60',
    },
    '#FF6B35': {
      text: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-100 dark:bg-orange-950/60',
    },
    '#722F37': {
      text: 'text-rose-700 dark:text-rose-400',
      bg: 'bg-rose-100 dark:bg-rose-950/60',
    },
    '#8B4513': {
      text: 'text-amber-700 dark:text-amber-400',
      bg: 'bg-amber-100 dark:bg-amber-950/60',
    },
    '#4A90E2': {
      text: 'text-sky-600 dark:text-sky-400',
      bg: 'bg-sky-100 dark:bg-sky-950/60',
    },
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-5xl">
      {/* Header Section */}
      <div className="mb-12 text-center md:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl font-heading mb-3">
          {t('welcome.title')}
        </h1>
        <p className="text-lg text-muted-foreground flex items-center justify-center md:justify-start gap-2">
          {t('welcome.subtitle')}
        </p>
      </div>

      {/* Subscribed Modules */}
      {subscribedModules.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subscribedModules.map(module => {
            const IconComponent = moduleIcons[module.icon] || Package;
            const colors = moduleColorMap[module.color] || moduleColorMap.blue;
            const navItems = getModuleNavigation(module.id);

            return (
              <Card
                key={module.id}
                className="group hover:shadow-md transition-all duration-200 border-muted/60"
              >
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center`}
                    >
                      <IconComponent className={`w-5 h-5 ${colors.text}`} />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-heading">
                        {t(`users.modules.${module.id}`)}
                      </CardTitle>
                      <CardDescription className="text-xs">{module.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-1">
                    {navItems.map(item => (
                      <Button
                        key={item.href}
                        variant="ghost"
                        size="sm"
                        className="w-full justify-start text-muted-foreground hover:text-foreground"
                        asChild
                      >
                        <Link href={item.href}>
                          <item.icon className="w-4 h-4 mr-2" />
                          {item.name}
                          <ArrowRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground mb-4">{t('welcome.noModules')}</p>
            <Button asChild>
              <Link href="/modules">{t('welcome.subscribeModules')}</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
