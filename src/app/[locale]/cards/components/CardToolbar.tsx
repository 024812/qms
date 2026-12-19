'use client';

import { useId } from 'react';
import { Search, LayoutGrid, List as ListIcon, Plus, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CardFilterState {
  sport: string;
  gradingCompany: string;
  status: string;
}

interface CardToolbarProps {
  viewMode: 'list' | 'grid';
  onViewChange: (mode: 'list' | 'grid') => void;
  searchTerm: string;
  onSearch: (term: string) => void;
  onAdd: () => void;
  filters: CardFilterState;
  onFilterChange: (key: keyof CardFilterState, value: string) => void;
  includeSold: boolean;
  onIncludeSoldChange: (checked: boolean) => void;
}

export function CardToolbar({
  viewMode,
  onViewChange,
  searchTerm,
  onSearch,
  onAdd,
  filters,
  onFilterChange,
  includeSold,
  onIncludeSoldChange,
}: CardToolbarProps) {
  const t = useTranslations('cards');
  const showSoldSwitchId = useId();
  const hasActiveFilters =
    filters.sport !== 'ALL' || filters.gradingCompany !== 'ALL' || filters.status !== 'ALL';

  const clearFilters = () => {
    onFilterChange('sport', 'ALL');
    onFilterChange('gradingCompany', 'ALL');
    onFilterChange('status', 'ALL');
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card text-card-foreground p-3.5 rounded-lg border border-border">
      {/* Search and Filters Group */}
      <div className="flex flex-1 flex-wrap items-center gap-3 w-full sm:w-auto">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search
            className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder={t('toolbar.searchPlaceholder')}
            value={searchTerm}
            className="pl-9 w-full bg-muted/40 border-border"
            onChange={e => onSearch(e.target.value)}
          />
        </div>

        {/* Quick Sport Filter Pill */}
        <Select value={filters.sport} onValueChange={val => onFilterChange('sport', val)}>
          <SelectTrigger className="w-[140px] h-9 bg-muted/40 border-border">
            <SelectValue placeholder={t('toolbar.allSports')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('toolbar.allSports')}</SelectItem>
            <SelectItem value="BASKETBALL">{t('toolbar.basketball')}</SelectItem>
            <SelectItem value="SOCCER">{t('toolbar.soccer')}</SelectItem>
            <SelectItem value="OTHER">{t('toolbar.otherSport')}</SelectItem>
          </SelectContent>
        </Select>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 bg-muted/40 border-border">
              <Filter className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
              {t('toolbar.filters')}
              {hasActiveFilters && (
                <Badge variant="secondary" className="ml-2 px-1.5 text-[10px]">
                  {t('toolbar.active')}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>{t('toolbar.grading')}</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={filters.gradingCompany === 'ALL'}
              onCheckedChange={() => onFilterChange('gradingCompany', 'ALL')}
            >
              {t('toolbar.anyGrading')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.gradingCompany === 'PSA'}
              onCheckedChange={() => onFilterChange('gradingCompany', 'PSA')}
            >
              PSA
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.gradingCompany === 'BGS'}
              onCheckedChange={() => onFilterChange('gradingCompany', 'BGS')}
            >
              BGS
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.gradingCompany === 'SGC'}
              onCheckedChange={() => onFilterChange('gradingCompany', 'SGC')}
            >
              SGC
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.gradingCompany === 'CGC'}
              onCheckedChange={() => onFilterChange('gradingCompany', 'CGC')}
            >
              CGC
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.gradingCompany === 'UNGRADED'}
              onCheckedChange={() => onFilterChange('gradingCompany', 'UNGRADED')}
            >
              {t('toolbar.ungraded')}
            </DropdownMenuCheckboxItem>

            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t('toolbar.status')}</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={filters.status === 'ALL'}
              onCheckedChange={() => onFilterChange('status', 'ALL')}
            >
              {includeSold ? t('toolbar.allStatus') : t('toolbar.inCollectionStatus')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.status === 'COLLECTION'}
              onCheckedChange={() => onFilterChange('status', 'COLLECTION')}
            >
              {t('toolbar.collection')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.status === 'GRADING'}
              onCheckedChange={() => onFilterChange('status', 'GRADING')}
            >
              {t('toolbar.gradingStatus')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.status === 'DISPLAY'}
              onCheckedChange={() => onFilterChange('status', 'DISPLAY')}
            >
              {t('toolbar.displayStatus')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.status === 'FOR_SALE'}
              onCheckedChange={() => onFilterChange('status', 'FOR_SALE')}
            >
              {t('toolbar.forSale')}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={filters.status === 'SOLD'}
              onCheckedChange={() => onFilterChange('status', 'SOLD')}
            >
              {t('toolbar.sold')}
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-2">
          <Switch
            id={showSoldSwitchId}
            checked={includeSold}
            onCheckedChange={onIncludeSoldChange}
          />
          <Label
            htmlFor={showSoldSwitchId}
            className="cursor-pointer text-sm text-muted-foreground"
          >
            {t('toolbar.showSold')}
          </Label>
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="icon"
            onClick={clearFilters}
            title={t('toolbar.clearFilters')}
            aria-label={t('toolbar.clearFilters')}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Actions and View Mode */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center border border-border rounded-md bg-muted/40 p-1">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 w-7 px-0 rounded-sm"
            onClick={() => onViewChange('list')}
            aria-label="List view"
          >
            <ListIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 w-7 px-0 rounded-sm"
            onClick={() => onViewChange('grid')}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <Button onClick={onAdd} className="h-9 px-4">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          {t('actions.add')}
        </Button>
      </div>
    </div>
  );
}
