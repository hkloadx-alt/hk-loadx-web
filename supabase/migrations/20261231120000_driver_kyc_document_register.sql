-- HK LOADX Individual Driver and owned-vehicle KYC document register.
-- Additive only. No existing Driver, Company or Transporter records are changed.

create table if not exists public.driver_kyc_documents (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete cascade,
  document_type text not null check (document_type in (
    'driver_license','driver_identity','driver_address',
    'vehicle_rc','vehicle_insurance','vehicle_permit','vehicle_fitness'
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
  constraint driver_kyc_vehicle_document_scope check (
    (document_type in ('vehicle_rc','vehicle_insurance','vehicle_permit','vehicle_fitness') and vehicle_id is not null)
    or
    (document_type in ('driver_license','driver_identity','driver_address') and vehicle_id is null)
  )
);

create index if not exists driver_kyc_documents_owner_idx
  on public.driver_kyc_documents(driver_id, vehicle_id, document_type, created_at desc);

alter table public.driver_kyc_documents enable row level security;
revoke all on public.driver_kyc_documents from anon, authenticated;
grant select, insert, update on public.driver_kyc_documents to authenticated;

drop policy if exists "Driver reads own KYC documents" on public.driver_kyc_documents;
create policy "Driver reads own KYC documents"
on public.driver_kyc_documents for select to authenticated
using (
  exists (
    select 1 from public.drivers d
    where d.id = driver_kyc_documents.driver_id
      and d.user_id = (select auth.uid())
  )
  or (select public.is_hkloadx_admin())
);

drop policy if exists "Driver submits own KYC documents" on public.driver_kyc_documents;
create policy "Driver submits own KYC documents"
on public.driver_kyc_documents for insert to authenticated
with check (
  verification_status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and rejection_reason is null
  and split_part(storage_path, '/', 1) = (select auth.uid())::text
  and exists (
    select 1 from public.drivers d
    where d.id = driver_kyc_documents.driver_id
      and d.user_id = (select auth.uid())
  )
  and (
    vehicle_id is null
    or exists (
      select 1 from public.vehicles v
      join public.drivers d on d.id = v.driver_id
      where v.id = driver_kyc_documents.vehicle_id
        and d.id = driver_kyc_documents.driver_id
        and d.user_id = (select auth.uid())
    )
  )
);

drop policy if exists "Admin manages Driver KYC documents" on public.driver_kyc_documents;
create policy "Admin manages Driver KYC documents"
on public.driver_kyc_documents for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

comment on table public.driver_kyc_documents is
  'Private KYC register for Individual Drivers and their own vehicles. File bytes remain in hkloadx-private-documents.';
