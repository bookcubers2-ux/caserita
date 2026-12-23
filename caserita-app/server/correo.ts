/**
 * Correos de Caserita: la bienvenida al crear la cuenta y el enlace para crear una contraseña.
 * Salen por Resend (gratis para empezar). Sin RESEND_API_KEY no se manda nada y la app
 * ofrece WhatsApp, como antes.
 */
import { WHATSAPP_CASERITA } from '../src/data/contacto.js'
import { enlaceWhatsApp } from '../src/lib/celular.js'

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
export async function mandarCorreo(c: Correo, esperaMs = 8000): Promise<boolean> {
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
      signal: AbortSignal.timeout(esperaMs),
    })
    if (!r.ok) console.error('[correo]', r.status, (await r.text()).slice(0, 300))
    return r.ok
  } catch (e) {
    console.error('[correo]', e)
    return false
  }
}

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const LETRA = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const TINTA = '#1D1D1F'
const GRIS = '#6E6E73'
const VERDE = '#167A3C'

/**
 * La hoja de todos los correos: fondo blanco, mucho aire, el logo arriba y todo al centro.
 * Va en tablas y con el estilo en cada etiqueta porque así lo leen igual Gmail, Outlook y el iPhone.
 * `resumen` es lo que se ve en la bandeja junto al asunto. `cuerpo` y `pie` ya son HTML.
 */
function hoja(o: { app: string; titulo: string; resumen: string; bajada: string; cuerpo: string; pie: string }): string {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${escapar(o.titulo)}</title>
<style>@media (max-width:480px){.titulo{font-size:34px!important;line-height:38px!important}.bajada{font-size:18px!important;line-height:26px!important}}</style></head>
<body style="margin:0;padding:0;background:#FFFFFF;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapar(o.resumen)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF"><tr><td align="center" style="padding:48px 24px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${LETRA}">
<tr><td align="center" style="padding-bottom:32px"><img src="${o.app}/pwa-192.png" width="56" height="56" alt="Caserita" style="display:block;border:0;border-radius:13px"></td></tr>
<tr><td align="center" class="titulo" style="font-size:44px;line-height:48px;font-weight:700;letter-spacing:-0.025em;color:${TINTA}">${escapar(o.titulo)}</td></tr>
<tr><td align="center" class="bajada" style="padding-top:16px;font-size:20px;line-height:28px;color:${GRIS}">${escapar(o.bajada)}</td></tr>
${o.cuerpo}
<tr><td style="padding-top:48px"><div style="border-top:1px solid #E5E5EA;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td align="center" style="padding-top:24px;font-size:13px;line-height:20px;color:${GRIS}">${o.pie}</td></tr>
<tr><td align="center" style="padding-top:12px;font-size:13px;line-height:20px;color:${GRIS}">Caserita · Santa Cruz de la Sierra, Bolivia</td></tr>
</table></td></tr></table></body></html>`
}

const boton = (texto: string, url: string) =>
  `<tr><td align="center" style="padding-top:32px"><a href="${escapar(url)}" style="display:inline-block;background:${VERDE};color:#FFFFFF;text-decoration:none;font-weight:600;font-size:17px;line-height:22px;padding:14px 32px;border-radius:999px">${escapar(texto)}</a></td></tr>`

const enlace = (texto: string, url: string) => `<a href="${escapar(url)}" style="color:${VERDE};text-decoration:none">${escapar(texto)}</a>`

/** Un correo corto: título, una línea, un botón y una nota al pie. */
export function armarCorreo(o: { app: string; titulo: string; texto: string; boton: string; url: string; pie: string }): { html: string; texto: string } {
  const html = hoja({ app: o.app, titulo: o.titulo, resumen: o.texto, bajada: o.texto, cuerpo: boton(o.boton, o.url), pie: escapar(o.pie) })
  const texto = `${o.titulo}\n\n${o.texto}\n\n${o.boton}: ${o.url}\n\n${o.pie}\n\nCaserita`
  return { html, texto }
}

const PASOS = [
  ['Elige', 'Comida del día con descuento, cerca de ti.'],
  ['Reserva', 'Paga con QR o en efectivo.'],
  ['Recoge', 'Muestra tu código y llévate tu pedido.'],
] as const

/**
 * El correo de bienvenida. No lleva el nombre ni nada que haya escrito la persona: quien crea una
 * cuenta con un correo ajeno no puede usarlo para mandarle un mensaje suyo a otro.
 */
export function bienvenida(app: string): Pick<Correo, 'asunto' | 'html' | 'texto'> {
  const titulo = 'Te damos la bienvenida a\u00A0Caserita.'
  const bajada = 'La comida buena del día, a mejor precio.'
  const ayuda = WHATSAPP_CASERITA ? enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, necesito ayuda con Caserita.') : ''
  const pasos = PASOS.map(
    ([que, como]) =>
      `<tr><td align="center" style="padding-top:28px"><div style="font-size:22px;line-height:28px;font-weight:700;letter-spacing:-0.01em;color:${TINTA}">${que}</div><div style="padding-top:4px;font-size:17px;line-height:24px;color:${GRIS}">${como}</div></td></tr>`,
  ).join('\n')
  const cuerpo = `${boton('Entrar a Caserita', app)}
<tr><td style="padding-top:40px"><img src="${app}/img/bowl.jpg" width="560" alt="Un plato de comida recién servido" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:24px"></td></tr>
<tr><td style="font-size:0;line-height:12px">&nbsp;</td></tr>
${pasos}`
  const pie = `${ayuda ? `¿Necesitas ayuda? ${enlace('Escríbenos por WhatsApp', ayuda)}.<br>` : ''}Te escribimos porque se creó una cuenta con este correo. ¿No fuiste tú? Avísanos.<br>${enlace('Privacidad', `${app}/privacidad`)}`
  const texto = [
    titulo, bajada, `Entrar a Caserita: ${app}`, PASOS.map(([que, como]) => `${que}. ${como}`).join('\n'),
    ayuda && `¿Necesitas ayuda? Escríbenos por WhatsApp: ${ayuda}`,
    'Te escribimos porque se creó una cuenta con este correo. ¿No fuiste tú? Avísanos.', 'Caserita · Santa Cruz de la Sierra, Bolivia',
  ].filter(Boolean).join('\n\n')
  return { asunto: 'Te damos la bienvenida a Caserita', html: hoja({ app, titulo, resumen: bajada, bajada, cuerpo, pie }), texto }
}
