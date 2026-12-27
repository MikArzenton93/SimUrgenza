CREATE TABLE public.saved_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  setting text NOT NULL DEFAULT 'pronto-soccorso',
  case_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX saved_cases_user_updated_idx ON public.saved_cases (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_cases TO authenticated;
GRANT ALL ON public.saved_cases TO service_role;
ALTER TABLE public.saved_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their saved cases" ON public.saved_cases FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create their saved cases" ON public.saved_cases FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners update their saved cases" ON public.saved_cases FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their saved cases" ON public.saved_cases FOR DELETE TO authenticated USING (user_id = (select auth.uid()));