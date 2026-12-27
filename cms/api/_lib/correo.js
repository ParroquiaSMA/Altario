import { PARROQUIA, renderCorreo } from './plantilla.js';
import { HttpError, getCmsUrl } from './servidor.js';

async function getEmailConfig(admin) {
  const [publica, privada] = await Promise.all([
    admin.from('configuracion').select('valor').eq('clave', 'email').maybeSingle(),
    admin.from('configuracion_privada').select('valor').eq('clave', 'email').maybeSingle(),
  ]);
  const email = publica.data?.valor?.remitente_email?.trim() || 'onboarding@resend.dev';
  const nombre = (publica.data?.valor?.remitente_nombre?.trim() || PARROQUIA).replace(/[<>"\r\n]/g, '');
  return {
    apiKey: privada.data?.valor?.resend_api_key?.trim() || (process.env.RESEND_API_KEY || '').trim(),
    from: `${nombre} <${email}>`,
  };
}

export async function enviarCorreo(admin, { to, subject, html, text }) {
  const { apiKey, from } = await getEmailConfig(admin);
  if (!apiKey) throw new HttpError(400, 'El envío de correos no está configurado.');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(502, data?.message || `Resend respondió ${res.status}`);
  return data.id;
}

const ROLES = { admin: 'Administrador', editor: 'Editor', viewer: 'Solo lectura' };

const logoUrl = () => `${getCmsUrl()}/img/logo.png`;

export function correoInvitacion({ nombre, email, rol, link }) {
  return {
    to: email,
    subject: `Invitación al panel de la ${PARROQUIA}`,
    ...renderCorreo({
      logoUrl: logoUrl(),
      titulo: `Hola, ${nombre}`,
      parrafos: [
        'Te invitaron a usar el panel de la parroquia. Para empezar, creá tu contraseña.',
        `Vas a entrar con ${email}. Tu rol: ${ROLES[rol] || rol}.`,
      ],
      boton: 'Crear mi contraseña',
      enlace: link,
      nota: 'El enlace es personal, vence y sirve una sola vez. Si ya no funciona, pedí otro con «¿La olvidaste?» en el inicio de sesión.',
    }),
  };
}

export function correoRecuperacion({ email, link }) {
  return {
    to: email,
    subject: `Recuperación de contraseña — ${PARROQUIA}`,
    ...renderCorreo({
      logoUrl: logoUrl(),
      titulo: 'Creá una contraseña nueva',
      parrafos: [`Recibimos un pedido para cambiar la contraseña de ${email} en el panel de la parroquia.`],
      boton: 'Cambiar contraseña',
      enlace: link,
      nota: 'El enlace vence y sirve una sola vez. Si no lo pediste, ignorá este correo: tu contraseña sigue igual.',
    }),
  };
}
