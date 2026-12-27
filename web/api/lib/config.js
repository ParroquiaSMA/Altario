/**
 * Configuración y credenciales centralizadas para funciones serverless de la API
 */

export const DEFAULT_SUPABASE_URL = 'https://eucgxnnnmheqhptcxldp.supabase.co';
export const SUPABASE_URL =
  process.env.PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;

/** Pedido a la base con permisos de servidor. La clave nunca debe llegar al navegador. */
export async function supabaseAdmin(path, { method = 'GET', body } = {}) {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!key) throw new Error('Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor');

  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      // Las claves nuevas (sb_secret_...) no son JWT y van solo en `apikey`
      ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
      'Content-Type': 'application/json',
      ...(method === 'GET' ? {} : { Prefer: 'return=minimal' }),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) throw new Error(`Supabase respondió ${res.status} en ${path.split('?')[0]}: ${await res.text()}`);
  return method === 'GET' ? res.json() : null;
}

/** Credenciales de Mercado Pago: primero las variables de entorno, después las del CMS. */
export async function getMercadoPagoCredentials() {
  let accessToken = (process.env.MERCADO_PAGO_ACCESS_TOKEN || '').trim();
  let webhookSecret = (process.env.MP_WEBHOOK_SECRET || '').trim();

  if (!accessToken || !webhookSecret) {
    try {
      const rows = await supabaseAdmin('configuracion_privada?clave=eq.mercadopago&select=valor');
      accessToken ||= (rows[0]?.valor?.access_token || '').trim();
      webhookSecret ||= (rows[0]?.valor?.webhook_secret || '').trim();
    } catch (err) {
      console.error('[Mercado Pago] No se pudieron leer las credenciales guardadas:', err);
    }
  }
  return { accessToken, webhookSecret };
}

/** Adapta los usuarios de prueba de Mercado Pago (TESTUSER123 → test_user_123@testuser.com). */
export function normalizePayerEmail(email, fallback) {
  const clean = String(email || '').trim();
  if (!clean) return fallback;
  return clean.replace(/^TESTUSER(\d+)(@.*)?$/i, 'test_user_$1@testuser.com');
}
