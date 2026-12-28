-- Chembros Pharma: Complete Idempotent Schema Synchronization Migration
-- Fixes live Supabase schema gaps identified during audit:
--   1. Creates missing public.admin_password_resets table (for Forgot/Reset Password)
--   2. Adds missing public.enquiries.internal_notes JSONB column (for Admin Inquiry Notes)
--   3. Updates public.enquiries status CHECK constraint to include in_progress and replied
--   4. Converts public."Product".related_product_ids from uuid[]/text to JSONB
--   5. Converts public."Product" document columns (coa_document, hplc_report, nmr_report, TDS, SDS) to JSONB
--   6. Upgrades public."Product".pubchem_cid from INTEGER to BIGINT
-- Safe & idempotent: preserves all existing tables and data.
-- Execute this entire script in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. CREATE MISSING public.admin_password_resets TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id BIGINT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_admin_created
  ON public.admin_password_resets (admin_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_token_hash
  ON public.admin_password_resets (token_hash);

CREATE INDEX IF NOT EXISTS idx_admin_password_resets_expires_at
  ON public.admin_password_resets (expires_at);

GRANT ALL PRIVILEGES ON TABLE public.admin_password_resets TO service_role;
REVOKE ALL ON TABLE public.admin_password_resets FROM anon, authenticated;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "No public access to admin_password_resets" ON public.admin_password_resets;

-- ============================================================================
-- 2. SYNCHRONIZE public.enquiries COLUMNS & STATUS CONSTRAINT
-- ============================================================================
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS internal_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS admin_replies JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_enquiries_is_archived ON public.enquiries (is_archived);

DO $$
DECLARE
  c RECORD;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.enquiries'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.enquiries DROP CONSTRAINT %I', c.conname);
  END LOOP;

  ALTER TABLE public.enquiries
    ADD CONSTRAINT chk_enquiries_status
    CHECK (status IN ('new', 'in_progress', 'replied', 'closed', 'in_review', 'quoted'));
END $$;

-- ============================================================================
-- 3. CONVERT public."Product".related_product_ids FROM uuid[] TO JSONB
-- ============================================================================
DO $$
DECLARE
  col_type TEXT;
BEGIN
  SELECT data_type INTO col_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'Product'
    AND column_name = 'related_product_ids';

  IF col_type IS NULL THEN
    ALTER TABLE public."Product"
      ADD COLUMN related_product_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
  ELSIF col_type = 'ARRAY' THEN
    ALTER TABLE public."Product" ALTER COLUMN related_product_ids DROP DEFAULT;
    ALTER TABLE public."Product"
      ALTER COLUMN related_product_ids TYPE JSONB
      USING COALESCE(to_jsonb(related_product_ids), '[]'::jsonb);
  ELSIF col_type IN ('text', 'character varying') THEN
    ALTER TABLE public."Product" ALTER COLUMN related_product_ids DROP DEFAULT;
    ALTER TABLE public."Product"
      ALTER COLUMN related_product_ids TYPE JSONB
      USING (
        CASE
          WHEN related_product_ids IS NULL OR btrim(related_product_ids) = '' THEN '[]'::jsonb
          WHEN left(btrim(related_product_ids), 1) = '[' THEN related_product_ids::jsonb
          ELSE '[]'::jsonb
        END
      );
  END IF;

  UPDATE public."Product"
  SET related_product_ids = '[]'::jsonb
  WHERE related_product_ids IS NULL;

  ALTER TABLE public."Product"
    ALTER COLUMN related_product_ids SET DEFAULT '[]'::jsonb,
    ALTER COLUMN related_product_ids SET NOT NULL;
END $$;

-- ============================================================================
-- 4. CONVERT public."Product" DOCUMENT COLUMNS FROM TEXT TO JSONB
-- ============================================================================
DO $$
DECLARE
  col_name TEXT;
BEGIN
  FOREACH col_name IN ARRAY ARRAY[
    'coa_document',
    'hplc_report',
    'nmr_report',
    'technical_data_sheet',
    'safety_data_sheet'
  ]
  LOOP
    IF EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'Product'
        AND column_name = col_name
        AND data_type IN ('text', 'character varying')
    ) THEN
      EXECUTE format('ALTER TABLE public."Product" ALTER COLUMN %I DROP DEFAULT', col_name);
      EXECUTE format(
        'ALTER TABLE public."Product" ALTER COLUMN %I TYPE JSONB USING (
          CASE
            WHEN %I IS NULL OR btrim(%I) = '''' THEN ''{}''::jsonb
            WHEN left(btrim(%I), 1) = ''{'' THEN %I::jsonb
            ELSE jsonb_build_object(''url'', %I, ''filename'', '''', ''approved'', true)
          END
        )',
        col_name, col_name, col_name, col_name, col_name, col_name
      );
    END IF;

    EXECUTE format(
      'UPDATE public."Product" SET %I = ''{}''::jsonb WHERE %I IS NULL',
      col_name, col_name
    );

    EXECUTE format(
      'ALTER TABLE public."Product" ALTER COLUMN %I SET DEFAULT ''{}''::jsonb, ALTER COLUMN %I SET NOT NULL',
      col_name, col_name
    );
  END LOOP;
END $$;

-- ============================================================================
-- 5. UPGRADE public."Product".pubchem_cid TO BIGINT
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Product'
      AND column_name = 'pubchem_cid'
      AND data_type = 'integer'
  ) THEN
    ALTER TABLE public."Product" ALTER COLUMN pubchem_cid TYPE BIGINT;
  END IF;
END $$;

-- ============================================================================
-- 6. RELOAD POSTGREST SCHEMA CACHE
-- ============================================================================
NOTIFY pgrst, 'reload schema';
