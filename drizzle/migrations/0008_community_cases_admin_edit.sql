grant update (folder_id, author_name, title, setting, case_data) on public.community_cases to authenticated;

create policy "Admins edit community cases" on public.community_cases
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));