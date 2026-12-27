create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.case_folders (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 40),
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);
grant select on public.case_folders to anon, authenticated;
grant insert on public.case_folders to authenticated;
grant all on public.case_folders to service_role;
alter table public.case_folders enable row level security;
create policy "Anyone can read case folders" on public.case_folders
  for select to anon, authenticated using (true);
create policy "Admins add case folders" on public.case_folders
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.community_cases (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.case_folders(id) on delete restrict,
  user_id uuid not null default auth.uid(),
  author_name text not null default '' check (char_length(author_name) <= 80),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  setting text not null default 'pronto-soccorso' check (setting in ('pronto-soccorso', 'territorio')),
  case_data jsonb not null,
  created_at timestamptz not null default now()
);
create index community_cases_folder_idx on public.community_cases (folder_id, created_at desc);
create index community_cases_user_idx on public.community_cases (user_id);
-- Lettura pubblica senza l'identificativo dell'account che ha aggiunto il caso.
grant select (id, folder_id, author_name, title, setting, case_data, created_at)
  on public.community_cases to anon, authenticated;
grant insert, delete on public.community_cases to authenticated;
grant all on public.community_cases to service_role;
alter table public.community_cases enable row level security;
create policy "Anyone can read community cases" on public.community_cases
  for select to anon, authenticated using (true);
create policy "Signed-in users add community cases" on public.community_cases
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Admins delete community cases" on public.community_cases
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.community_cases_limit()
returns integer language sql immutable set search_path = public as $$ select 500 $$;
grant execute on function public.community_cases_limit() to anon, authenticated, service_role;

create or replace function public.enforce_community_cases_cap()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if octet_length(new.case_data::text) > 200000 then
    raise exception 'community_case_too_large';
  end if;
  perform pg_advisory_xact_lock(hashtext('community_cases_cap'));
  if (select count(*) from public.community_cases) >= public.community_cases_limit() then
    raise exception 'community_cases_full';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_community_cases_cap() from public, anon, authenticated;
create trigger community_cases_cap before insert on public.community_cases
  for each row execute function public.enforce_community_cases_cap();

insert into public.case_folders (name, sort_order) values
  ('Trauma', 10), ('ACC', 20), ('Pediatrico', 30), ('Medico', 40),
  ('Tossicologico', 50), ('Ambientale', 60), ('Altro', 70);

insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where id = '5018dea3-e31e-4af8-ac58-7b3c14596bfd';