/**
 * Cuentas con correo y contraseña. La contraseña nunca se guarda: se guarda una huella hecha con
 * scrypt y una sal distinta por cuenta. Con la huella se puede comprobar una contraseña, pero no
 * volver a sacarla, ni siquiera con acceso a la base.
 */
import { randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const scrypt = (clave: string, sal: Buffer, largo: number, opciones: ScryptOptions) =>
  new Promise<Buffer>((listo, fallo) => scryptCb(clave, sal, largo, opciones, (e, h) => (e ? fallo(e) : listo(h))))

const OPCIONES: ScryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const LARGO = 32

export const CLAVE_MINIMA = 8
const CLAVE_MAXIMA = 100

/** El correo como se guarda: sin espacios y en minúsculas, para que «Ana@x.com» y «ana@x.com» sean la misma cuenta. */
export function correoDe(texto: unknown): string | null {
  const correo = typeof texto === 'string' ? texto.trim().toLowerCase() : ''
  return correo.length <= 120 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(correo) ? correo : null
}

export function claveDe(texto: unknown): string | null {
  return typeof texto === 'string' && texto.length >= CLAVE_MINIMA && texto.length <= CLAVE_MAXIMA ? texto : null
}

export async function cifrar(clave: string): Promise<string> {
  const sal = randomBytes(16)
  const huella = await scrypt(clave.normalize('NFKC'), sal, LARGO, OPCIONES)
  return ['scrypt', sal.toString('base64'), huella.toString('base64')].join('$')
}

// Si el correo no tiene cuenta igual se hace el cálculo: así no se nota en el tiempo de respuesta.
const RELLENO = { sal: Buffer.alloc(16), huella: Buffer.alloc(LARGO) }

export async function confirmar(clave: string, guardada: string): Promise<boolean> {
  const [tipo, sal, huella] = guardada.split('$')
  const valida = tipo === 'scrypt' && Boolean(sal) && Boolean(huella)
  const esperada = valida ? Buffer.from(huella, 'base64') : RELLENO.huella
  const calculada = await scrypt(clave.normalize('NFKC'), valida ? Buffer.from(sal, 'base64') : RELLENO.sal, LARGO, OPCIONES)
  return valida && esperada.length === calculada.length && timingSafeEqual(esperada, calculada)
}

/** Una contraseña provisoria para quien olvidó la suya: 10 letras y números, sin los que se confunden (0/O, 1/l). */
export function provisoria(): string {
  const letras = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length: 10 }, () => letras[randomInt(letras.length)]).join('')
}
