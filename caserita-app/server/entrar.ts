/**
 * Entrar con Google, Facebook o Apple. La app le pide a ese servicio una credencial y aquí se
 * comprueba, hablando con el mismo servicio, que es de verdad y que se emitió para Caserita.
 * Nunca se confía en lo que diga el navegador sobre quién es la persona.
 *
 * Cada forma de entrar se enciende sola cuando su identificador está en el servidor:
 *   GOOGLE_CLIENT_ID   el "ID de cliente" de Google Cloud (termina en .apps.googleusercontent.com)
 *   FACEBOOK_APP_ID    el "Identificador de la app" de Meta for Developers
 *   APPLE_CLIENT_ID    el "Services ID" de Apple Developer
 * Son identificadores públicos, no claves: la app los necesita para abrir la ventana de cada uno.
 */
import { createPublicKey, createVerify } from 'node:crypto'

export const PROVEEDORES = ['google', 'facebook', 'apple'] as const
export type Proveedor = (typeof PROVEEDORES)[number]

export interface Identidad {
  /** El número con el que ese servicio conoce a la persona. No cambia aunque cambie su correo. */
  sub: string
  nombre: string
  /** El nombre separado, si el servicio lo da así. Solo sirve para dejarlo escrito en el formulario. */
  nombres?: string
  apellidos?: string
  correo: string
  /** El servicio confirmó que el correo es suyo. Solo así se une a una cuenta creada con ese correo. */
  verificado?: boolean
}

const IDENTIFICADOR: Record<Proveedor, () => string> = {
  google: () => (process.env.GOOGLE_CLIENT_ID ?? '').trim(),
  facebook: () => (process.env.FACEBOOK_APP_ID ?? '').trim(),
  apple: () => (process.env.APPLE_CLIENT_ID ?? '').trim(),
}

export const esProveedor = (x: string): x is Proveedor => (PROVEEDORES as readonly string[]).includes(x)

/** Las formas de entrar que están encendidas, con el identificador público de cada una. */
export function configurados(): Partial<Record<Proveedor, string>> {
  return Object.fromEntries(PROVEEDORES.map((p) => [p, IDENTIFICADOR[p]()]).filter(([, id]) => id))
}

type Json = Record<string, unknown>

async function leer(url: string, init?: RequestInit): Promise<Json | null> {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) })
    return r.ok ? ((await r.json()) as Json) : null
  } catch {
    return null
  }
}

const texto = (x: unknown) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '')

/** Google: la app trae un permiso de acceso; Google dice para qué app se emitió y de quién es. */
async function conGoogle(credencial: string): Promise<Identidad | null> {
  const permiso = await leer(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(credencial)}`)
  if (!permiso || texto(permiso.aud) !== IDENTIFICADOR.google() || !texto(permiso.sub)) return null
  const persona = await leer('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { authorization: `Bearer ${credencial}` } })
  if (!persona || texto(persona.sub) !== texto(permiso.sub)) return null
  return { sub: texto(persona.sub), nombre: texto(persona.name), nombres: texto(persona.given_name), apellidos: texto(persona.family_name), correo: texto(persona.email), verificado: persona.email_verified === true }
}

/** Facebook: se pregunta de qué app es el permiso y, si es de la nuestra, de quién. */
async function conFacebook(credencial: string): Promise<Identidad | null> {
  const permiso = encodeURIComponent(credencial)
  const app = await leer(`https://graph.facebook.com/app?access_token=${permiso}`)
  if (!app || texto(app.id) !== IDENTIFICADOR.facebook()) return null
  const persona = await leer(`https://graph.facebook.com/me?fields=id,name,email&access_token=${permiso}`)
  if (!persona || !texto(persona.id)) return null
  return { sub: texto(persona.id), nombre: texto(persona.name), correo: texto(persona.email) }
}

const deBase64 = (x: string): Json | null => {
  try {
    return JSON.parse(Buffer.from(x, 'base64url').toString('utf8')) as Json
  } catch {
    return null
  }
}

/**
 * Apple: la credencial es un documento firmado por Apple. Se revisa la firma con las llaves
 * públicas de Apple, que es para Caserita y que no venció. El nombre Apple solo se lo da a la
 * app la primera vez, así que llega aparte: es lo único que no viene firmado.
 */
async function conApple(credencial: string, nombre: string): Promise<Identidad | null> {
  const [cabecera, cuerpo, firma] = credencial.split('.')
  if (!cabecera || !cuerpo || !firma) return null
  const c = deBase64(cabecera)
  const datos = deBase64(cuerpo)
  if (!c || !datos || c.alg !== 'RS256') return null
  const llaves = await leer('https://appleid.apple.com/auth/keys')
  const llave = (Array.isArray(llaves?.keys) ? (llaves.keys as Json[]) : []).find((k) => k.kid === c.kid)
  if (!llave) return null
  try {
    const publica = createPublicKey({ key: llave as never, format: 'jwk' })
    if (!createVerify('RSA-SHA256').update(`${cabecera}.${cuerpo}`).verify(publica, firma, 'base64url')) return null
  } catch {
    return null
  }
  const vigente = Number(datos.exp) * 1000 > Date.now()
  if (datos.iss !== 'https://appleid.apple.com' || texto(datos.aud) !== IDENTIFICADOR.apple() || !vigente || !texto(datos.sub)) return null
  return { sub: texto(datos.sub), nombre, correo: texto(datos.email) }
}

/** Quién es, según el servicio con el que entró. Null si la credencial no sirve. */
export async function verificar(proveedor: Proveedor, credencial: string, nombre = ''): Promise<Identidad | null> {
  if (!credencial || credencial.length > 5000 || !IDENTIFICADOR[proveedor]()) return null
  const persona =
    proveedor === 'google' ? await conGoogle(credencial) : proveedor === 'facebook' ? await conFacebook(credencial) : await conApple(credencial, nombre)
  return persona && { ...persona, nombre: persona.nombre.trim().slice(0, 60), correo: persona.correo.trim().slice(0, 120) }
}
