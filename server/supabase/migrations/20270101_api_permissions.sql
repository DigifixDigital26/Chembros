-- For an existing Chembros installation using the Express repositories.
-- Requires the publication and auth migrations. No table or data changes.
BEGIN;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Publication" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles, public."Category", public."Product", public.enquiries,
  public.admin_otps, public.admin_password_resets, public."Publication" FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles, public."Category", public."Product",
  public.enquiries, public.admin_otps, public.admin_password_resets, public."Publication" TO service_role;
DO $$
BEGIN
  IF to_regclass('public."Inquiry"') IS NOT NULL THEN
    REVOKE ALL ON TABLE public."Inquiry" FROM PUBLIC, anon, authenticated;
  END IF;
END $$;
COMMIT;
NOTIFY pgrst, 'reload schema';
