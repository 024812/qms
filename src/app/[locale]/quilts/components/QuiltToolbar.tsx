import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Search, Plus, RotateCcw, Grid3x3, List, Trash2 } from 'lucide-react';
import { AdvancedFilters, type FilterCriteria } from '@/components/quilts/AdvancedFilters';
import type { ViewMode } from '@/types/quilt';
import { useTranslations } from 'next-intl';

interface QuiltToolbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  isSelectMode: boolean;
  onSelectModeToggle: () => void;
  selectedCount: number;
  onBatchDelete: () => void;
  onAddQuilt: () => void;
  filters: FilterCriteria;
  onFiltersChange: (filters: FilterCriteria) => void;
  includeLost: boolean;
  onIncludeLostChange: (checked: boolean) => void;
  availableColors: string[];
  availableMaterials: string[];
}

export function QuiltToolbar({
  searchTerm,
  onSearchChange,
  onSearchClear,
  viewMode,
  onViewModeChange,
  isSelectMode,
  onSelectModeToggle,
  selectedCount,
  onBatchDelete,
  onAddQuilt,
  filters,
  onFiltersChange,
  includeLost,
  onIncludeLostChange,
  availableColors,
  availableMaterials,
}: QuiltToolbarProps) {
  const t = useTranslations();
  const showLostSwitchId = useId();

  return (
    <div className="space-y-4">
      {/* Main Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 relative">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4"
            aria-hidden="true"
          />
          <Input
            type="text"
            placeholder={t('quilts.actions.search')}
            value={searchTerm}
            onChange={e => onSearchChange(e.target.value)}
            className="pl-10"
          />
          {searchTerm && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onSearchClear}
              aria-label={t('common.clear')}
              className="absolute right-1 top-1/2 transform -translate-y-1/2"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* View Mode Toggle */}
        <div className="flex gap-1 bg-muted/40 p-1 rounded-md border border-border">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onViewModeChange('list')}
            title={t('quilts.toolbar.tooltips.listView')}
            aria-label={t('quilts.toolbar.tooltips.listView')}
            className="h-7 w-7 p-0"
          >
            <List className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onViewModeChange('grid')}
            title={t('quilts.toolbar.tooltips.gridView')}
            aria-label={t('quilts.toolbar.tooltips.gridView')}
            className="h-7 w-7 p-0"
          >
            <Grid3x3 className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Add Button */}
        <Button onClick={onAddQuilt}>
          <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
          {t('quilts.actions.add')}
        </Button>
      </div>

      {/* Advanced Filters & Show Lost Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AdvancedFilters
          filters={filters}
          onFilterChange={onFiltersChange}
          availableColors={availableColors}
          availableMaterials={availableMaterials}
        />

        <div className="flex items-center gap-2">
          <Switch
            id={showLostSwitchId}
            checked={includeLost}
            onCheckedChange={onIncludeLostChange}
          />
          <Label
            htmlFor={showLostSwitchId}
            className="cursor-pointer text-sm text-muted-foreground"
          >
            {t('quilts.filters.showLost')}
          </Label>
        </div>
      </div>

      {/* Batch Actions Bar */}
      {isSelectMode && (
        <div className="flex items-center justify-between p-3 bg-accent/30 border border-accent rounded-lg animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-primary">
              {t('quilts.toolbar.selected', { count: selectedCount })}
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={onBatchDelete}
              disabled={selectedCount === 0}
              className="shadow-sm"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {t('quilts.actions.batchDelete')}
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={onSelectModeToggle}>
            {t('common.cancel')}
          </Button>
        </div>
      )}
    </div>
  );
}
