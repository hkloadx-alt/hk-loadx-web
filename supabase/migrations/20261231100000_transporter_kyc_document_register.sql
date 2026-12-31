-- HK LOADX Transporter KYC and fleet document register.
-- Additive only: existing Company and Individual Driver workflows are untouched.

create table if not exists public.transporter_kyc_documents (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null references public.transporters(id) on delete cascade,
  vehicle_id uuid references public.transporter_vehicles(id) on delete cascade,
  document_type text not null check (document_type in (
    'business_pan','gst_certificate','business_registration','address_proof',
    'owner_identity','vehicle_rc','vehicle_insurance','vehicle_permit','vehicle_fitness'
  )),
  storage_path text not null,
  document_number text,
  issued_on date,
  expires_on date,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','approved','rejected')),
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transporter_kyc_vehicle_document_scope check (
    (document_type in ('vehicle_rc','vehicle_insurance','vehicle_permit','vehicle_fitness') and vehicle_id is not null)
    or
    (document_type in ('business_pan','gst_certificate','business_registration','address_proof','owner_identity') and vehicle_id is null)
  )
);

create index if not exists transporter_kyc_documents_owner_idx
  on public.transporter_kyc_documents(transporter_id, vehicle_id, document_type, created_at desc);

alter table public.transporter_kyc_documents enable row level security;
revoke all on public.transporter_kyc_documents from anon, authenticated;
grant select, insert, update on public.transporter_kyc_documents to authenticated;

drop policy if exists "Transporter reads own KYC documents" on public.transporter_kyc_documents;
create policy "Transporter reads own KYC documents"
on public.transporter_kyc_documents for select to authenticated
using (
  exists (
    select 1 from public.transporters t
    where t.id = transporter_kyc_documents.transporter_id
      and t.user_id = (select auth.uid())
  )
  or (select public.is_hkloadx_admin())
);

drop policy if exists "Transporter submits own KYC documents" on public.transporter_kyc_documents;
create policy "Transporter submits own KYC documents"
on public.transporter_kyc_documents for insert to authenticated
with check (
  verification_status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and rejection_reason is null
  and split_part(storage_path, '/', 1) = (select auth.uid())::text
  and exists (
    select 1 from public.transporters t
    where t.id = transporter_kyc_documents.transporter_id
      and t.user_id = (select auth.uid())
  )
  and (
    vehicle_id is null
    or exists (
      select 1 from public.transporter_vehicles v
      where v.id = transporter_kyc_documents.vehicle_id
        and v.transporter_id = transporter_kyc_documents.transporter_id
    )
  )
);

drop policy if exists "Admin manages transporter KYC documents" on public.transporter_kyc_documents;
create policy "Admin manages transporter KYC documents"
on public.transporter_kyc_documents for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

comment on table public.transporter_kyc_documents is
  'Private KYC register for Transporter business and its vehicles. File bytes remain in hkloadx-private-documents.';
