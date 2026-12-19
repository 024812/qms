/**
 * Six-module enum contract test.
 *
 * Ensures Drizzle PostgreSQL pgEnum values, module Zod schemas / runtime tuples,
 * OpenAPI specification enums, and bilingual i18n message catalogs (`en.json` & `zh.json`)
 * never drift apart for any of the 6 QMS collection modules.
 */

import { describe, expect, it } from 'vitest';

import enMessages from '../../messages/en.json';
import zhMessages from '../../messages/zh.json';
import {
  antiqueCategoryEnum,
  antiqueStatusEnum,
  bottleStatusEnum,
  cardStatusEnum,
  gradingCompanyEnum,
  mapMaterialEnum,
  mapStatusEnum,
  mapTypeEnum,
  paddleStatusEnum,
  quiltStatusEnum,
  seasonEnum,
  spiritStatusEnum,
  spiritTypeEnum,
  sportTypeEnum,
  usageTypeEnum,
} from '@/db/schema';
import { QUILT_STATUSES, SEASONS, UsageType } from '@/lib/validations/quilt';
import { CARD_GRADING_COMPANIES, CARD_SPORTS, CARD_STATUSES } from '@/modules/cards/schema';
import { BOTTLE_STATUSES, SPIRIT_STATUSES, SPIRIT_TYPES } from '@/modules/spirits/schema';
import { HANDLE_TYPES, PADDLE_STATUSES } from '@/modules/paddles/schema';
import { ANTIQUE_CATEGORIES, ANTIQUE_STATUSES } from '@/modules/antiques/schema';
import { MAP_MATERIALS, MAP_STATUSES, MAP_TYPES } from '@/modules/maps/schema';
import { GET as getOpenApi } from '@/app/api/agent/openapi.json/route';

function sorted(values: readonly string[]): string[] {
  return [...values].sort();
}

describe('six-module enum parity across DB, schemas, OpenAPI, and i18n', () => {
  it('keeps Drizzle pgEnums and runtime constants in exact lockstep across all 6 modules', () => {
    // Quilts
    expect(sorted(seasonEnum.enumValues)).toEqual(sorted(SEASONS));
    expect(sorted(quiltStatusEnum.enumValues)).toEqual(sorted(QUILT_STATUSES));
    expect(sorted(usageTypeEnum.enumValues)).toEqual(sorted(Object.values(UsageType)));

    // Cards
    expect(sorted(sportTypeEnum.enumValues)).toEqual(sorted(CARD_SPORTS));
    expect(sorted(gradingCompanyEnum.enumValues)).toEqual(sorted(CARD_GRADING_COMPANIES));
    expect(sorted(cardStatusEnum.enumValues)).toEqual(sorted(CARD_STATUSES));

    // Spirits
    expect(sorted(spiritTypeEnum.enumValues)).toEqual(sorted(SPIRIT_TYPES));
    expect(sorted(spiritStatusEnum.enumValues)).toEqual(sorted(SPIRIT_STATUSES));
    expect(sorted(bottleStatusEnum.enumValues)).toEqual(sorted(BOTTLE_STATUSES));

    // Paddles (`handleType` is stored as text in PostgreSQL and validated via HANDLE_TYPES)
    expect(sorted(paddleStatusEnum.enumValues)).toEqual(sorted(PADDLE_STATUSES));

    // Antiques
    expect(sorted(antiqueCategoryEnum.enumValues)).toEqual(sorted(ANTIQUE_CATEGORIES));
    expect(sorted(antiqueStatusEnum.enumValues)).toEqual(sorted(ANTIQUE_STATUSES));

    // Maps
    expect(sorted(mapTypeEnum.enumValues)).toEqual(sorted(MAP_TYPES));
    expect(sorted(mapMaterialEnum.enumValues)).toEqual(sorted(MAP_MATERIALS));
    expect(sorted(mapStatusEnum.enumValues)).toEqual(sorted(MAP_STATUSES));
  });

  it('covers every module enum value in both en.json and zh.json', () => {
    const pairs: Array<
      [string, readonly string[], Record<string, string>, Record<string, string>]
    > = [
      ['quilts.season', SEASONS, enMessages.season, zhMessages.season],
      ['quilts.status', QUILT_STATUSES, enMessages.status, zhMessages.status],
      ['cards.sport', CARD_SPORTS, enMessages.cards.enums.sport, zhMessages.cards.enums.sport],
      ['cards.sports', CARD_SPORTS, enMessages.cards.enums.sports, zhMessages.cards.enums.sports],
      [
        'cards.grading',
        CARD_GRADING_COMPANIES,
        enMessages.cards.enums.grading,
        zhMessages.cards.enums.grading,
      ],
      ['cards.status', CARD_STATUSES, enMessages.cards.enums.status, zhMessages.cards.enums.status],
      [
        'spirits.spiritType',
        SPIRIT_TYPES,
        enMessages.spirits.enums.spiritType,
        zhMessages.spirits.enums.spiritType,
      ],
      [
        'spirits.status',
        SPIRIT_STATUSES,
        enMessages.spirits.enums.status,
        zhMessages.spirits.enums.status,
      ],
      [
        'spirits.bottleStatus',
        BOTTLE_STATUSES,
        enMessages.spirits.enums.bottleStatus,
        zhMessages.spirits.enums.bottleStatus,
      ],
      [
        'paddles.status',
        PADDLE_STATUSES,
        enMessages.paddles.enums.status,
        zhMessages.paddles.enums.status,
      ],
      [
        'paddles.handleType',
        HANDLE_TYPES,
        enMessages.paddles.enums.handleType,
        zhMessages.paddles.enums.handleType,
      ],
      [
        'antiques.category',
        ANTIQUE_CATEGORIES,
        enMessages.antiques.enums.category,
        zhMessages.antiques.enums.category,
      ],
      [
        'antiques.status',
        ANTIQUE_STATUSES,
        enMessages.antiques.enums.status,
        zhMessages.antiques.enums.status,
      ],
      ['maps.mapType', MAP_TYPES, enMessages.maps.enums.mapType, zhMessages.maps.enums.mapType],
      [
        'maps.material',
        MAP_MATERIALS,
        enMessages.maps.enums.material,
        zhMessages.maps.enums.material,
      ],
      ['maps.status', MAP_STATUSES, enMessages.maps.enums.status, zhMessages.maps.enums.status],
    ];

    for (const [label, values, enMap, zhMap] of pairs) {
      for (const value of values) {
        expect(enMap[value], `Missing en.json translation for ${label}.${value}`).toBeTruthy();
        expect(zhMap[value], `Missing zh.json translation for ${label}.${value}`).toBeTruthy();
      }
    }
  });

  it('keeps OpenAPI search enum definitions aligned with all 6 modules', async () => {
    const response = await getOpenApi();
    const spec = (await response.json()) as {
      components: {
        schemas: Record<string, { properties?: Record<string, { enum?: string[] }> }>;
      };
    };
    const schemas = spec.components.schemas;

    expect(sorted(schemas.QuiltSearchInput.properties?.season?.enum ?? [])).toEqual(
      sorted(SEASONS)
    );
    expect(sorted(schemas.QuiltSearchInput.properties?.status?.enum ?? [])).toEqual(
      sorted(QUILT_STATUSES)
    );
    expect(sorted(schemas.CardSearchInput.properties?.sport?.enum ?? [])).toEqual(
      sorted(CARD_SPORTS)
    );
    expect(sorted(schemas.CardSearchInput.properties?.gradingCompany?.enum ?? [])).toEqual(
      sorted(CARD_GRADING_COMPANIES)
    );
    expect(sorted(schemas.CardSearchInput.properties?.status?.enum ?? [])).toEqual(
      sorted(CARD_STATUSES)
    );
    expect(sorted(schemas.PaddleSearchInput.properties?.status?.enum ?? [])).toEqual(
      sorted(PADDLE_STATUSES)
    );
    expect(sorted(schemas.PaddleSearchInput.properties?.handleType?.enum ?? [])).toEqual(
      sorted(HANDLE_TYPES)
    );
    expect(sorted(schemas.AntiqueSearchInput.properties?.category?.enum ?? [])).toEqual(
      sorted(ANTIQUE_CATEGORIES)
    );
    expect(sorted(schemas.AntiqueSearchInput.properties?.status?.enum ?? [])).toEqual(
      sorted(ANTIQUE_STATUSES)
    );
    expect(sorted(schemas.MapSearchInput.properties?.mapType?.enum ?? [])).toEqual(
      sorted(MAP_TYPES)
    );
    expect(sorted(schemas.MapSearchInput.properties?.material?.enum ?? [])).toEqual(
      sorted(MAP_MATERIALS)
    );
    expect(sorted(schemas.MapSearchInput.properties?.status?.enum ?? [])).toEqual(
      sorted(MAP_STATUSES)
    );
    expect(sorted(schemas.SpiritSearchInput.properties?.spiritType?.enum ?? [])).toEqual(
      sorted(SPIRIT_TYPES)
    );
    expect(sorted(schemas.SpiritSearchInput.properties?.status?.enum ?? [])).toEqual(
      sorted(SPIRIT_STATUSES)
    );
    expect(sorted(schemas.SpiritSearchInput.properties?.bottleStatus?.enum ?? [])).toEqual(
      sorted(BOTTLE_STATUSES)
    );
  });
});
