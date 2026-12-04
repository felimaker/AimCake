-- Actualiza la prueba gratuita predeterminada a 7 días tras registro y confirmación de email.
alter table public.licenses
  alter column trial_end_at set default (now() + interval '7 days');

alter table public.platform_settings
  alter column trial_days_default set default 7;

update public.platform_settings
set trial_days_default = 7
where trial_days_default = 3;
