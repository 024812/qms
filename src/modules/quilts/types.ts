/**
 * Quilts Module Types
 *
 * Re-exports all types from the schema for convenient imports.
 * Example: import { Quilt, Season } from '@/modules/quilts/types';
 */

export type {
  // Core types
  Season,
  QuiltStatus,
  UsageType,
  Quilt,
  UsageRecord,

  // Input types
  CreateQuiltInput,
  UpdateQuiltInput,
  CreateUsagePeriodInput,
  CreateCurrentUsageInput,
  EndCurrentUsageInput,
  QuiltFiltersInput,
  QuiltSearchInput,
  AnalyticsDateRangeInput,
  DashboardStatsInput,

  // Database types
  QuiltRow,
  UsageRecordRow,

  // Module types
  QuiltAttributes,
  QuiltItem,
} from './schema';

// Re-export helper functions
export {
  quiltToQuiltItem,
  quiltItemToQuilt,
  rowToQuilt,
  quiltToRow,
  rowToUsageRecord,
  usageRecordToRow,
  isSeason,
  isQuiltStatus,
  isUsageType,
} from './schema';
