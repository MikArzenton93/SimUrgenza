alter table public.example_cases add column folder_id uuid references public.case_folders(id) on delete set null;
create index example_cases_folder_idx on public.example_cases (folder_id);

update public.example_cases e set folder_id = f.id
from public.case_folders f
where f.name = case e.slug
  when 'overdose-paziente-armato' then 'Tossicologico'
  when 'ipotermia-trauma-arresto' then 'Ambientale'
  when 'trauma-cranico-pediatrico-erniazione' then 'Pediatrico'
  else 'Trauma' end;