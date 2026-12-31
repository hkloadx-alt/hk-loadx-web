-- Allow a Transporter to issue a fresh token after an earlier invitation expires.
-- Expired pending rows remain harmless because signup checks expires_at and token.
drop index if exists public.transporter_driver_invites_one_pending_email;
