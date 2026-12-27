-- ==============================================================================
-- SEGURIDAD, PASO 1 de 2: PREPARACIÓN
-- Solo agrega cosas: el CMS y la web que ya están publicados siguen funcionando.
-- Orden completo de la puesta en marcha: ver README, sección "Seguridad".
-- ==============================================================================
begin;

-- 1. Vincular cada usuario del CMS con su cuenta de Supabase Auth
alter table public.usuarios_cms
  add column if not exists auth_user_id uuid unique references auth.users (id) on delete set null,
  add column if not exists invitado_at timestamptz,
  add column if not exists activado_at timestamptz;

alter table public.usuarios_cms alter column password_hash drop not null;
update public.usuarios_cms set email = lower(trim(email)) where email <> lower(trim(email));

-- Columnas que el panel y el webhook de Mercado Pago ya usan
alter table public.donaciones
  add column if not exists archivada boolean not null default false,
  add column if not exists monto_neto numeric(10,2),
  add column if not exists comision numeric(10,2);

-- 2. Rol del usuario que hace la consulta (null si no es un usuario activo del CMS)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.cms_rol()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.rol
  from public.usuarios_cms u
  where u.auth_user_id = (select auth.uid())
    and u.status = 'activo'
$$;

revoke all on function private.cms_rol() from public;
grant execute on function private.cms_rol() to anon, authenticated, service_role;

-- 3. El propio usuario deja constancia de que ya creó su contraseña
create or replace function public.cms_marcar_activado()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.usuarios_cms
  set activado_at = coalesce(activado_at, now())
  where auth_user_id = (select auth.uid())
$$;

revoke all on function public.cms_marcar_activado() from public, anon;
grant execute on function public.cms_marcar_activado() to authenticated;

-- 4. Credenciales fuera de la tabla de lectura pública
create table if not exists public.configuracion_privada (
  clave text primary key,
  valor jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.configuracion_privada enable row level security;
revoke all on public.configuracion_privada from anon;
grant select, insert, update, delete on public.configuracion_privada to authenticated, service_role;

drop policy if exists "Credenciales solo para administradores" on public.configuracion_privada;
create policy "Credenciales solo para administradores"
  on public.configuracion_privada for all to authenticated
  using ((select private.cms_rol()) = 'admin')
  with check ((select private.cms_rol()) = 'admin');

insert into public.configuracion_privada (clave, valor)
select 'mercadopago', jsonb_strip_nulls(jsonb_build_object(
  'access_token', valor #> '{mercadopago,access_token}',
  'webhook_secret', valor #> '{mercadopago,webhook_secret}'))
from public.configuracion where clave = 'donaciones'
on conflict (clave) do nothing;

insert into public.configuracion_privada (clave, valor)
select 'email', jsonb_strip_nulls(jsonb_build_object('resend_api_key', valor -> 'resend_api_key'))
from public.configuracion where clave = 'email'
on conflict (clave) do nothing;

commit;
