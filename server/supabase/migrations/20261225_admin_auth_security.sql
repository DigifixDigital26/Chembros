-- Chembros Pharma: Admin Authentication Security Migration (Email OTP & Password Reset)
-- Safe & idempotent: preserves all existing tables and data.
-- Run this script in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. ADMIN OTP VERIFICATION TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id BIGINT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_otps_admin_created
  ON public.admin_otps (admin_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_otps_expires_at
  ON public.admin_otps (expires_at);

-- ============================================================================
-- 2. ADMIN PASSWORD RESET TABLE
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

-- ============================================================================
-- 3. GRANTS & ROW LEVEL SECURITY (Backend service_role only)
-- ============================================================================
GRANT ALL PRIVILEGES ON TABLE public.admin_otps TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.admin_password_resets TO service_role;

REVOKE ALL ON TABLE public.admin_otps FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_password_resets FROM anon, authenticated;

ALTER TABLE public.admin_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "No public access to admin_otps" ON public.admin_otps;
DROP POLICY IF EXISTS "No public access to admin_password_resets" ON public.admin_password_resets;
