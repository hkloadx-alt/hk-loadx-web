-- HK LOADX Transporter / Fleet Owner foundation.
-- Existing Driver and Company registration flows remain unchanged.

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role = any (array['admin','executive','company','driver','transporter','pending']::text[]));

create table if not exists public.transporters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null,
  contact_person text not null,
  email text not null,
  phone text not null,
  gstin text,
  address text not null,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','approved','rejected')),
  account_status text not null default 'pending'
    check (account_status in ('pending','active','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transporter_vehicles (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null references public.transporters(id) on delete cascade,
  assigned_driver_id uuid references public.drivers(id) on delete set null,
  vehicle_type text not null,
  registration_number text not null unique,
  capacity_tonnes numeric check (capacity_tonnes is null or capacity_tonnes > 0),
  rc_document_path text not null,
  vehicle_photo_path text not null,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','approved','rejected')),
  availability boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transporter_driver_links (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null references public.transporters(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  link_status text not null default 'pending'
    check (link_status in ('pending','approved','rejected','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (transporter_id, driver_id)
);

create index if not exists transporter_vehicles_transporter_idx
  on public.transporter_vehicles(transporter_id);
create index if not exists transporter_vehicles_driver_idx
  on public.transporter_vehicles(assigned_driver_id);
create index if not exists transporter_driver_links_driver_idx
  on public.transporter_driver_links(driver_id);

alter table public.transporters enable row level security;
alter table public.transporter_vehicles enable row level security;
alter table public.transporter_driver_links enable row level security;

revoke all on public.transporters, public.transporter_vehicles, public.transporter_driver_links from anon, authenticated;
grant select, insert, update, delete on public.transporters to authenticated;
grant select, insert, update, delete on public.transporter_vehicles to authenticated;
grant select, insert, update, delete on public.transporter_driver_links to authenticated;

drop policy if exists "Transporters read own or admin" on public.transporters;
create policy "Transporters read own or admin"
on public.transporters for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_hkloadx_admin()));

drop policy if exists "Transporters admin full access" on public.transporters;
create policy "Transporters admin full access"
on public.transporters for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

drop policy if exists "Transporter vehicles read own or admin" on public.transporter_vehicles;
create policy "Transporter vehicles read own or admin"
on public.transporter_vehicles for select to authenticated
using (
  exists (
    select 1 from public.transporters t
    where t.id = transporter_vehicles.transporter_id
      and t.user_id = (select auth.uid())
  ) or (select public.is_hkloadx_admin())
);

drop policy if exists "Active transporter can submit own vehicles" on public.transporter_vehicles;
create policy "Active transporter can submit own vehicles"
on public.transporter_vehicles for insert to authenticated
with check (
  verification_status = 'pending'
  and exists (
    select 1 from public.transporters t
    where t.id = transporter_vehicles.transporter_id
      and t.user_id = (select auth.uid())
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  )
);

drop policy if exists "Transporter vehicles admin full access" on public.transporter_vehicles;
create policy "Transporter vehicles admin full access"
on public.transporter_vehicles for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

drop policy if exists "Transporter driver links read by parties or admin" on public.transporter_driver_links;
create policy "Transporter driver links read by parties or admin"
on public.transporter_driver_links for select to authenticated
using (
  exists (
    select 1 from public.transporters t
    where t.id = transporter_driver_links.transporter_id
      and t.user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.drivers d
    where d.id = transporter_driver_links.driver_id
      and d.user_id = (select auth.uid())
  )
  or (select public.is_hkloadx_admin())
);

drop policy if exists "Transporter driver links admin full access" on public.transporter_driver_links;
create policy "Transporter driver links admin full access"
on public.transporter_driver_links for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

-- Preserve existing Driver and Company signup behavior; add Transporter signup.
create or replace function public.handle_new_hkloadx_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, full_name, phone, role, preferred_language)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case
      when new.raw_user_meta_data ->> 'account_type' = 'driver' then 'driver'
      when new.raw_user_meta_data ->> 'account_type' = 'company' then 'company'
      when new.raw_user_meta_data ->> 'account_type' = 'transporter' then 'transporter'
      else 'pending'
    end,
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'en')
  )
  on conflict (id) do nothing;

  if new.raw_user_meta_data ->> 'account_type' = 'driver' then
    insert into public.drivers (user_id, licence_number, availability, verification_status, account_status)
    values (new.id, new.raw_user_meta_data ->> 'licence_number', false, 'pending', 'pending')
    on conflict (user_id) do nothing;
  end if;

  if new.raw_user_meta_data ->> 'account_type' = 'company' then
    insert into public.companies (
      user_id, company_name, email, phone, gstin, address, verification_status, account_status
    ) values (
      new.id, new.raw_user_meta_data ->> 'company_name', new.email,
      new.raw_user_meta_data ->> 'phone', new.raw_user_meta_data ->> 'gstin',
      new.raw_user_meta_data ->> 'address', 'approved', 'active'
    );
  end if;

  if new.raw_user_meta_data ->> 'account_type' = 'transporter' then
    insert into public.transporters (
      user_id, business_name, contact_person, email, phone, gstin, address,
      verification_status, account_status
    ) values (
      new.id,
      trim(coalesce(new.raw_user_meta_data ->> 'business_name', '')),
      trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')),
      lower(trim(coalesce(new.email, ''))),
      trim(coalesce(new.raw_user_meta_data ->> 'phone', '')),
      nullif(trim(coalesce(new.raw_user_meta_data ->> 'gstin', '')), ''),
      trim(coalesce(new.raw_user_meta_data ->> 'address', '')),
      'pending',
      'pending'
    );
  end if;

  return new;
end;
$function$;

-- Permit verified Transporter accounts to upload and view only their own private fleet documents.
drop policy if exists "Driver Company upload own documents" on storage.objects;
create policy "Driver Company upload own documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'hkloadx-private-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('driver','company','transporter')
  )
);

drop policy if exists "Driver Company view own documents" on storage.objects;
create policy "Driver Company view own documents"
on storage.objects for select to authenticated
using (
  bucket_id = 'hkloadx-private-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('driver','company','transporter')
  )
);


-- Driver consent: a transporter may invite only an already approved and active driver.
drop policy if exists "Active transporter invite approved drivers" on public.transporter_driver_links;
create policy "Active transporter invite approved drivers"
on public.transporter_driver_links for insert to authenticated
with check (
  link_status = 'pending'
  and exists (
    select 1 from public.transporters t
    where t.id = transporter_driver_links.transporter_id
      and t.user_id = (select auth.uid())
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  )
  and exists (
    select 1 from public.drivers d
    where d.id = transporter_driver_links.driver_id
      and d.verification_status = 'approved'
      and d.account_status = 'active'
  )
);

drop policy if exists "Driver responds to own transporter invitation" on public.transporter_driver_links;
create policy "Driver responds to own transporter invitation"
on public.transporter_driver_links for update to authenticated
using (
  link_status = 'pending'
  and exists (
    select 1 from public.drivers d
    where d.id = transporter_driver_links.driver_id
      and d.user_id = (select auth.uid())
  )
)
with check (
  link_status in ('approved','rejected')
  and exists (
    select 1 from public.drivers d
    where d.id = transporter_driver_links.driver_id
      and d.user_id = (select auth.uid())
  )
);


-- SECURITY DEFINER helpers expose only an approved Driver match, not the Drivers directory.
create or replace function public.find_approved_driver_for_transporter(p_licence_number text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $function$
  select d.id
  from public.drivers d
  where upper(trim(d.licence_number)) = upper(trim(p_licence_number))
    and d.verification_status = 'approved'
    and d.account_status = 'active'
    and exists (
      select 1 from public.transporters t
      where t.user_id = auth.uid()
        and t.verification_status = 'approved'
        and t.account_status = 'active'
    )
  limit 1;
$function$;

revoke all on function public.find_approved_driver_for_transporter(text) from public, anon;
grant execute on function public.find_approved_driver_for_transporter(text) to authenticated;

create or replace function public.is_approved_active_hkloadx_driver(p_driver_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.drivers d
    where d.id = p_driver_id
      and d.verification_status = 'approved'
      and d.account_status = 'active'
  );
$function$;

revoke all on function public.is_approved_active_hkloadx_driver(uuid) from public, anon;
grant execute on function public.is_approved_active_hkloadx_driver(uuid) to authenticated;

drop policy if exists "Active transporter invite approved drivers" on public.transporter_driver_links;
create policy "Active transporter invite approved drivers"
on public.transporter_driver_links for insert to authenticated
with check (
  link_status = 'pending'
  and exists (
    select 1 from public.transporters t
    where t.id = transporter_driver_links.transporter_id
      and t.user_id = (select auth.uid())
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  )
  and (select public.is_approved_active_hkloadx_driver(transporter_driver_links.driver_id))
);


-- Allow Admins to create short-lived signed links for private fleet documents.
drop policy if exists "Admins view transporter fleet documents" on storage.objects;
create policy "Admins view transporter fleet documents"
on storage.objects for select to authenticated
using (
  bucket_id = 'hkloadx-private-documents'
  and (select public.is_hkloadx_admin())
);
