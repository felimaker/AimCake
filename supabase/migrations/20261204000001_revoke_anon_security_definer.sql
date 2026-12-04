-- Revoca el permiso EXECUTE al rol anónimo (anon) y public en funciones SECURITY DEFINER
-- para corregir las alertas 0028_anon_security_definer_function_executable de Supabase.

revoke execute on function public.admin_adjust_user_days(uuid, integer, text) from public, anon;
revoke execute on function public.admin_get_platform_settings() from public, anon;
revoke execute on function public.admin_get_users() from public, anon;
revoke execute on function public.admin_save_platform_settings(jsonb) from public, anon;
revoke execute on function public.check_is_super() from public, anon;
revoke execute on function public.claim_phone_bonus() from public, anon;
revoke execute on function public.is_super_admin() from public, anon;
revoke execute on function public.register_or_validate_device(text) from public, anon;

grant execute on function public.admin_adjust_user_days(uuid, integer, text) to authenticated;
grant execute on function public.admin_get_platform_settings() to authenticated;
grant execute on function public.admin_get_users() to authenticated;
grant execute on function public.admin_save_platform_settings(jsonb) to authenticated;
grant execute on function public.check_is_super() to authenticated;
grant execute on function public.claim_phone_bonus() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.register_or_validate_device(text) to authenticated;
