import crypto from 'node:crypto';
import { HttpError, getCmsUrl } from './servidor.js';

/** Crea la cuenta de Supabase Auth de un usuario del CMS, si todavía no tiene. */
export async function asegurarCuenta(admin, usuario) {
  if (usuario.auth_user_id) return usuario.auth_user_id;

  const { data, error } = await admin.auth.admin.createUser({
    email: usuario.email,
    password: crypto.randomBytes(32).toString('base64url'),
    email_confirm: true,
  });
  if (error) {
    // Una cuenta con ese correo que no creó el CMS no se vincula sola: podría no ser de esa persona.
    throw new HttpError(409, `No se pudo crear la cuenta de ${usuario.email}: ${error.message}`);
  }

  const { error: linkError } = await admin
    .from('usuarios_cms')
    .update({ auth_user_id: data.user.id })
    .eq('id', usuario.id);
  if (linkError) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw linkError;
  }
  return data.user.id;
}

/** Enlace de un solo uso para crear o cambiar la contraseña. */
export async function generarEnlace(admin, email, { invitacion = false } = {}) {
  const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email });
  if (error) throw error;
  const params = new URLSearchParams({ token_hash: data.properties.hashed_token });
  if (invitacion) params.set('invitacion', '1');
  // Va en el fragmento (#) para que no quede en registros de servidores ni en el Referer.
  return `${getCmsUrl()}/login#${params}`;
}
