/**
 * Antiques Module Types
 *
 * Re-exports all types, enum constants, and schemas from the module schema.
 */

export type {
  AntiqueCategory,
  AntiqueStatus,
  AntiqueAttributes,
  CreateAntiqueInput,
  UpdateAntiqueInput,
  AntiqueFilters,
  AntiqueItem,
} from './schema';

export {
  AntiqueCategory as AntiqueCategoryEnum,
  AntiqueStatus as AntiqueStatusEnum,
  ANTIQUE_CATEGORIES,
  ANTIQUE_STATUSES,
  AntiqueCategorySchema,
  AntiqueStatusSchema,
  antiqueAttributesSchema,
  createAntiqueSchema,
  updateAntiqueSchema,
  antiqueFiltersSchema,
} from './schema';
