-- Tabla de auditoría y logs de pagos/webhooks (Sandbox y Production) para el módulo Master (SuperAdmin).
create table if not exists public.payment_logs (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    provider text not null default 'square',
    environment text not null default 'sandbox' check (environment in ('sandbox', 'production')),
    event_type text not null,
    license_id uuid references public.licenses(id) on delete set null,
    status text not null default 'received',
    message text,
    raw_payload jsonb
);

alter table public.payment_logs enable row level security;

drop policy if exists "Superadmin can read payment_logs" on public.payment_logs;
create policy "Superadmin can read payment_logs"
    on public.payment_logs
    for select
    to authenticated
    using (public.is_super_admin());

revoke all on public.payment_logs from public, anon;
grant select on public.payment_logs to authenticated;
