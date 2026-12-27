# Altario ⛪

> Arquitectura web moderna, ultraligera y modular para comunidades parroquiales e iglesias. Impulsado por **Astro**, **Supabase (PostgreSQL)** y preparado para **Vercel**.

---

## 🌟 Características de la Feature Base (Módulo 1: Website & Horarios)

- ⚡ **Rendimiento Instantáneo**: Creado con **Astro**, sin sobrecarga innecesaria de JavaScript en el cliente.
- 🗄️ **Base de Datos PostgreSQL (Supabase)**: Tabla `horarios` con tipado estricto TypeScript y políticas de seguridad RLS.
- 🎛️ **Filtros Interactivos Reactivos**: Consulta de horarios por día de la semana y por categoría (Misas, Confesiones, Adoración, Secretaría).
- 🛡️ **Modo Resiliente / Local Fallback**: Si las claves de Supabase no están presentes en `.env`, el sitio funciona y se previsualiza inmediatamente con datos de muestra locales.
- 💎 **Diseño Premium**: Interfaz sobria, cálida y adaptable (responsive) con tipografía Google Fonts (*Playfair Display* & *Plus Jakarta Sans*) y sistema de diseño Vanilla CSS.

---

## 🚀 Inicio rápido local

```bash
npm --prefix web install && npm --prefix cms install
cp .env.example web/.env && cp .env.example cms/.env   # completar los valores
npm run dev:web   # sitio público, http://localhost:4321
npm run dev:cms   # panel, http://localhost:4322
```

`npm run check`, `npm run typecheck` y `npm run build` revisan las dos aplicaciones.

---

## 📂 Estructura

```text
altario/
├── web/        # Sitio público (Astro) y funciones de donaciones en web/api/
├── cms/        # Panel de administración (Astro + React) y sus funciones en cms/api/
└── supabase/   # Esquema, migraciones y datos iniciales
```

---

## 🔐 Seguridad

- Las cuentas del panel están en **Supabase Auth**; `usuarios_cms` guarda el nombre, el rol y el estado.
- Los permisos se aplican en la base (RLS): `admin` todo, `editor` contenido, `viewer` solo lectura.
- `configuracion` es pública. Las credenciales van en `configuracion_privada`, que solo lee un administrador.
- Las credenciales no se editan en el panel: van en las variables de Vercel (`MERCADO_PAGO_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `RESEND_API_KEY`) o, si faltan, en `configuracion_privada`. Dominio, Public Key de Mercado Pago, remitente de los correos, Google Analytics y Search Console se cambian en la tabla `configuracion`.
- `SUPABASE_SERVICE_ROLE_KEY` se usa únicamente en `web/api/` y `cms/api/`.

### Entrar al panel en local

El panel local usa la base de Supabase que indica `cms/.env`: los cambios que se hacen ahí son reales.

1. Tener ejecutada la migración `20261226_1_auth_preparacion.sql`.
2. En Supabase, **Authentication → Users → Add user**: tu correo, una contraseña y *Auto Confirm User*.
3. En el SQL Editor, vincular esa cuenta con tu usuario del panel (el correo ya tiene que estar en `usuarios_cms`):

```sql
update public.usuarios_cms u
set auth_user_id = a.id, activado_at = now()
from auth.users a
where lower(a.email) = lower(u.email) and lower(u.email) = lower('tu-correo@ejemplo.org')
returning u.email, u.rol, u.status;
```

4. Entrar en `http://localhost:4322/login`.

Para probar invitaciones o **¿La olvidaste?** en local hacen falta además `SUPABASE_SERVICE_ROLE_KEY` en `cms/.env` y la clave de Resend.

### Base de datos nueva

En el SQL Editor de Supabase ejecutar `schema.sql`, `seed.sql`, las migraciones de septiembre y `20261226_1_auth_preparacion.sql`. Después, seguir desde el paso 2 de abajo.

### Pasar una instalación existente a Supabase Auth

1. Hacer una copia de la base y ejecutar `supabase/migrations/20261226_1_auth_preparacion.sql`. No interrumpe nada.
2. En Supabase, **Authentication**: desactivar el registro público (*Allow new users to sign up*), poner el largo mínimo de contraseña en 8 y ajustar el vencimiento de los enlaces de correo (*Email OTP expiration*, hasta 24 h).
3. En Vercel, agregar `SUPABASE_SERVICE_ROLE_KEY` a `altario-web` y `altario-cms`, y `CMS_URL` a `altario-cms`.
4. Publicar la web y el CMS.
5. Entrar al panel con **¿La olvidaste?** para crear la contraseña nueva. Cada persona del equipo hace lo mismo: las contraseñas anteriores no se conservan.
6. Con un administrador adentro, ejecutar `supabase/migrations/20261226_2_auth_cierre.sql`. **Recién acá se cierran los accesos abiertos.** La consulta final no debe devolver filas.
7. Reemplazar las credenciales que estuvieron expuestas: token de Vercel, clave de Resend, Access Token y secreto del webhook de Mercado Pago.

---

## 🗺️ Roadmap de Próximos Módulos
- [ ] **Módulo 2**: Próximos Eventos y Fiestas Patronales con calendario.
- [ ] **Módulo 3**: Intenciones de Misa y Peticiones de Oración comunitarias.
- [ ] **Módulo 4**: Portal de Grupos y Ministerios Parroquiales.
- [ ] **Módulo 5**: Donaciones y sostenimiento parroquial.

---

## 🚀 Despliegue en Vercel

Son dos proyectos: `altario-web` (carpeta `web/`) y `altario-cms` (carpeta `cms/`). Las variables de cada uno están en `.env.example`.
