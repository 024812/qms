-- Harden legacy Prisma-origin tables (quilts, system_settings, users, cards)
-- so INSERT/DELETE paths match src/db/schema.ts, drop backed-up deprecated tables,
-- and prune expired (>30d) agent idempotency cache entries.

-- 1. Quilts: ensure id/item_number/updated_at defaults & sequence, fix status default, drop dead legacy columns
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'quilts' AND column_name = 'id' AND data_type = 'text'
  ) THEN
    ALTER TABLE "public"."quilts" ALTER COLUMN "id" SET DEFAULT (gen_random_uuid())::text;
  END IF;

  IF pg_get_serial_sequence('public.quilts', 'item_number') IS NULL THEN
    CREATE SEQUENCE IF NOT EXISTS "public"."quilts_item_number_seq";
    ALTER SEQUENCE "public"."quilts_item_number_seq" OWNED BY "public"."quilts"."item_number";
    ALTER TABLE "public"."quilts" ALTER COLUMN "item_number" SET DEFAULT nextval('"public"."quilts_item_number_seq"'::regclass);
  END IF;

  PERFORM setval(
    pg_get_serial_sequence('public.quilts', 'item_number'),
    COALESCE((SELECT MAX("item_number") FROM "public"."quilts"), 0) + 1,
    false
  );
END $$;
--> statement-breakpoint

ALTER TABLE "public"."quilts" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;
--> statement-breakpoint

ALTER TABLE "public"."quilts" ALTER COLUMN "current_status" SET DEFAULT 'STORAGE';
--> statement-breakpoint

ALTER TABLE "public"."quilts" DROP COLUMN IF EXISTS "group_id";
--> statement-breakpoint

ALTER TABLE "public"."quilts" DROP COLUMN IF EXISTS "image_url";
--> statement-breakpoint

ALTER TABLE "public"."quilts" DROP COLUMN IF EXISTS "thumbnail_url";
--> statement-breakpoint

-- 2. System settings & users: ensure id/updated_at defaults on INSERT
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'system_settings' AND column_name = 'id' AND data_type = 'text'
  ) THEN
    ALTER TABLE "public"."system_settings" ALTER COLUMN "id" SET DEFAULT (gen_random_uuid())::text;
  END IF;
END $$;
--> statement-breakpoint

ALTER TABLE "public"."system_settings" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;
--> statement-breakpoint

ALTER TABLE "public"."users" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;
--> statement-breakpoint

-- 3. Cards: align user_id nullability and FK ON DELETE SET NULL with schema.ts
ALTER TABLE "public"."cards" ALTER COLUMN "user_id" DROP NOT NULL;
--> statement-breakpoint

ALTER TABLE "public"."cards" DROP CONSTRAINT IF EXISTS "cards_user_id_users_id_fk";
--> statement-breakpoint

ALTER TABLE "public"."cards"
  ADD CONSTRAINT "cards_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
  ON DELETE SET NULL ON UPDATE NO ACTION;
--> statement-breakpoint

-- 4. Drop backed-up deprecated/unused tables, trigger functions, and orphan enums
DROP TABLE IF EXISTS "public"."usage_periods" CASCADE;
--> statement-breakpoint

DROP TABLE IF EXISTS "public"."maintenance_records" CASCADE;
--> statement-breakpoint

DROP TABLE IF EXISTS "public"."notifications" CASCADE;
--> statement-breakpoint

DROP TABLE IF EXISTS "public"."seasonal_recommendations" CASCADE;
--> statement-breakpoint

DROP TABLE IF EXISTS "public"."analysis_cache" CASCADE;
--> statement-breakpoint

DROP TYPE IF EXISTS "public"."notification_priority";
--> statement-breakpoint

DROP TYPE IF EXISTS "public"."notification_type";
--> statement-breakpoint

DROP FUNCTION IF EXISTS "public"."update_notifications_updated_at"();
--> statement-breakpoint

-- 5. Prune expired agent idempotency keys older than 30 days
DELETE FROM "public"."agent_idempotency_keys"
WHERE "created_at" < NOW() - INTERVAL '30 days';
