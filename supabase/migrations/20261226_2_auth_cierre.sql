-- ==============================================================================
-- SEGURIDAD, PASO 2 de 2: CIERRE
-- Ejecutar SOLO cuando el CMS y la web nuevos estén publicados y un administrador
-- haya podido entrar. A partir de acá el CMS anterior deja de funcionar.
-- ==============================================================================
begin;

-- Evita quedarse afuera: exige al menos un administrador vinculado y con contraseña creada
do $$
begin
  if not exists (
    select 1 from public.usuarios_cms
    where rol = 'admin' and status = 'activo'
      and auth_user_id is not null and activado_at is not null
  ) then
    raise exception 'Ningún administrador creó su contraseña en el CMS nuevo todavía. No se cambió nada.';
  end if;
end $$;

-- 1. Borrar TODAS las políticas previas de estas tablas, se llamen como se llamen
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('catalogos','horarios','avisos','galeria','sacramentos','grupos','blog_posts',
                        'contenido_plantillas','mensajes_contacto','donaciones','configuracion','usuarios_cms')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- 2. Contenido: el equipo lee todo; administradores y editores escriben
do $$
declare t text;
begin
  foreach t in array array['catalogos','horarios','avisos','galeria','sacramentos','grupos','blog_posts',
                           'contenido_plantillas','mensajes_contacto','donaciones']
  loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "CMS: lectura" on public.%I for select to authenticated
      using ((select private.cms_rol()) is not null)$p$, t);
    execute format($p$create policy "CMS: alta" on public.%I for insert to authenticated
      with check ((select private.cms_rol()) in ('admin','editor'))$p$, t);
    execute format($p$create policy "CMS: edición" on public.%I for update to authenticated
      using ((select private.cms_rol()) in ('admin','editor'))
      with check ((select private.cms_rol()) in ('admin','editor'))$p$, t);
    execute format($p$create policy "CMS: baja" on public.%I for delete to authenticated
      using ((select private.cms_rol()) in ('admin','editor'))$p$, t);
  end loop;
end $$;

-- 3. Lo que el sitio web necesita sin iniciar sesión
create policy "Web: catálogos activos" on public.catalogos for select using (activo);
create policy "Web: horarios activos" on public.horarios for select using (activo);
create policy "Web: avisos activos" on public.avisos for select using (activo);
create policy "Web: galería activa" on public.galeria for select using (activo);
create policy "Web: sacramentos" on public.sacramentos for select using (true);
create policy "Web: grupos" on public.grupos for select using (true);
create policy "Web: enviar mensaje" on public.mensajes_contacto for insert to anon
  with check (not leido and not respondido and notas_internas is null);

do $$
begin
  if to_regclass('public.blog_posts') is not null then
    create policy "Web: blog publicado" on public.blog_posts for select using (publicado);
  end if;
end $$;

-- Las donaciones las registra solo el servidor, con la clave service_role.

-- 4. Configuración: la web lee; donaciones, correo, dominio y apariencia del panel los cambia solo un administrador
alter table public.configuracion enable row level security;
create policy "Web: configuración" on public.configuracion for select using (clave <> 'password_reset_tokens');
create policy "CMS: alta de configuración" on public.configuracion for insert to authenticated
  with check ((select private.cms_rol()) = 'admin'
    or ((select private.cms_rol()) = 'editor' and clave not in ('donaciones','email','dominio','panel')));
create policy "CMS: edición de configuración" on public.configuracion for update to authenticated
  using ((select private.cms_rol()) = 'admin'
    or ((select private.cms_rol()) = 'editor' and clave not in ('donaciones','email','dominio','panel')))
  with check ((select private.cms_rol()) = 'admin'
    or ((select private.cms_rol()) = 'editor' and clave not in ('donaciones','email','dominio','panel')));

-- 5. Usuarios: cada uno ve su ficha, el administrador ve todas. Los cambios pasan por el servidor.
alter table public.usuarios_cms enable row level security;
create policy "CMS: ver usuarios" on public.usuarios_cms for select to authenticated
  using (auth_user_id = (select auth.uid()) or (select private.cms_rol()) = 'admin');

-- 6. Borrar las credenciales y los hashes de la zona pública
update public.configuracion
set valor = valor #- '{mercadopago,access_token}' #- '{mercadopago,webhook_secret}'
where clave = 'donaciones';
update public.configuracion set valor = valor - 'resend_api_key' where clave = 'email';
delete from public.configuracion where clave = 'password_reset_tokens';
update public.usuarios_cms set password_hash = null;

-- 7. Archivos del bucket "media": ver es público, subir y borrar es del equipo
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and coalesce(qual, '') || coalesce(with_check, '') like '%media%'
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy "CMS media: lectura" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.cms_rol()) is not null);
create policy "CMS media: alta" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.cms_rol()) in ('admin','editor'));
create policy "CMS media: edición" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.cms_rol()) in ('admin','editor'))
  with check (bucket_id = 'media' and (select private.cms_rol()) in ('admin','editor'));
create policy "CMS media: baja" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.cms_rol()) in ('admin','editor'));

commit;

-- Revisión: esto NO debería devolver filas (escritura abierta a cualquiera)
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public', 'storage')
  and cmd <> 'SELECT'
  and coalesce(qual, 'true') = 'true' and coalesce(with_check, 'true') = 'true';
