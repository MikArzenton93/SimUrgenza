grant update (name), delete on public.case_folders to authenticated;
create policy "Admins rename case folders" on public.case_folders
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete case folders" on public.case_folders
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));