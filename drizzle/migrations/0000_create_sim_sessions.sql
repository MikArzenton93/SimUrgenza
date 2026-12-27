CREATE TABLE public.sim_sessions (
  code text PRIMARY KEY,
  host_token_hash text NOT NULL,
  view jsonb,
  version integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sim_sessions_updated_at_idx ON public.sim_sessions (updated_at);
GRANT ALL ON public.sim_sessions TO service_role;
ALTER TABLE public.sim_sessions ENABLE ROW LEVEL SECURITY;