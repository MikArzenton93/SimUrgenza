CREATE FUNCTION public.community_case_creators()
RETURNS TABLE(case_id uuid, creator_id uuid, creator_email text)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Accesso riservato all amministratore' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT c.id, c.user_id, u.email::text
    FROM public.community_cases c
    LEFT JOIN auth.users u ON u.id = c.user_id
    ORDER BY c.created_at DESC, c.id
    LIMIT 500;
END;
$$;
REVOKE ALL ON FUNCTION public.community_case_creators() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.community_case_creators() TO authenticated;
COMMENT ON FUNCTION public.community_case_creators() IS 'Admin-only creator account details for public community cases; never part of public case responses.';