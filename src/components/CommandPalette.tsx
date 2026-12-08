'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { useSession } from '@/lib/auth/client';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  BarChart3,
  Blocks,
  Calendar,
  CornerDownLeft,
  CreditCard,
  Disc3,
  Gem,
  LayoutGrid,
  Map,
  Monitor,
  Moon,
  Package,
  Settings,
  Sun,
  Upload,
  Users,
  Wine,
} from 'lucide-react';

import { getQuiltsAction } from '@/app/actions/quilts';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { useRouter } from '@/i18n/routing';

interface CommandPaletteQuilt {
  id: string;
  name: string;
  color: string | null;
  location: string;
}

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [quilts, setQuilts] = React.useState<CommandPaletteQuilt[]>([]);
  const [loading, setLoading] = React.useState(false);

  const router = useRouter();
  const t = useTranslations();
  const { setTheme } = useTheme();
  const { data: session } = useSession();

  const activeModules = React.useMemo(
    () => session?.user?.activeModules || [],
    [session?.user?.activeModules]
  );
  const isAdmin = session?.user?.role === 'admin';

  const canAccess = React.useCallback(
    (moduleName: string) => {
      if (isAdmin) return true;
      return activeModules.includes(moduleName);
    },
    [activeModules, isAdmin]
  );

  React.useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(value => !value);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  React.useEffect(() => {
    if (!open) return;

    if (!canAccess('quilts')) {
      setQuilts([]);
      return;
    }

    const searchQuilts = async () => {
      if (search.length < 2) {
        setQuilts([]);
        return;
      }

      setLoading(true);
      try {
        const result = await getQuiltsAction({
          filters: { search },
          take: 5,
          skip: 0,
          sortBy: 'itemNumber',
          sortOrder: 'asc',
        });

        if (!result.success) {
          setQuilts([]);
          return;
        }

        setQuilts(
          result.data.quilts.map(quilt => ({
            id: quilt.id,
            name: quilt.name,
            color: quilt.color,
            location: quilt.location,
          }))
        );
      } catch (error) {
        console.error('Failed to search quilts:', error);
        setQuilts([]);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(searchQuilts, 300);
    return () => clearTimeout(debounce);
  }, [canAccess, open, search]);

  const allNavigationItems = [
    { name: t('sidebar.overview'), href: '/', icon: LayoutGrid, requiredModule: null },
    { name: t('modules.title'), href: '/modules', icon: Blocks, requiredModule: null },
    {
      name: t('navigation.quilts'),
      href: '/quilts',
      icon: Package,
      requiredModule: 'quilts',
    },
    {
      name: t('navigation.cards'),
      href: '/cards',
      icon: CreditCard,
      requiredModule: 'cards',
    },
    {
      name: t('navigation.spirits'),
      href: '/spirits',
      icon: Wine,
      requiredModule: 'spirits',
    },
    {
      name: t('navigation.paddles'),
      href: '/paddles',
      icon: Disc3,
      requiredModule: 'paddles',
    },
    {
      name: t('navigation.antiques'),
      href: '/antiques',
      icon: Gem,
      requiredModule: 'antiques',
    },
    {
      name: t('navigation.maps'),
      href: '/maps',
      icon: Map,
      requiredModule: 'maps',
    },
    {
      name: t('navigation.usage'),
      href: '/usage',
      icon: Calendar,
      requiredModule: 'quilts',
    },
    {
      name: t('navigation.analytics'),
      href: '/analytics',
      icon: BarChart3,
      requiredModule: 'quilts',
    },
    {
      name: t('navigation.reports'),
      href: '/reports',
      icon: Upload,
      requiredModule: 'quilts',
    },
    {
      name: t('users.title'),
      href: '/users',
      icon: Users,
      requiredModule: 'admin',
    },
    {
      name: t('navigation.settings'),
      href: '/settings',
      icon: Settings,
      requiredModule: null,
    },
  ];

  const filteredNavigation = allNavigationItems.filter(item => {
    if (!item.requiredModule) return true;
    if (item.requiredModule === 'admin') return isAdmin;
    return canAccess(item.requiredModule);
  });

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, []);

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t('commandPalette.title')}
      description={t('commandPalette.description')}
    >
      <CommandInput
        placeholder={t('commandPalette.placeholder')}
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>{loading ? t('common.loading') : t('commandPalette.noResults')}</CommandEmpty>

        <CommandGroup heading={t('commandPalette.headers.navigation')}>
          {filteredNavigation.map(item => (
            <CommandItem
              key={item.href}
              value={`nav-${item.name}-${item.href}`}
              onSelect={() => runCommand(() => router.push(item.href))}
              className="group/cmd"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/50 dark:bg-white/[0.04]">
                <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="flex-1 truncate">{item.name}</span>
              <ArrowRight
                className="h-3.5 w-3.5 opacity-0 transition-opacity group-data-[selected=true]/cmd:opacity-70"
                aria-hidden="true"
              />
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {quilts.length > 0 && canAccess('quilts') && (
          <>
            <CommandGroup heading={t('commandPalette.headers.quilts')}>
              {quilts.map(quilt => (
                <CommandItem
                  key={quilt.id}
                  value={`quilt-${quilt.id}-${quilt.name}`}
                  onSelect={() => runCommand(() => router.push(`/quilts/${quilt.id}`))}
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-indigo-400/20 bg-indigo-500/10">
                    <Package className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{quilt.name}</span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {[quilt.color, quilt.location].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading={t('commandPalette.headers.theme')}>
          <CommandItem value="theme-dark" onSelect={() => runCommand(() => setTheme('dark'))}>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/50 dark:bg-white/[0.04]">
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span>{t('commandPalette.theme.dark')}</span>
          </CommandItem>
          <CommandItem value="theme-light" onSelect={() => runCommand(() => setTheme('light'))}>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/50 dark:bg-white/[0.04]">
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span>{t('commandPalette.theme.light')}</span>
          </CommandItem>
          <CommandItem value="theme-system" onSelect={() => runCommand(() => setTheme('system'))}>
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/50 dark:bg-white/[0.04]">
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span>{t('commandPalette.theme.system')}</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>

      {/* Raycast-style Keyboard Hint Footer */}
      <div className="flex items-center justify-between border-t border-border/70 bg-muted/30 px-3.5 py-2 text-[11px] text-muted-foreground dark:bg-white/[0.02]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-background/80 px-1 py-0.5 font-mono text-[10px] leading-none dark:bg-white/[0.05]">
              ↑↓
            </kbd>
            {t('commandPalette.footerNavigate')}
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="inline-flex items-center rounded border border-border bg-background/80 px-1 py-0.5 font-mono text-[10px] leading-none dark:bg-white/[0.05]">
              <CornerDownLeft className="h-2.5 w-2.5" aria-hidden="true" />
            </kbd>
            {t('commandPalette.footerSelect')}
          </span>
        </div>
        <span className="inline-flex items-center gap-1">
          <kbd className="rounded border border-border bg-background/80 px-1 py-0.5 font-mono text-[10px] leading-none dark:bg-white/[0.05]">
            ESC
          </kbd>
          {t('commandPalette.footerClose')}
        </span>
      </div>
    </CommandDialog>
  );
}
