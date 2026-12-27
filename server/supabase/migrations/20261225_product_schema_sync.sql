-- Chembros Pharma: Consolidated Product Schema Synchronization Migration
-- Synchronizes live public."Product" table with server/repositories/productRepository.js
-- Safe & idempotent: preserves all existing tables, columns, and product records.
-- Execute this entire script in the Supabase SQL Editor.

-- ============================================================================
-- 1. ADD ALL MISSING COLUMNS TO public."Product"
-- ============================================================================
ALTER TABLE public."Product"
  ADD COLUMN IF NOT EXISTS availability_status VARCHAR(30) NOT NULL DEFAULT 'made_to_order',
  ADD COLUMN IF NOT EXISTS lead_time VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS coa_document JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS hplc_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS nmr_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS related_product_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

-- ============================================================================
-- 2. CONVERT DOCUMENT COLUMNS FROM TEXT TO JSONB (IF NEEDED)
--    The backend stores { url, filename, approved } JSON objects for all 5 docs.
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
-- 3. ENSURE related_product_ids IS JSONB NOT NULL DEFAULT '[]'::jsonb
-- ============================================================================
UPDATE public."Product"
SET related_product_ids = '[]'::jsonb
WHERE related_product_ids IS NULL;

ALTER TABLE public."Product"
  ALTER COLUMN related_product_ids SET DEFAULT '[]'::jsonb,
  ALTER COLUMN related_product_ids SET NOT NULL;

-- ============================================================================
-- 4. UPGRADE pubchem_cid TO BIGINT (Supports up to 15-digit PubChem CIDs)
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
-- 5. NORMALIZE lead_time AND availability_status CONSTRAINTS & DEFAULTS
-- ============================================================================
UPDATE public."Product"
SET lead_time = ''
WHERE lead_time IS NULL;

ALTER TABLE public."Product"
  ALTER COLUMN lead_time SET DEFAULT '',
  ALTER COLUMN lead_time SET NOT NULL;

UPDATE public."Product"
SET availability_status = CASE
  WHEN COALESCE(quantity, 0) > 0 THEN 'in_stock'
  ELSE 'made_to_order'
END
WHERE availability_status IS NULL
   OR availability_status NOT IN ('in_stock', 'made_to_order');

ALTER TABLE public."Product"
  ALTER COLUMN availability_status SET DEFAULT 'made_to_order',
  ALTER COLUMN availability_status SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_product_availability_status'
  ) THEN
    ALTER TABLE public."Product"
      ADD CONSTRAINT chk_product_availability_status
      CHECK (availability_status IN ('in_stock', 'made_to_order'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_product_quantity_non_negative'
  ) THEN
    ALTER TABLE public."Product"
      ADD CONSTRAINT chk_product_quantity_non_negative CHECK (quantity >= 0);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_product_min_stock_non_negative'
  ) THEN
    ALTER TABLE public."Product"
      ADD CONSTRAINT chk_product_min_stock_non_negative CHECK (min_stock_level >= 0);
  END IF;
END $$;

-- ============================================================================
-- 6. INDEXES FOR FILTERING & SEARCH
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_product_availability_status
  ON public."Product" (availability_status);

-- ============================================================================
-- 7. RELOAD POSTGREST SCHEMA CACHE (Resolves PGRST204)
-- ============================================================================
NOTIFY pgrst, 'reload schema';
