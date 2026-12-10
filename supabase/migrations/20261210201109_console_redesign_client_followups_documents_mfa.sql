
-- Visual Verse Console redesign: client relationship tracking, classified documents and mandatory TOTP MFA.
alter table public.clients
  add column if not exists relationship_status text not null default 'active'
    check (relationship_status in ('active','inactive','one_time')),
  add column if not exists follow_up_date date,
  add column if not exists follow_up_note text,
  add column if not exists client_source text not null default 'sourced'
    check (client_source in ('sourced','website_request'));
create index if not exists clients_follow_up_date_idx on public.clients(follow_up_date) where follow_up_date is not null;
create index if not exists clients_relationship_status_idx on public.clients(relationship_status);

alter table public.documents
  alter column project_id drop not null,
  add column if not exists client_id uuid references public.clients(id) on delete cascade,
  add column if not exists website_request_id uuid references public.website_requests(id) on delete cascade,
  add column if not exists document_category text not null default 'project'
    check (document_category in ('project','sourced_client','website_request'));
alter table public.documents drop constraint if exists documents_source_check;
alter table public.documents add constraint documents_source_check check (
  (document_category='project' and project_id is not null and client_id is null and website_request_id is null)
  or (document_category='sourced_client' and project_id is null and client_id is not null and website_request_id is null)
  or (document_category='website_request' and project_id is null and client_id is null and website_request_id is not null)
);
create index if not exists documents_client_category_idx on public.documents(client_id,document_category);
create index if not exists documents_request_category_idx on public.documents(website_request_id,document_category);

drop policy if exists documents_read on public.documents;
drop policy if exists documents_create on public.documents;
drop policy if exists documents_delete on public.documents;
create policy documents_read on public.documents for select to authenticated using (
  (document_category='project' and app_private.can_view_project(project_id))
  or (document_category='sourced_client' and app_private.can_view_client(client_id))
  or (document_category='website_request' and app_private.is_studio_admin())
);
create policy documents_create on public.documents for insert to authenticated with check (
  uploaded_by=(select auth.uid()) and (
    (document_category='project' and project_id is not null and app_private.can_view_project(project_id) and left(storage_path,37)=project_id::text||'/')
    or (document_category='sourced_client' and client_id is not null and app_private.can_view_client(client_id) and left(storage_path,8)='clients/')
    or (document_category='website_request' and website_request_id is not null and app_private.is_studio_admin() and left(storage_path,17)='website-requests/')
  )
);
create policy documents_delete on public.documents for delete to authenticated using (
  (document_category='project' and app_private.can_manage_project(project_id))
  or (document_category='sourced_client' and app_private.is_studio_admin())
  or (document_category='website_request' and app_private.is_studio_admin())
);

drop policy if exists studio_client_documents_upload on storage.objects;
create policy studio_client_documents_upload on storage.objects for insert to authenticated with check (
  bucket_id='studio-documents' and split_part(name,'/',1)='clients'
  and app_private.can_view_client(nullif(split_part(name,'/',2),'')::uuid)
  and app_private.current_studio_role()=any(array['super_admin'::studio_role,'admin'::studio_role,'project_manager'::studio_role,'creative'::studio_role])
);
drop policy if exists studio_client_documents_download on storage.objects;
create policy studio_client_documents_download on storage.objects for select to authenticated using (
  bucket_id='studio-documents' and split_part(name,'/',1)='clients'
  and app_private.can_view_client(nullif(split_part(name,'/',2),'')::uuid)
);
drop policy if exists studio_client_documents_delete on storage.objects;
create policy studio_client_documents_delete on storage.objects for delete to authenticated using (
  bucket_id='studio-documents' and split_part(name,'/',1)='clients' and app_private.is_studio_admin()
);
drop policy if exists studio_request_documents_upload on storage.objects;
create policy studio_request_documents_upload on storage.objects for insert to authenticated with check (
  bucket_id='studio-documents' and split_part(name,'/',1)='website-requests' and app_private.is_studio_admin()
);
drop policy if exists studio_request_documents_download on storage.objects;
create policy studio_request_documents_download on storage.objects for select to authenticated using (
  bucket_id='studio-documents' and split_part(name,'/',1)='website-requests' and app_private.is_studio_admin()
);
drop policy if exists studio_request_documents_delete on storage.objects;
create policy studio_request_documents_delete on storage.objects for delete to authenticated using (
  bucket_id='studio-documents' and split_part(name,'/',1)='website-requests' and app_private.is_studio_admin()
);

create or replace function app_private.mfa_access_allowed()
returns boolean language sql stable security definer set search_path=''
as $$
  select exists (
    select 1 from auth.mfa_factors f
    where f.user_id=(select auth.uid()) and f.status='verified'
  )
  and coalesce((select auth.jwt()->>'aal')='aal2',false)
$$;
revoke all on function app_private.mfa_access_allowed() from public,anon;
grant execute on function app_private.mfa_access_allowed() to authenticated;
