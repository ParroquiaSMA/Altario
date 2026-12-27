import { endpoint, getAdminClient, HttpError, readBody } from './_lib/servidor.js';
import { asegurarCuenta, generarEnlace } from './_lib/cuentas.js';
import { correoRecuperacion, enviarCorreo } from './_lib/correo.js';

const ESPERA_MS = 60 * 1000;

async function enviarEnlace(admin, email) {
  const { data: usuario } = await admin
    .from('usuarios_cms')
    .select('id, email, status, auth_user_id')
    .eq('email', email)
    .maybeSingle();
  if (!usuario || usuario.status !== 'activo') return;

  const authId = await asegurarCuenta(admin, usuario);
  const { data } = await admin.auth.admin.getUserById(authId);
  const ultimo = data?.user?.recovery_sent_at;
  if (ultimo && Date.now() - new Date(ultimo).getTime() < ESPERA_MS) return;

  const link = await generarEnlace(admin, usuario.email);
  await enviarCorreo(admin, correoRecuperacion({ email: usuario.email, link }));
}

export default endpoint('POST', async (req) => {
  const email = String(readBody(req).email || '').trim().toLowerCase();
  if (!email) throw new HttpError(400, 'Ingresá tu correo.');
  // La respuesta es siempre la misma: no revela qué correos tienen cuenta.
  try {
    await enviarEnlace(getAdminClient(), email);
  } catch (err) {
    console.error('[Recuperar] No se pudo enviar el enlace:', err);
  }
  return {};
});
