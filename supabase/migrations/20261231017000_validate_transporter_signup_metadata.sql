-- Validate Transporter signup metadata inside the trusted database boundary.
-- Browser form validation is not sufficient because Supabase Auth can be called directly.
create or replace function public.validate_hkloadx_transporter_signup()
returns trigger
language plpgsql
set search_path = ''
as $function$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if v_meta ->> 'account_type' = 'transporter' then
    if new.email is null or length(trim(new.email)) = 0 then
      raise exception 'A valid email address is required for Transporter registration.';
    end if;

    if length(trim(coalesce(v_meta ->> 'business_name', ''))) < 2 then
      raise exception 'A valid Transporter business name is required.';
    end if;

    if length(trim(coalesce(v_meta ->> 'full_name', ''))) < 2 then
      raise exception 'A valid owner or contact name is required.';
    end if;

    if trim(coalesce(v_meta ->> 'phone', '')) !~ '^[0-9]{10}$' then
      raise exception 'A valid 10-digit mobile number is required.';
    end if;

    if length(trim(coalesce(v_meta ->> 'address', ''))) < 5 then
      raise exception 'A valid business address is required.';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function public.validate_hkloadx_transporter_signup() from public, anon, authenticated;

drop trigger if exists validate_hkloadx_transporter_signup on auth.users;
create trigger validate_hkloadx_transporter_signup
before insert on auth.users
for each row
execute function public.validate_hkloadx_transporter_signup();
