-- HK LOADX Company KYC document register.
-- Additive only. Company profiles and existing load/insurance workflows are unchanged.

create table if not exists public.company_kyc_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  document_type text not null check (document_type in (
    'company_pan','gst_certificate','business_registration','address_proof','owner_identity'
  )),
  storage_path text not null,
  document_number text,
  expires_on date,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','approved','rejected')),
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists company_kyc_documents_owner_idx
  on public.company_kyc_documents(company_id, document_type, created_at desc);

alter table public.company_kyc_documents enable row level security;
revoke all on public.company_kyc_documents from anon, authenticated;
grant select, insert, update on public.company_kyc_documents to authenticated;

drop policy if exists "Company reads own KYC documents" on public.company_kyc_documents;
create policy "Company reads own KYC documents"
on public.company_kyc_documents for select to authenticated
using (
  exists (
    select 1 from public.companies c
    where c.id = company_kyc_documents.company_id
      and c.user_id = (select auth.uid())
  )
  or (select public.is_hkloadx_admin())
);

drop policy if exists "Company submits own KYC documents" on public.company_kyc_documents;
create policy "Company submits own KYC documents"
on public.company_kyc_documents for insert to authenticated
with check (
  verification_status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and rejection_reason is null
  and split_part(storage_path, '/', 1) = (select auth.uid())::text
  and exists (
    select 1 from public.companies c
    where c.id = company_kyc_documents.company_id
      and c.user_id = (select auth.uid())
  )
);

drop policy if exists "Admin manages Company KYC documents" on public.company_kyc_documents;
create policy "Admin manages Company KYC documents"
on public.company_kyc_documents for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

comment on table public.company_kyc_documents is
  'Private KYC register for Company accounts. File bytes remain in hkloadx-private-documents.';
