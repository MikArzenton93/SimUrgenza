CREATE TABLE public.example_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  setting text NOT NULL DEFAULT 'pronto-soccorso',
  case_data jsonb NOT NULL,
  attribution text NOT NULL,
  source_file text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX example_cases_order_idx ON public.example_cases (sort_order, slug);
GRANT SELECT ON public.example_cases TO anon, authenticated;
GRANT ALL ON public.example_cases TO service_role;
ALTER TABLE public.example_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read example cases" ON public.example_cases FOR SELECT TO anon, authenticated USING (true);