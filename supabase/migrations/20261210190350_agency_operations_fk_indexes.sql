create index if not exists client_interactions_project_id_idx on public.client_interactions(project_id);
create index if not exists client_interactions_created_by_idx on public.client_interactions(created_by);
create index if not exists project_milestones_created_by_idx on public.project_milestones(created_by);
create index if not exists deliverables_task_id_idx on public.deliverables(task_id);
create index if not exists deliverables_created_by_idx on public.deliverables(created_by);
create index if not exists time_entries_task_id_idx on public.time_entries(task_id);
