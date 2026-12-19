-- Ensure both the legacy Prisma-named "QuiltStatus" enum (used by existing Neon
-- deployments) and the Drizzle-named "quilt_status" enum include 'LOST'.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'QuiltStatus'
  ) THEN
    ALTER TYPE "public"."QuiltStatus" ADD VALUE IF NOT EXISTS 'LOST';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'quilt_status'
  ) THEN
    ALTER TYPE "public"."quilt_status" ADD VALUE IF NOT EXISTS 'LOST';
  END IF;
END $$;
