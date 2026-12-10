alter table public.projects
  add column if not exists planned_start_date date,
  add column if not exists project_type text,
  add column if not exists budget numeric(12,2),
  add column if not exists health_status text not null default 'on_track'
    check (health_status in ('on_track','at_risk','off_track'));

alter table public.tasks
  add column if not exists start_date date,
  add column if not exists priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  add column if not exists estimated_hours numeric(7,2)
    check (estimated_hours is null or estimated_hours >= 0),
  add column if not exists actual_hours numeric(7,2)
    check (actual_hours is null or actual_hours >= 0);

create table if not exists public.client_interactions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  interaction_type text not null default 'meeting'
    check (interaction_type in ('meeting','call','email','message','note','review')),
  subject text not null check (length(btrim(subject)) > 0),
  notes text,
  interaction_date timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  description text,
  due_date date,
  status text not null default 'upcoming'
    check (status in ('upcoming','in_progress','completed','blocked')),
  sort_order integer not null default 0,
  completed_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null check (length(btrim(title)) > 0),
  description text,
  deliverable_type text not null default 'design'
    check (deliverable_type in ('design','brand_asset','website','video','photography','document','campaign','other')),
  status text not null default 'brief'
    check (status in ('brief','in_production','internal_review','client_review','approved','delivered','revision')),
  assigned_to uuid references public.team_memberships(user_id) on delete set null,
  due_date date,
  version integer not null default 1 check (version > 0),
  feedback text,
  approved_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  user_id uuid not null references public.team_memberships(user_id),
  work_date date not null default current_date,
  hours numeric(6,2) not null check (hours > 0 and hours <= 24),
  description text,
  billable boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists client_interactions_client_date_idx on public.client_interactions(client_id, interaction_date desc);
create index if not exists client_interactions_project_id_idx on public.client_interactions(project_id);
create index if not exists client_interactions_created_by_idx on public.client_interactions(created_by);
create index if not exists project_milestones_project_due_idx on public.project_milestones(project_id, due_date);
create index if not exists project_milestones_created_by_idx on public.project_milestones(created_by);
create index if not exists deliverables_project_status_idx on public.deliverables(project_id, status);
create index if not exists deliverables_assigned_to_idx on public.deliverables(assigned_to);
create index if not exists deliverables_task_id_idx on public.deliverables(task_id);
create index if not exists deliverables_created_by_idx on public.deliverables(created_by);
create index if not exists time_entries_project_date_idx on public.time_entries(project_id, work_date desc);
create index if not exists time_entries_user_date_idx on public.time_entries(user_id, work_date desc);
create index if not exists time_entries_task_id_idx on public.time_entries(task_id);
create index if not exists projects_planned_start_date_idx on public.projects(planned_start_date);
create index if not exists tasks_assigned_to_idx on public.tasks(assigned_to);
create index if not exists tasks_due_date_idx on public.tasks(due_date);

alter table public.client_interactions enable row level security;
alter table public.project_milestones enable row level security;
alter table public.deliverables enable row level security;
alter table public.time_entries enable row level security;

revoke all on public.client_interactions, public.project_milestones, public.deliverables, public.time_entries from anon, authenticated;
grant select, insert, update, delete on public.client_interactions, public.project_milestones, public.deliverables, public.time_entries to authenticated;

drop policy if exists client_interactions_read on public.client_interactions;
create policy client_interactions_read on public.client_interactions for select to authenticated
  using (app_private.can_view_client(client_id));
drop policy if exists client_interactions_create on public.client_interactions;
create policy client_interactions_create on public.client_interactions for insert to authenticated
  with check (app_private.is_studio_admin() and created_by = (select auth.uid()));
drop policy if exists client_interactions_edit on public.client_interactions;
create policy client_interactions_edit on public.client_interactions for update to authenticated
  using (app_private.is_studio_admin()) with check (app_private.is_studio_admin());
drop policy if exists client_interactions_delete on public.client_interactions;
create policy client_interactions_delete on public.client_interactions for delete to authenticated
  using (app_private.is_studio_admin());

drop policy if exists project_milestones_read on public.project_milestones;
create policy project_milestones_read on public.project_milestones for select to authenticated
  using (app_private.can_view_project(project_id));
drop policy if exists project_milestones_create on public.project_milestones;
create policy project_milestones_create on public.project_milestones for insert to authenticated
  with check (app_private.can_manage_project(project_id) and created_by = (select auth.uid()));
drop policy if exists project_milestones_edit on public.project_milestones;
create policy project_milestones_edit on public.project_milestones for update to authenticated
  using (app_private.can_manage_project(project_id)) with check (app_private.can_manage_project(project_id));
drop policy if exists project_milestones_delete on public.project_milestones;
create policy project_milestones_delete on public.project_milestones for delete to authenticated
  using (app_private.can_manage_project(project_id));

drop policy if exists deliverables_read on public.deliverables;
create policy deliverables_read on public.deliverables for select to authenticated
  using (app_private.can_view_project(project_id));
drop policy if exists deliverables_create on public.deliverables;
create policy deliverables_create on public.deliverables for insert to authenticated
  with check (app_private.can_manage_project(project_id) and created_by = (select auth.uid()));
drop policy if exists deliverables_edit on public.deliverables;
create policy deliverables_edit on public.deliverables for update to authenticated
  using (app_private.can_manage_project(project_id)) with check (app_private.can_manage_project(project_id));
drop policy if exists deliverables_delete on public.deliverables;
create policy deliverables_delete on public.deliverables for delete to authenticated
  using (app_private.can_manage_project(project_id));

drop policy if exists time_entries_read on public.time_entries;
create policy time_entries_read on public.time_entries for select to authenticated
  using (app_private.can_view_project(project_id));
drop policy if exists time_entries_create on public.time_entries;
create policy time_entries_create on public.time_entries for insert to authenticated
  with check (app_private.can_view_project(project_id) and user_id = (select auth.uid()));
drop policy if exists time_entries_edit on public.time_entries;
create policy time_entries_edit on public.time_entries for update to authenticated
  using (user_id = (select auth.uid()) or app_private.is_studio_admin())
  with check (app_private.can_view_project(project_id) and (user_id = (select auth.uid()) or app_private.is_studio_admin()));
drop policy if exists time_entries_delete on public.time_entries;
create policy time_entries_delete on public.time_entries for delete to authenticated
  using (user_id = (select auth.uid()) or app_private.is_studio_admin());

drop policy if exists studio_mfa_required_when_enrolled on public.client_interactions;
create policy studio_mfa_required_when_enrolled on public.client_interactions as restrictive for all to authenticated
  using (app_private.mfa_access_allowed()) with check (app_private.mfa_access_allowed());
drop policy if exists studio_password_required on public.client_interactions;
create policy studio_password_required on public.client_interactions as restrictive for all to authenticated
  using (app_private.has_password_session()) with check (app_private.has_password_session());
drop policy if exists studio_mfa_required_when_enrolled on public.client_interactions;
create policy studio_mfa_required_when_enrolled on public.project_milestones as restrictive for all to authenticated
  using (app_private.mfa_access_allowed()) with check (app_private.mfa_access_allowed());
drop policy if exists studio_password_required on public.client_interactions;
create policy studio_password_required on public.project_milestones as restrictive for all to authenticated
  using (app_private.has_password_session()) with check (app_private.has_password_session());
drop policy if exists studio_mfa_required_when_enrolled on public.client_interactions;
create policy studio_mfa_required_when_enrolled on public.deliverables as restrictive for all to authenticated
  using (app_private.mfa_access_allowed()) with check (app_private.mfa_access_allowed());
drop policy if exists studio_password_required on public.client_interactions;
create policy studio_password_required on public.deliverables as restrictive for all to authenticated
  using (app_private.has_password_session()) with check (app_private.has_password_session());
drop policy if exists studio_mfa_required_when_enrolled on public.client_interactions;
create policy studio_mfa_required_when_enrolled on public.time_entries as restrictive for all to authenticated
  using (app_private.mfa_access_allowed()) with check (app_private.mfa_access_allowed());
drop policy if exists studio_password_required on public.client_interactions;
create policy studio_password_required on public.time_entries as restrictive for all to authenticated
  using (app_private.has_password_session()) with check (app_private.has_password_session());
