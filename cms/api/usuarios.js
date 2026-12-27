import { endpoint, getAdminClient, HttpError, readBody, requireUser } from './_lib/servidor.js';
import { asegurarCuenta, generarEnlace } from './_lib/cuentas.js';
import { correoInvitacion, enviarCorreo } from './_lib/correo.js';

const ROLES = ['admin', 'editor', 'viewer'];
const ESTADOS = ['activo', 'inactivo'];
const COLUMNAS = 'id, nombre, email, rol, status, auth_user_id';

function validar({ nombre, email, rol, status }) {
  if (nombre !== undefined && !String(nombre).trim()) throw new HttpError(400, 'Falta el nombre.');
  if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim()))
    throw new HttpError(400, 'El correo no es válido.');
  if (rol !== undefined && !ROLES.includes(rol)) throw new HttpError(400, 'El rol no es válido.');
  if (status !== undefined && !ESTADOS.includes(status)) throw new HttpError(400, 'El estado no es válido.');
}

async function buscar(admin, id) {
  if (!id) throw new HttpError(400, 'Falta el usuario.');
  const { data, error } = await admin.from('usuarios_cms').select(COLUMNAS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, 'El usuario no existe.');
  return data;
}

async function invitar(admin, usuario, enviar) {
  await asegurarCuenta(admin, usuario);
  const link = await generarEnlace(admin, usuario.email, { invitacion: true });
  await admin.from('usuarios_cms').update({ invitado_at: new Date().toISOString() }).eq('id', usuario.id);

  if (!enviar) return { link, emailSent: false };
  try {
    await enviarCorreo(admin, correoInvitacion({ ...usuario, link }));
    return { link, emailSent: true };
  } catch (err) {
    return { link, emailSent: false, emailError: err.message };
  }
}

const acciones = {
  async crear(admin, body) {
    const nuevo = {
      nombre: String(body.nombre || '').trim(),
      email: String(body.email || '').trim().toLowerCase(),
      rol: body.rol,
      status: 'activo',
    };
    if (!nuevo.rol) throw new HttpError(400, 'Falta el rol.');
    validar(nuevo);

    const { data, error } = await admin.from('usuarios_cms').insert(nuevo).select(COLUMNAS).single();
    if (error?.code === '23505') throw new HttpError(409, 'Ya existe un usuario con ese correo.');
    if (error) throw error;

    try {
      return await invitar(admin, data, body.enviar !== false);
    } catch (err) {
      await admin.from('usuarios_cms').delete().eq('id', data.id);
      throw err;
    }
  },

  async invitar(admin, body) {
    return invitar(admin, await buscar(admin, body.id), body.enviar !== false);
  },

  async actualizar(admin, body, yo) {
    const usuario = await buscar(admin, body.id);
    const cambios = {};
    for (const campo of ['nombre', 'email', 'rol', 'status']) {
      if (body[campo] !== undefined) cambios[campo] = String(body[campo]).trim();
    }
    if (cambios.email) cambios.email = cambios.email.toLowerCase();
    validar(cambios);
    if (Object.keys(cambios).length === 0) return {};

    if (usuario.id === yo.id && ((cambios.rol && cambios.rol !== 'admin') || cambios.status === 'inactivo'))
      throw new HttpError(400, 'No podés quitarte tu propio acceso de administrador.');

    const cambiaCorreo = cambios.email && cambios.email !== usuario.email && usuario.auth_user_id;
    if (cambiaCorreo) {
      const { error } = await admin.auth.admin.updateUserById(usuario.auth_user_id, {
        email: cambios.email,
        email_confirm: true,
      });
      if (error) throw new HttpError(409, `No se pudo cambiar el correo: ${error.message}`);
    }

    const { error } = await admin.from('usuarios_cms').update(cambios).eq('id', usuario.id);
    if (error) {
      if (cambiaCorreo)
        await admin.auth.admin.updateUserById(usuario.auth_user_id, { email: usuario.email, email_confirm: true });
      if (error.code === '23505') throw new HttpError(409, 'Ya existe un usuario con ese correo.');
      throw error;
    }
    return {};
  },

  async password(admin, body) {
    const usuario = await buscar(admin, body.id);
    if (String(body.password || '').length < 8)
      throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres.');
    const authId = await asegurarCuenta(admin, usuario);
    const { error } = await admin.auth.admin.updateUserById(authId, { password: body.password });
    if (error) throw new HttpError(400, error.message);
    await admin.from('usuarios_cms').update({ activado_at: new Date().toISOString() }).eq('id', usuario.id);
    return {};
  },

  async eliminar(admin, body, yo) {
    const usuario = await buscar(admin, body.id);
    if (usuario.id === yo.id) throw new HttpError(400, 'No podés eliminar tu propia cuenta.');
    const { error } = await admin.from('usuarios_cms').delete().eq('id', usuario.id);
    if (error) throw error;
    if (usuario.auth_user_id) await admin.auth.admin.deleteUser(usuario.auth_user_id);
    return {};
  },
};

export default endpoint('POST', async (req) => {
  const admin = getAdminClient();
  const yo = await requireUser(req, admin, ['admin']);
  const body = readBody(req);
  if (!Object.hasOwn(acciones, body.accion)) throw new HttpError(400, 'Acción desconocida.');
  return acciones[body.accion](admin, body, yo);
});
