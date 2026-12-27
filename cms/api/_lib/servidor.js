import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://eucgxnnnmheqhptcxldp.supabase.co';

/** Cliente con permisos totales. Solo existe en el servidor: nunca importarlo desde src/. */
export function getAdminClient() {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!key) {
    throw new HttpError(500, 'Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.');
  }
  return createClient(process.env.PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Valida la sesión del pedido y devuelve el usuario del CMS, o corta con 401/403. */
export async function requireUser(req, admin, roles = ['admin', 'editor', 'viewer']) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) throw new HttpError(401, 'Iniciá sesión para continuar.');

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'La sesión venció. Volvé a iniciar sesión.');

  const { data: perfil } = await admin
    .from('usuarios_cms')
    .select('id, nombre, email, rol, status')
    .eq('auth_user_id', data.user.id)
    .maybeSingle();

  if (!perfil || perfil.status !== 'activo') throw new HttpError(403, 'Tu usuario no tiene acceso al CMS.');
  if (!roles.includes(perfil.rol)) throw new HttpError(403, 'Tu rol no permite esta acción.');
  return perfil;
}

export function readBody(req) {
  if (typeof req.body !== 'string') return req.body || {};
  try {
    return JSON.parse(req.body);
  } catch {
    throw new HttpError(400, 'Pedido inválido.');
  }
}

/** Envuelve un handler: método permitido, errores conocidos y errores inesperados. */
export function endpoint(method, handler) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== method) {
      res.setHeader('Allow', method);
      return res.status(405).json({ ok: false, error: 'Método no permitido' });
    }
    try {
      return res.status(200).json({ ok: true, ...(await handler(req)) });
    } catch (err) {
      if (err instanceof HttpError) return res.status(err.status).json({ ok: false, error: err.message });
      console.error(`[API] ${req.url}:`, err);
      return res.status(500).json({ ok: false, error: 'Error interno del servidor.' });
    }
  };
}

/** Dirección del CMS para los enlaces. No se toma del pedido: podría estar falsificada. */
export function getCmsUrl() {
  const url =
    process.env.CMS_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    'https://app.santamariadelaayuda.org';
  return url.replace(/\/+$/, '');
}

/** Carga .env en desarrollo; en Vercel las variables ya vienen definidas. */
export function loadLocalEnv() {
  if (fs.existsSync('.env')) process.loadEnvFile('.env');
}
