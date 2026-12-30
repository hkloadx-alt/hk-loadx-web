-- This helper exposes only a Boolean approval state for an arbitrary Driver UUID.
-- No application RPC, policy, or database function depends on authenticated clients
-- calling it directly. Keep server-side/service-role execution only.
REVOKE EXECUTE ON FUNCTION public.is_approved_active_hkloadx_driver(uuid) FROM authenticated;
