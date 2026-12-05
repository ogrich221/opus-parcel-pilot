DROP POLICY IF EXISTS public_settings ON public.company_settings;
REVOKE SELECT ON public.company_settings FROM anon;
CREATE POLICY admin_select_settings
  ON public.company_settings
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));