/**
 * Correos de Caserita. Por ahora uno solo: el enlace para crear una contraseña nueva.
 * Salen por Resend (gratis para empezar). Sin RESEND_API_KEY no se manda nada y la app
 * ofrece WhatsApp, como antes.
 */

/** En la computadora (`npm run api`), sin Resend, los correos se escriben en la consola. */
let enConsola = false
export const correoEnConsola = () => {
  enConsola = true
}

export const correoActivo = () => Boolean(process.env.RESEND_API_KEY) || enConsola

/** Desde dónde salen. El dominio tiene que estar confirmado en Resend. */
const remitente = () => process.env.CORREO_REMITENTE || 'Caserita <avisos@caserita.shop>'

export interface Correo {
  para: string
  asunto: string
  texto: string
  html: string
}

/** true si Resend lo aceptó. Nunca lanza: quien llama decide qué decirle a la persona. */
export async function mandarCorreo(c: Correo): Promise<boolean> {
  const clave = process.env.RESEND_API_KEY
  if (!clave) {
    if (enConsola) console.log(`[correo] Para ${c.para} · ${c.asunto}\n${c.texto}`)
    return enConsola
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: remitente(), to: [c.para], subject: c.asunto, text: c.texto, html: c.html }),
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) console.error('[correo]', r.status, (await r.text()).slice(0, 300))
    return r.ok
  } catch (e) {
    console.error('[correo]', e)
    return false
  }
}

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Un correo corto con los colores de Caserita: título, una línea, un botón y una nota al pie. */
export function armarCorreo(o: { titulo: string; texto: string; boton: string; url: string; pie: string }): { html: string; texto: string } {
  const html = `<!doctype html>
<html lang="es"><body style="margin:0;padding:0;background:#FFF7EA;font-family:Arial,Helvetica,sans-serif;color:#1F2A1F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF7EA;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border-radius:20px">
<tr><td style="padding:32px 32px 8px;font-size:26px;font-weight:800;color:#167A3C">caserita</td></tr>
<tr><td style="padding:16px 32px 8px;font-size:22px;font-weight:700;color:#1F2A1F">${escapar(o.titulo)}</td></tr>
<tr><td style="padding:0 32px 24px;font-size:16px;line-height:24px;color:#4A564A">${escapar(o.texto)}</td></tr>
<tr><td style="padding:0 32px 28px"><a href="${escapar(o.url)}" style="display:inline-block;background:#167A3C;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">${escapar(o.boton)}</a></td></tr>
<tr><td style="padding:0 32px 32px;font-size:13px;line-height:20px;color:#6B756B">${escapar(o.pie)}</td></tr>
</table></td></tr></table></body></html>`
  const texto = `${o.titulo}\n\n${o.texto}\n\n${o.boton}: ${o.url}\n\n${o.pie}\n\nCaserita`
  return { html, texto }
}
