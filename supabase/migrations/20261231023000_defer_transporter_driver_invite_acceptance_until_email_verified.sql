-- Defer Transporter Driver invitation acceptance until the invited email is verified.
-- Existing accepted invitations and already-created Driver records are not rewritten.

alter table public.transporter_driver_invites
  add column if not exists pending_user_id uuid
  references auth.users(id) on delete set null;

create index if not exists transporter_driver_invites_pending_user_idx
  on public.transporter_driver_invites(pending_user_id)
  where pending_user_id is not null;

-- This function is called after Auth user creation. For unverified fleet Drivers,
-- it creates only a pending profile and binds the invitation to the Auth user.
-- Driver records and the accepted invitation are created only after email confirmation.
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
  v_driver_id uuid;
  v_email_verified boolean := new.email_confirmed_at is not null;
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
      and i.pending_user_id is null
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
      when v_account_type = 'driver' then 'driver'
      when v_account_type = 'transporter_driver' and v_email_verified then 'driver'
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
    if v_email_verified then
      insert into public.drivers (
        user_id, licence_number, transporter_id, availability, verification_status, account_status
      ) values (
        new.id, v_invite.licence_number, v_invite.transporter_id, false, 'pending', 'pending'
      )
      on conflict (user_id) do nothing;

      select d.id into v_driver_id
      from public.drivers d
      where d.user_id = new.id
        and d.transporter_id = v_invite.transporter_id;

      if v_driver_id is null then
        -- Do not reassign an existing Driver to a different Transporter.
        -- Keep the invite/profile pending for Admin recovery without failing Auth signup.
        update public.profiles set role = 'pending' where id = new.id;
        update public.transporter_driver_invites
        set pending_user_id = new.id
        where id = v_invite.id and invite_status = 'pending';
        return new;
      end if;

      insert into public.transporter_driver_links (transporter_id, driver_id, link_status)
      values (v_invite.transporter_id, v_driver_id, 'approved')
      on conflict (transporter_id, driver_id)
      do update set link_status = 'approved', updated_at = now();

      update public.transporter_driver_invites
      set invite_status = 'accepted',
          accepted_user_id = new.id,
          accepted_at = now(),
          pending_user_id = null
      where id = v_invite.id;
    else
      update public.transporter_driver_invites
      set pending_user_id = new.id
      where id = v_invite.id
        and invite_status = 'pending'
        and pending_user_id is null;
    end if;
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

-- Finalize exactly once when Supabase changes email_confirmed_at from NULL to a value.
create or replace function public.finalize_transporter_driver_email_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_invite public.transporter_driver_invites%rowtype;
  v_driver_id uuid;
begin
  if old.email_confirmed_at is not null or new.email_confirmed_at is null then
    return new;
  end if;

  select * into v_invite
  from public.transporter_driver_invites i
  where i.pending_user_id = new.id
    and i.invite_status = 'pending'
    and i.expires_at > now()
    and i.email = lower(trim(new.email))
  for update;

  -- No pending invitation means this confirmation belongs to another account
  -- type, or the invitation was revoked/expired. Do not block Auth email
  -- confirmation; leave the profile pending for Admin recovery.
  if not found then
    return new;
  end if;

  if not exists (
    select 1 from public.transporters t
    where t.id = v_invite.transporter_id
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  ) then
    -- Keep the account pending; an Admin can review/reissue the invitation.
    return new;
  end if;

  insert into public.drivers (
    user_id, licence_number, transporter_id, availability, verification_status, account_status
  ) values (
    new.id, v_invite.licence_number, v_invite.transporter_id, false, 'pending', 'pending'
  )
  on conflict (user_id) do nothing;

  select d.id into v_driver_id
  from public.drivers d
  where d.user_id = new.id
    and d.transporter_id = v_invite.transporter_id;

  if v_driver_id is null then
    -- An Auth user may already have a Driver row (drivers.user_id is unique).
    -- Never reassign that existing Driver to a different Transporter, and do
    -- not abort Auth email confirmation. Keep this invite/profile pending for
    -- Admin recovery instead.
    return new;
  end if;

  insert into public.transporter_driver_links (transporter_id, driver_id, link_status)
  values (v_invite.transporter_id, v_driver_id, 'approved')
  on conflict (transporter_id, driver_id)
  do update set link_status = 'approved', updated_at = now();

  update public.profiles
  set role = 'driver',
      full_name = v_invite.full_name,
      phone = v_invite.phone
  where id = new.id;

  update public.transporter_driver_invites
  set invite_status = 'accepted',
      accepted_user_id = new.id,
      accepted_at = now(),
      pending_user_id = null
  where id = v_invite.id
    and invite_status = 'pending'
    and pending_user_id = new.id;

  -- If the invite changed concurrently, leave Auth confirmation successful.
  -- The pending profile can be reconciled by Admin without a failed OTP flow.
  if not found then
    return new;
  end if;

  return new;
end;
$function$;

revoke all on function public.finalize_transporter_driver_email_verification() from public, anon, authenticated;

drop trigger if exists finalize_transporter_driver_email_verification on auth.users;
create trigger finalize_transporter_driver_email_verification
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function public.finalize_transporter_driver_email_verification();
