-- Keep exactly one active pending fleet invitation per email across all Transporters.
-- Expired pending rows are retired atomically before a new invitation is inserted.
-- The advisory lock serializes concurrent invitations for the same normalized email.

create or replace function public.prepare_transporter_driver_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text := lower(trim(new.email));
begin
  if v_email is null or v_email = '' then
    raise exception 'A valid Driver email address is required.';
  end if;

  new.email := v_email;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_email, 0)
  );

  update public.transporter_driver_invites
  set invite_status = 'expired'
  where lower(trim(email)) = v_email
    and invite_status = 'pending'
    and expires_at <= now();

  return new;
end;
$function$;

revoke all on function public.prepare_transporter_driver_invite() from public, anon, authenticated;

drop trigger if exists prepare_transporter_driver_invite_before_insert
  on public.transporter_driver_invites;

create trigger prepare_transporter_driver_invite_before_insert
before insert on public.transporter_driver_invites
for each row execute function public.prepare_transporter_driver_invite();

-- Retire already-expired pending rows before restoring the uniqueness guarantee.
update public.transporter_driver_invites
set invite_status = 'expired'
where invite_status = 'pending'
  and expires_at <= now();

drop index if exists public.transporter_driver_invites_one_pending_email;

create unique index transporter_driver_invites_one_pending_email
  on public.transporter_driver_invites (lower(email))
  where invite_status = 'pending';
