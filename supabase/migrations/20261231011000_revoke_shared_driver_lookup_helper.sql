-- Retire the former shared-Driver approval lookup helper.
revoke all on function public.is_approved_active_hkloadx_driver(uuid) from public, anon, authenticated;
