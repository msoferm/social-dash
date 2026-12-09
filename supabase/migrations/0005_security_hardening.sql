-- Security hardening (2026-12-09), from a security check of the whole database.
-- The app requires signing in for every screen, so signed-out visitors need no database function.
alter function public.touch_updated_at() set search_path = public;
-- Trigger functions are not an API (triggers keep firing: EXECUTE is checked only when a trigger is created).
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prevent_role_change() from public, anon, authenticated;
-- Used by the access rules of signed-in users only.
revoke execute on function public.can_write() from public, anon;
revoke execute on function public.is_admin() from public, anon;
-- Future functions: not executable by signed-out visitors unless granted on purpose.
alter default privileges in schema public revoke execute on functions from anon, public;
