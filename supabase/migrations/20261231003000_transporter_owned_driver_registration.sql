-- HK LOADX: Transporter-owned Driver onboarding.
-- Existing Individual Driver signup remains unchanged. Transporter Drivers are
-- new auth users created only through a single-use, email-bound invitation.

alter table public.drivers
  add column if not exists transporter_id uuid
  references public.transporters(id) on delete set null;

create index if not exists drivers_transporter_id_idx
  on public.drivers(transporter_id)
  where transporter_id is not null;

create table if not exists public.transporter_driver_invites (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null references public.transporters(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  licence_number text not null,
  invite_token uuid not null unique default gen_random_uuid(),
  invite_status text not null default 'pending'
    check (invite_status in ('pending','accepted','revoked','expired')),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint transporter_driver_invites_email_lower
    check (email = lower(trim(email))),
  constraint transporter_driver_invites_name_nonempty
    check (length(trim(full_name)) > 0),
  constraint transporter_driver_invites_phone_nonempty
    check (length(trim(phone)) > 0),
  constraint transporter_driver_invites_licence_nonempty
    check (length(trim(licence_number)) > 0)
);

create index if not exists transporter_driver_invites_owner_idx
  on public.transporter_driver_invites(transporter_id, created_at desc);

create unique index if not exists transporter_driver_invites_one_pending_email
  on public.transporter_driver_invites(transporter_id, email)
  where invite_status = 'pending';

alter table public.transporter_driver_invites enable row level security;
revoke all on public.transporter_driver_invites from anon, authenticated;
grant select, insert on public.transporter_driver_invites to authenticated;

drop policy if exists "Transporter reads own Driver invitations" on public.transporter_driver_invites;
create policy "Transporter reads own Driver invitations"
on public.transporter_driver_invites for select to authenticated
using (
  exists (
    select 1 from public.transporters t
    where t.id = transporter_driver_invites.transporter_id
      and t.user_id = (select auth.uid())
  )
  or (select public.is_hkloadx_admin())
);

drop policy if exists "Active Transporter creates own Driver invitations" on public.transporter_driver_invites;
create policy "Active Transporter creates own Driver invitations"
on public.transporter_driver_invites for insert to authenticated
with check (
  invite_status = 'pending'
  and accepted_user_id is null
  and exists (
    select 1 from public.transporters t
    where t.id = transporter_driver_invites.transporter_id
      and t.user_id = (select auth.uid())
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  )
);

drop policy if exists "Transporter Driver invitations admin full access" on public.transporter_driver_invites;
create policy "Transporter Driver invitations admin full access"
on public.transporter_driver_invites for all to authenticated
using ((select public.is_hkloadx_admin()))
with check ((select public.is_hkloadx_admin()));

-- Drivers may be read by their owning Transporter only; no shared Driver directory.
drop policy if exists "Drivers read by owning Transporter" on public.drivers;
create policy "Drivers read by owning Transporter"
on public.drivers for select to authenticated
using (
  transporter_id is not null
  and exists (
    select 1 from public.transporters t
    where t.id = drivers.transporter_id
      and t.user_id = (select auth.uid())
  )
);

-- Individual Drivers continue registering their own vehicles. Fleet Drivers do not.
drop policy if exists "Vehicles register pending" on public.vehicles;
create policy "Vehicles register pending"
on public.vehicles for insert to authenticated
with check (
  verification_status = 'pending'
  and exists (
    select 1 from public.drivers d
    where d.id = vehicles.driver_id
      and d.user_id = (select auth.uid())
      and d.transporter_id is null
  )
);

-- Retire the old shared-pool invitation and licence-number lookup workflow.
drop policy if exists "Active transporter invite approved drivers" on public.transporter_driver_links;
drop policy if exists "Driver responds to own transporter invitation" on public.transporter_driver_links;
revoke all on function public.find_approved_driver_for_transporter(text) from public, anon, authenticated;

-- The signup trigger is the only path that can attach a newly created auth user
-- to a Transporter. Client metadata cannot choose a transporter_id.
create or replace function public.handle_new_hkloadx_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_account_type text := new.raw_user_meta_data ->> 'account_type';
  v_invite_token uuid;
  v_invite public.transporter_driver_invites%rowtype;
begin
  if v_account_type = 'transporter_driver' then
    begin
      v_invite_token := nullif(new.raw_user_meta_data ->> 'transporter_invite_token', '')::uuid;
    exception when invalid_text_representation then
      raise exception 'A valid Transporter invitation is required.';
    end;

    if v_invite_token is null or new.email is null then
      raise exception 'A valid Transporter invitation and email are required.';
    end if;

    select * into v_invite
    from public.transporter_driver_invites i
    where i.invite_token = v_invite_token
      and i.email = lower(trim(new.email))
      and i.invite_status = 'pending'
      and i.expires_at > now()
    for update;

    if not found then
      raise exception 'This Transporter invitation is invalid, expired, already used, or belongs to another email.';
    end if;

    if not exists (
      select 1 from public.transporters t
      where t.id = v_invite.transporter_id
        and t.verification_status = 'approved'
        and t.account_status = 'active'
    ) then
      raise exception 'The inviting Transporter is not active.';
    end if;
  end if;

  insert into public.profiles (id, full_name, phone, role, preferred_language)
  values (
    new.id,
    case when v_account_type = 'transporter_driver'
      then v_invite.full_name else new.raw_user_meta_data ->> 'full_name' end,
    case when v_account_type = 'transporter_driver'
      then v_invite.phone else new.raw_user_meta_data ->> 'phone' end,
    case
      when v_account_type in ('driver','transporter_driver') then 'driver'
      when v_account_type = 'company' then 'company'
      when v_account_type = 'transporter' then 'transporter'
      else 'pending'
    end,
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'en')
  )
  on conflict (id) do nothing;

  if v_account_type = 'driver' then
    insert into public.drivers (user_id, licence_number, availability, verification_status, account_status)
    values (new.id, new.raw_user_meta_data ->> 'licence_number', false, 'pending', 'pending')
    on conflict (user_id) do nothing;
  elsif v_account_type = 'transporter_driver' then
    insert into public.drivers (
      user_id, licence_number, transporter_id, availability, verification_status, account_status
    ) values (
      new.id, v_invite.licence_number, v_invite.transporter_id, false, 'pending', 'pending'
    );

    insert into public.transporter_driver_links (transporter_id, driver_id, link_status)
    select v_invite.transporter_id, d.id, 'approved'
    from public.drivers d
    where d.user_id = new.id
    on conflict (transporter_id, driver_id)
    do update set link_status = 'approved', updated_at = now();

    update public.transporter_driver_invites
    set invite_status = 'accepted',
        accepted_user_id = new.id,
        accepted_at = now()
    where id = v_invite.id;
  end if;

  if v_account_type = 'company' then
    insert into public.companies (
      user_id, company_name, email, phone, gstin, address, verification_status, account_status
    ) values (
      new.id, new.raw_user_meta_data ->> 'company_name', new.email,
      new.raw_user_meta_data ->> 'phone', new.raw_user_meta_data ->> 'gstin',
      new.raw_user_meta_data ->> 'address', 'approved', 'active'
    );
  end if;

  if v_account_type = 'transporter' then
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

revoke all on function public.handle_new_hkloadx_user() from public, anon, authenticated;
