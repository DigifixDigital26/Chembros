-- Chembros Pharma: Complete Idempotent Schema Synchronization Migration
-- Synchronizes live Supabase PostgreSQL tables ("Product", "enquiries") with backend repositories.
-- Safe & idempotent: preserves all existing tables and records.
-- Run this entire script in the Supabase SQL Editor.

-- ============================================================================
-- 1. PRODUCT TABLE SYNCHRONIZATION (public."Product")
-- ============================================================================

-- Add any missing columns with exact PostgreSQL types & defaults
ALTER TABLE public."Product"
  ADD COLUMN IF NOT EXISTS availability_status VARCHAR(30) NOT NULL DEFAULT 'made_to_order',
  ADD COLUMN IF NOT EXISTS lead_time VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS coa_document JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS hplc_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS nmr_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS related_product_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

-- If coa_document, hplc_report, or nmr_report were previously created as TEXT, safely convert them to JSONB
DO $$
DECLARE
  col_name TEXT;
BEGIN
  FOREACH col_name IN ARRAY ARRAY['coa_document', 'hplc_report', 'nmr_report']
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
      EXECUTE format(
        'ALTER TABLE public."Product" ALTER COLUMN %I SET DEFAULT ''{}''::jsonb, ALTER COLUMN %I SET NOT NULL',
        col_name, col_name
      );
    END IF;
  END LOOP;
END $$;

UPDATE public."Product"
SET lead_time = ''
WHERE lead_time IS NULL;

ALTER TABLE public."Product"
  ALTER COLUMN lead_time SET DEFAULT '',
  ALTER COLUMN lead_time SET NOT NULL;

-- Ensure availability_status has valid values, NOT NULL, default, and CHECK constraint
UPDATE public."Product"
SET availability_status = CASE WHEN COALESCE(quantity, 0) > 0 THEN 'in_stock' ELSE 'made_to_order' END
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

-- Ensure quantity cannot be negative at database level
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_product_quantity_non_negative'
  ) THEN
    ALTER TABLE public."Product"
      ADD CONSTRAINT chk_product_quantity_non_negative CHECK (quantity >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_product_availability_status ON public."Product" (availability_status);

-- ============================================================================
-- 2. ENQUIRY TABLE SYNCHRONIZATION (public.enquiries)
-- ============================================================================
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS internal_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS assigned_to BIGINT NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_replies JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_enquiries_assigned_to ON public.enquiries (assigned_to);
CREATE INDEX IF NOT EXISTS idx_enquiries_is_archived ON public.enquiries (is_archived);

-- ============================================================================
-- 3. RELOAD POSTGREST SCHEMA CACHE (Fixes PGRST204 immediately)
-- ============================================================================
NOTIFY pgrst, 'reload schema';
