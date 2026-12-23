/**
 * Avisos al celular (Web Push), gratis: cada navegador tiene su buzón (Google, Apple, Mozilla o
 * Microsoft) y Caserita deja ahí el aviso, cifrado para que solo ese celular pueda leerlo.
 * Sigue los estándares RFC 8291 (cifrado) y RFC 8292 (firma de quien envía, «VAPID»).
 */
import { createCipheriv, createECDH, createHmac, createPrivateKey, hkdfSync, randomBytes, sign, type KeyObject } from 'node:crypto'

export interface Suscripcion {
  endpoint: string
  p256dh: string
  auth: string
}

export interface Aviso {
  titulo: string
  texto: string
  /** Pantalla que se abre al tocarlo. */
  url: string
  /** Avisos con la misma etiqueta se reemplazan en vez de amontonarse. */
  etiqueta: string
}

const b64u = (b: Uint8Array) => Buffer.from(b).toString('base64url')

/** Solo los buzones de verdad: así nadie usa a Caserita para mandar pedidos a otras direcciones. */
const BUZONES = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/]

export function suscripcionValida(s: Partial<Suscripcion>): s is Suscripcion {
  if (typeof s.endpoint !== 'string' || typeof s.p256dh !== 'string' || typeof s.auth !== 'string') return false
  if (s.endpoint.length > 800 || s.p256dh.length > 200 || s.auth.length > 100) return false
  try {
    const url = new URL(s.endpoint)
    const llave = Buffer.from(s.p256dh, 'base64url')
    return (
      url.protocol === 'https:' &&
      BUZONES.some((b) => b.test(url.hostname)) &&
      llave.length === 65 &&
      llave[0] === 4 &&
      Buffer.from(s.auth, 'base64url').length === 16
    )
  } catch {
    return false
  }
}

/**
 * La llave con la que Caserita firma sus avisos sale del secreto que ya existe: no hay otra clave
 * que guardar en ningún lado. Si el secreto cambia, la llave también, y la app se vuelve a suscribir.
 */
const llaves = new Map<string, { publica: Buffer; privada: KeyObject }>()
function llavesDe(secreto: string) {
  const guardada = llaves.get(secreto)
  if (guardada) return guardada
  for (let i = 0; ; i++) {
    const d = createHmac('sha256', secreto).update(`caserita-avisos:${i}`).digest()
    try {
      const ecdh = createECDH('prime256v1')
      ecdh.setPrivateKey(d)
      const publica = ecdh.getPublicKey()
      const privada = createPrivateKey({
        key: { kty: 'EC', crv: 'P-256', d: b64u(d), x: b64u(publica.subarray(1, 33)), y: b64u(publica.subarray(33)) },
        format: 'jwk',
      })
      const par = { publica, privada }
      llaves.set(secreto, par)
      return par
    } catch {
      // Uno en miles de millones no sirve como llave: se prueba el siguiente.
    }
  }
}

/** La llave pública, la que el navegador necesita para suscribirse. */
export const llavePublica = (secreto: string) => b64u(llavesDe(secreto).publica)

/** La firma que pide el buzón para saber que el aviso viene de Caserita (dura 12 horas). */
export function firmaVapid(endpoint: string, secreto: string, quien: string, ahora = Date.now()): string {
  const { publica, privada } = llavesDe(secreto)
  const parte = (x: unknown) => b64u(Buffer.from(JSON.stringify(x)))
  const texto = `${parte({ typ: 'JWT', alg: 'ES256' })}.${parte({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: quien })}`
  const firma = sign('sha256', Buffer.from(texto), { key: privada, dsaEncoding: 'ieee-p1363' })
  return `vapid t=${texto}.${b64u(firma)}, k=${b64u(publica)}`
}

/**
 * Cifra el aviso para un celular (contenido «aes128gcm», en un solo bloque). `fijo` es solo para
 * comprobarlo con el ejemplo del estándar: en la vida real la llave y la sal son nuevas cada vez.
 */
export function cifrar(mensaje: Buffer, s: Suscripcion, fijo?: { privada: Buffer; sal: Buffer }): Buffer {
  const delCelular = Buffer.from(s.p256dh, 'base64url')
  const autenticacion = Buffer.from(s.auth, 'base64url')
  const efimera = createECDH('prime256v1')
  if (fijo) efimera.setPrivateKey(fijo.privada)
  const nuestra = fijo ? efimera.getPublicKey() : efimera.generateKeys()
  const compartido = efimera.computeSecret(delCelular)
  const ikm = Buffer.from(hkdfSync('sha256', compartido, autenticacion, Buffer.concat([Buffer.from('WebPush: info\0'), delCelular, nuestra]), 32))
  const sal = fijo?.sal ?? randomBytes(16)
  const llave = Buffer.from(hkdfSync('sha256', ikm, sal, Buffer.from('Content-Encoding: aes128gcm\0'), 16))
  const nonce = Buffer.from(hkdfSync('sha256', ikm, sal, Buffer.from('Content-Encoding: nonce\0'), 12))
  const c = createCipheriv('aes-128-gcm', llave, nonce)
  // El 2 marca el último bloque, sin relleno.
  const cifrado = Buffer.concat([c.update(Buffer.concat([mensaje, Buffer.from([2])])), c.final(), c.getAuthTag()])
  const tamano = Buffer.alloc(4)
  tamano.writeUInt32BE(4096)
  return Buffer.concat([sal, tamano, Buffer.from([nuestra.length]), nuestra, cifrado])
}

/**
 * Deja el aviso en el buzón de ese celular. `vencida` = el celular ya no lo quiere (desinstaló o
 * quitó el permiso): hay que borrar la suscripción. Nunca lanza: un aviso fallido no frena un pedido.
 */
export async function enviar(s: Suscripcion, aviso: Aviso, secreto: string, quien: string, segundosDeVida = 6 * 3600): Promise<'ok' | 'vencida' | 'fallo'> {
  try {
    const r = await fetch(s.endpoint, {
      method: 'POST',
      headers: {
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: String(Math.max(60, Math.round(segundosDeVida))),
        urgency: 'high',
        authorization: firmaVapid(s.endpoint, secreto, quien),
      },
      body: new Uint8Array(cifrar(Buffer.from(JSON.stringify(aviso)), s)),
      signal: AbortSignal.timeout(5000),
    })
    if (r.status === 404 || r.status === 410) return 'vencida'
    if (!r.ok) console.error('[avisos] el buzón respondió', r.status, new URL(s.endpoint).hostname)
    return r.ok ? 'ok' : 'fallo'
  } catch (e) {
    console.error('[avisos] no se pudo dejar el aviso', (e as Error).message)
    return 'fallo'
  }
}
