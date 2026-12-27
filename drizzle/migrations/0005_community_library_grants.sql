revoke all on public.community_cases from anon, authenticated;
grant select (id, folder_id, author_name, title, setting, case_data, created_at) on public.community_cases to anon, authenticated;
grant insert (folder_id, author_name, title, setting, case_data), delete on public.community_cases to authenticated;

revoke all on public.case_folders from anon, authenticated;
grant select on public.case_folders to anon, authenticated;
grant insert (name) on public.case_folders to authenticated;

revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;