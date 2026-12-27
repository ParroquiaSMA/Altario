export const PARROQUIA = 'Parroquia Santa María de la Ayuda';

const FUENTE = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const AZUL = '#16244A';

/** @param {unknown} value */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Correo del panel, en HTML y en texto plano. Los textos llegan sin formato y se escapan acá.
 * Usa tablas y estilos en línea porque Gmail y Outlook ignoran buena parte del CSS.
 * @param {{ logoUrl: string, titulo: string, parrafos: string[], boton: string, enlace: string, nota: string }} datos
 *   logoUrl: dirección completa de un PNG (muchos correos no muestran SVG).
 */
export function renderCorreo({ logoUrl, titulo, parrafos, boton, enlace, nota }) {
  const texto = [titulo, ...parrafos, `${boton}: ${enlace}`, nota, PARROQUIA].join('\n\n');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${escapeHtml(titulo)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #EEF2F9;">
  <div style="display: none; max-height: 0; overflow: hidden;">${escapeHtml(parrafos[0])}</div>
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#EEF2F9" style="background-color: #EEF2F9;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#FFFFFF" style="max-width: 480px; background-color: #FFFFFF; border-radius: 12px;">
          <tr>
            <td align="center" style="padding: 40px 32px 32px;">
              <img src="${escapeHtml(logoUrl)}" alt="${PARROQUIA}" width="220" style="display: block; width: 220px; max-width: 100%; height: auto; border: 0; font-family: ${FUENTE}; font-size: 16px; color: ${AZUL};">
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 0 32px; font-family: ${FUENTE};">
              <h1 style="margin: 0 0 16px; font-size: 24px; line-height: 32px; font-weight: 600; color: ${AZUL};">${escapeHtml(titulo)}</h1>
              ${parrafos
                .map((p) => `<p style="margin: 0 0 12px; font-size: 16px; line-height: 24px; color: #3F4657;">${escapeHtml(p)}</p>`)
                .join('\n              ')}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 20px 32px 32px;">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" bgcolor="${AZUL}" style="background-color: ${AZUL}; border-radius: 8px;">
                    <a href="${escapeHtml(enlace)}" style="display: inline-block; padding: 14px 32px; font-family: ${FUENTE}; font-size: 16px; line-height: 20px; font-weight: 600; color: #FFFFFF; text-decoration: none;">${escapeHtml(boton)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 0 32px 40px; font-family: ${FUENTE}; font-size: 13px; line-height: 20px; color: #6B7280;">
              ${escapeHtml(nota)}
            </td>
          </tr>
        </table>
        <p style="margin: 24px 0 0; font-family: ${FUENTE}; font-size: 12px; line-height: 18px; color: #6B7280;">${PARROQUIA}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { html, text: texto };
}
