-- Finance ledger for the Visual Verse Studio Console.
create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null default 'KES' check (currency = upper(currency) and length(currency) = 3),
  transaction_type text not null default 'payment' check (transaction_type in ('payment','refund')),
  payment_type text not null default 'one_time' check (payment_type in ('deposit','instalment','one_time','balance','other')),
  payment_method text not null default 'mpesa' check (payment_method in ('mpesa','bank_transfer','cash','card','paypal','cheque','other')),
  status text not null default 'received' check (status in ('received','pending','failed')),
  transaction_date date not null default current_date,
  reference text,
  notes text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists finance_transactions_date_idx on public.finance_transactions(transaction_date desc);
create index if not exists finance_transactions_client_idx on public.finance_transactions(client_id);
create index if not exists finance_transactions_project_idx on public.finance_transactions(project_id);
create index if not exists finance_transactions_status_idx on public.finance_transactions(status);
alter table public.finance_transactions enable row level security;
revoke all on public.finance_transactions from anon, authenticated;
grant select, insert, update, delete on public.finance_transactions to authenticated;
drop policy if exists finance_transactions_read on public.finance_transactions;
create policy finance_transactions_read on public.finance_transactions for select to authenticated using (app_private.is_studio_admin());
drop policy if exists finance_transactions_create on public.finance_transactions;
create policy finance_transactions_create on public.finance_transactions for insert to authenticated with check (app_private.is_studio_admin() and created_by = (select auth.uid()));
drop policy if exists finance_transactions_edit on public.finance_transactions;
create policy finance_transactions_edit on public.finance_transactions for update to authenticated using (app_private.is_studio_admin()) with check (app_private.is_studio_admin());
drop policy if exists finance_transactions_delete on public.finance_transactions;
create policy finance_transactions_delete on public.finance_transactions for delete to authenticated using (app_private.is_studio_admin());
drop policy if exists studio_mfa_required_when_enrolled on public.finance_transactions;
create policy studio_mfa_required_when_enrolled on public.finance_transactions as restrictive for all to authenticated using (app_private.mfa_access_allowed()) with check (app_private.mfa_access_allowed());
drop policy if exists studio_password_required on public.finance_transactions;
create policy studio_password_required on public.finance_transactions as restrictive for all to authenticated using (app_private.has_password_session()) with check (app_private.has_password_session());
