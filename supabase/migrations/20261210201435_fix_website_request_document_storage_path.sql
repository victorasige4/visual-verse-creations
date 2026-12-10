-- Fix the request-document folder prefix check (website-requests/ is 17 characters).
drop policy if exists documents_create on public.documents;
create policy documents_create on public.documents for insert to authenticated with check (
  uploaded_by=(select auth.uid()) and (
    (document_category='project' and project_id is not null and app_private.can_view_project(project_id) and left(storage_path,37)=project_id::text||'/')
    or (document_category='sourced_client' and client_id is not null and app_private.can_view_client(client_id) and left(storage_path,8)='clients/')
    or (document_category='website_request' and website_request_id is not null and app_private.is_studio_admin() and left(storage_path,17)='website-requests/')
  )
);