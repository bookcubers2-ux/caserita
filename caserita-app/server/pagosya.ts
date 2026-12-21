/**
 * PagosYa: crea un QR con el monto exacto de cada pedido y confirma con el banco
 * si se pagó. La plata va directo a la cuenta de Caserita, no pasa por PagosYa.
 *
 * Variables:
 *   PAGOSYA_API_KEY         pk_live_... cobra de verdad; sk_test_... dibuja un QR que no se puede pagar.
 *   PAGOSYA_WEBHOOK_SECRET  el secreto que se define al registrar el webhook en su panel.
 *   PAGOSYA_BILLING_TOKEN   opcional: la credencial de facturación, para consultar la comisión. No es la de cobrar.
 * Sin PAGOSYA_API_KEY todo esto queda apagado y la app cobra como antes.
 *
 * Documentación: https://www.pagosya.com.bo/developers
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

const CLAVE = () => (process.env.PAGOSYA_API_KEY ?? '').trim()
const SECRETO_WEBHOOK = () => (process.env.PAGOSYA_WEBHOOK_SECRET ?? '').trim()
const BASE = () => (process.env.PAGOSYA_URL || 'https://nbjwpakpimrqfocsxkda.supabase.co/functions/v1').replace(/\/$/, '')

export const modoPrueba = () => CLAVE().startsWith('sk_test_')

/** Con clave de prueba en el sitio real, los vecinos verían un QR que ningún banco acepta: mejor apagado. */
export const activo = () => Boolean(CLAVE()) && !(modoPrueba() && process.env.VERCEL_ENV === 'production')

export const webhookConfigurado = () => Boolean(SECRETO_WEBHOOK())

/** Lo máximo que dura un QR en PagosYa. */
export const MINUTOS_QR = 5

export class ErrorPagosYa extends Error {
  constructor(
    public codigo: string,
    public status: number,
  ) {
    super(`PagosYa respondió ${codigo} (${status})`)
  }
}

async function llamar(ruta: string, cuerpo?: unknown, clave = CLAVE()): Promise<Record<string, unknown>> {
  const desde = Date.now()
  let res: Response
  try {
    res = await fetch(`${BASE()}/${ruta}`, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      // Crear el QR depende del banco: se han visto 11 s. Entre las dos no deben pasar los 40 s que dura la función en Vercel.
      signal: AbortSignal.timeout(cuerpo === undefined ? 6_000 : 25_000),
    })
  } catch {
    throw new ErrorPagosYa('SIN_RESPUESTA', 0)
  }
  const r = (await res.json().catch(() => null)) as Record<string, unknown> | null
  if (cuerpo !== undefined) console.log(`[pagosya] el QR tardó ${Date.now() - desde} ms`)
  if (!res.ok || !r || r.success === false) {
    throw new ErrorPagosYa(String(r?.error ?? r?.code ?? 'ERROR').slice(0, 120), res.status)
  }
  return r
}

export type EstadoRemoto = 'pagado' | 'esperando' | 'procesando' | 'cerrado'

function traducir(status: unknown, procesando?: unknown): EstadoRemoto {
  if (status === 'completed') return 'pagado'
  if (status === 'processing' || procesando === true) return 'procesando'
  if (status === 'pending') return 'esperando'
  if (status === 'expired' || status === 'failed' || status === 'cancelled') return 'cerrado'
  // Un estado que no conocemos nunca cuenta como pagado.
  return 'esperando'
}

export interface CobroCreado {
  checkoutId: string
  estado: EstadoRemoto
  /** Imagen del QR. Puede faltar unos segundos; se recupera repitiendo el pedido con el mismo orderId. */
  qr: string | null
  venceEn: number
}

/** Solo viajan el monto y la referencia: ningún dato del vecino sale de Caserita. */
export async function crear(orderId: string, monto: number, volverA: string): Promise<CobroCreado> {
  const r = await llamar(modoPrueba() ? 'sandbox-create-checkout' : 'create-external-checkout', {
    amount: monto,
    currency: 'BOB',
    order_id: orderId,
    success_url: volverA,
    cancel_url: volverA,
    expiration_minutes: MINUTOS_QR,
  })
  const checkoutId = String(r.checkout_id ?? r.id ?? '')
  if (!checkoutId) throw new ErrorPagosYa('SIN_CHECKOUT', 200)
  if (r.amount != null && Number(r.amount) !== monto) throw new ErrorPagosYa('MONTO_DISTINTO', 200)
  const imagen = (r.qr as { data_url?: unknown } | null | undefined)?.data_url
  const vence = Date.parse(String(r.expires_at ?? ''))
  return {
    checkoutId,
    estado: traducir(r.status),
    qr: typeof imagen === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(imagen) ? imagen : null,
    venceEn: Number.isFinite(vence) ? vence : Date.now() + MINUTOS_QR * 60_000,
  }
}

export interface EstadoCobro {
  estado: EstadoRemoto
  monto?: number
  orderId?: string
}

/** Pregunta a PagosYa, que es quien habla con el banco. Es lo único que da un pago por bueno. */
export async function consultar(checkoutId: string): Promise<EstadoCobro> {
  // El modo de prueba no tiene consulta de estado: esos QR nunca se pagan.
  if (modoPrueba()) return { estado: 'esperando' }
  const r = await llamar(`get-checkout-status?checkout_id=${encodeURIComponent(checkoutId)}`)
  return {
    estado: traducir(r.status, r.processing),
    monto: r.amount == null ? undefined : Number(r.amount),
    orderId: r.order_id == null ? undefined : String(r.order_id),
  }
}

const CLAVE_COMISION = () => (process.env.PAGOSYA_BILLING_TOKEN ?? '').trim()

export const comisionConfigurada = () => Boolean(CLAVE_COMISION())

/** Su documentación nombra pocos campos: se deja pasar solo lo que habla de montos, fechas y estados. */
const SIRVE = /amount|status|allowed|cycle|total|rate|percent|currency|due|period|count|invoices|items|data|(^|_)(start|end|starts|ends|at)$/i
const NO_SIRVE = /(^|_)id$|url|qr|mail|phone|name|token|key/i

function soloComision(x: unknown, nivel = 0): unknown {
  if (x === null || typeof x === 'number' || typeof x === 'boolean') return x
  if (typeof x === 'string') return x.slice(0, 60)
  if (nivel > 4 || typeof x !== 'object') return undefined
  if (Array.isArray(x)) return x.slice(0, 5).map((y) => soloComision(y, nivel + 1))
  return Object.fromEntries(
    Object.entries(x)
      .filter(([k]) => SIRVE.test(k) && !NO_SIRVE.test(k))
      .map(([k, v]) => [k, soloComision(v, nivel + 1)]),
  )
}

/** Lo que se le debe a PagosYa y las últimas facturas. Solo pregunta: nunca pide el QR para pagarlas. */
export async function comision(): Promise<{ resumen: unknown; facturas: unknown }> {
  const leer = async (que: string) => soloComision(await llamar(`commission-external?resource=${que}`, undefined, CLAVE_COMISION()))
  const [resumen, facturas] = await Promise.all([leer('summary'), leer('invoices&limit=5')])
  return { resumen, facturas }
}

/**
 * La firma se calcula sobre el texto tal como llegó, antes de interpretarlo. PagosYa
 * publica dos formatos: el hash del cuerpo para comercios, y "t=<segundos>,v1=<hash>"
 * sobre "<segundos>.<cuerpo>" para plataformas. Se aceptan los dos.
 */
export function firmaValida(crudo: string | undefined, firma: string | undefined): boolean {
  if (!SECRETO_WEBHOOK() || !crudo || !firma) return false
  const conHora = /^t=(\d+),v1=([a-f0-9]{64})$/i.exec(firma.trim())
  // Firmado hace más de 5 minutos puede ser la copia de un aviso viejo. Sus reintentos traen hora nueva.
  if (conHora && Math.abs(Date.now() / 1000 - Number(conHora[1])) > 300) return false
  const texto = conHora ? `${conHora[1]}.${crudo}` : crudo
  const hash = conHora ? conHora[2] : firma.trim().replace(/^sha256=/i, '')
  const esperada = Buffer.from(createHmac('sha256', SECRETO_WEBHOOK()).update(texto, 'utf8').digest('hex'))
  const recibida = Buffer.from(hash.toLowerCase())
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida)
}
