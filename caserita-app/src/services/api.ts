import type {
  BolsaConVendedor,
  Casera,
  Cobro,
  Cuentas,
  DatosCasera,
  MetodoPago,
  MiCuenta,
  CambioPublicacion,
  NuevaPublicacion,
  Opinion,
  Publicacion,
  ReservaConBolsa,
  SesionVendedor,
  DatosPersona,
  Usuario,
  Vendedor,
} from '../types'
import { enDemo } from '../lib/almacen'
import { clienteId } from '../lib/cliente'
import type { Entrada, Forma, Proveedor } from '../lib/cuenta'
import { ErrorApi } from './errores'

/**
 * De dónde salen los datos de Caserita:
 *
 * - en el sitio real, de /api del mismo dominio (función de Vercel + Postgres);
 * - con VITE_API_URL definida, de ese servidor (por ejemplo el local en :3001);
 * - en la demostración (/demo), y al desarrollar sin servidor, de services/localApi.ts,
 *   que funciona dentro del navegador. Solo se descarga cuando hace falta.
 */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export const modoDemo = enDemo || (BASE === '' && !import.meta.env.PROD && import.meta.env.VITE_MODO_DEMO !== 'no')

const local = modoDemo ? import('./localApi') : null

export { ErrorApi }

let tokenVendedor: string | null = null
export function fijarTokenVendedor(t: string | null) {
  tokenVendedor = t
}

async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const cabeceras: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Cliente-Id': clienteId(),
    ...(opciones.headers as Record<string, string> | undefined),
  }
  if (tokenVendedor) cabeceras['X-Vendedor-Token'] = tokenVendedor

  let res: Response
  try {
    res = await fetch(`${BASE}/api${ruta}`, { ...opciones, headers: cabeceras })
  } catch {
    throw new ErrorApi('No hay conexión. Revisa tu señal e intenta de nuevo', 0)
  }

  if (res.status === 204) return undefined as T
  const cuerpo = await res.json().catch(() => null)
  if (!res.ok) throw new ErrorApi(cuerpo?.error ?? 'Algo salió mal en el servidor', res.status)
  return cuerpo as T
}

const json = (metodo: string, cuerpo?: unknown): RequestInit => ({
  method: metodo,
  body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
})

/** Las fotos de los negocios se guardan como "/api/fotos/…": al desarrollar, la API vive en otra dirección. */
export const urlFoto = (src: string) => (src.startsWith('/api/') ? BASE + src : src)

// ----------------------------------------------------------------- catálogo

export const getBolsas = async () => (local ? (await local).getBolsas() : pedir<BolsaConVendedor[]>('/bolsas'))

/** Uno solo, aunque ya haya cerrado: sirve para los enlaces compartidos. */
export const getBolsa = async (id: string) =>
  local ? (await local).getBolsa(id) : pedir<BolsaConVendedor>(`/bolsas/${id}`)

export const getNegocio = async (id: string) =>
  local ? (await local).getNegocio(id) : pedir<Vendedor>(`/vendedores/${id}`)

export const getOpiniones = async (vendedorId: string) =>
  local ? (await local).getOpiniones(vendedorId) : pedir<Opinion[]>(`/vendedores/${vendedorId}/opiniones`)

// ----------------------------------------------------------------- reservas

export const getReservas = async () => (local ? (await local).getReservas() : pedir<ReservaConBolsa[]>('/reservas'))

export interface DatosReserva {
  nombre: string
  telefono: string
  cantidad: number
}

export const crearReserva = async (bolsaId: string, metodoPago: MetodoPago, datos: DatosReserva): Promise<ReservaConBolsa> => {
  if (local) return (await local).crearReserva(bolsaId, metodoPago, datos)
  const { cobro, ...reserva } = await pedir<ReservaConBolsa & { cobro?: Cobro }>('/reservas', json('POST', { bolsaId, metodoPago, ...datos }))
  if (cobro?.qr) cobros.set(reserva.id, { cobro, en: Date.now() })
  return reserva
}

/** El QR que ya vino con la reserva: la pantalla de pago lo muestra en el acto, sin volver a pedirlo. */
const cobros = new Map<string, { cobro: Cobro; en: number }>()

export function cobroListo(id: string): Cobro | null {
  const g = cobros.get(id)
  const segundos = g ? (g.cobro.segundos ?? 0) - Math.round((Date.now() - g.en) / 1000) : 0
  return g && segundos > 0 ? { ...g.cobro, segundos } : null
}

/** El adelanto en camino. Si reserva antes de que termine, se lo espera: es más rápido que empezar otro. */
let preparando: Promise<unknown> = Promise.resolve()

/** Le pide el QR al banco mientras la persona mira «Tu reserva». Si falla no pasa nada: se crea al reservar. */
export function prepararQr(bolsaId: string, cantidad: number): void {
  if (local) return
  preparando = pedir('/qr/preparar', json('POST', { bolsaId, cantidad })).catch(() => undefined)
}

/** Manda la captura del pago (data URL JPEG) para que la verifiquemos en Telegram. */
export const subirComprobante = async (id: string, imagen: string) =>
  local
    ? (await local).subirComprobante(id)
    : pedir<ReservaConBolsa>(`/reservas/${id}/comprobante`, json('POST', { imagen }))

/** ¿La app puede crear un QR por pedido, o se cobra con los QR fijos? */
export const getPagos = async (): Promise<{ qrAutomatico: boolean; entrada?: Entrada; avisos?: string }> =>
  local ? { qrAutomatico: true, entrada: { google: 'ejemplo', correo: 'si' } } : pedir('/pagos')

/** Avisos al celular: este celular quiere (o ya no quiere) avisos de sus pedidos, de comida nueva o de su negocio. */
export interface PedidoDeAvisos {
  endpoint: string
  p256dh: string
  auth: string
  para: 'pedidos' | 'novedades' | 'negocio'
  probar?: boolean
}
export const guardarAvisos = (s: PedidoDeAvisos) => pedir<void>('/avisos', json('POST', s))
export const quitarAvisos = (endpoint: string, para: PedidoDeAvisos['para']) => pedir<void>('/avisos', json('DELETE', { endpoint, para }))

export interface CuentaAbierta extends DatosPersona, Pick<Usuario, 'nombre' | 'completo' | 'contrasena'> {
  clienteId: string
  proveedor: Forma
  correo: string
}

/** El servidor comprueba la credencial con Google, Facebook o Apple y dice de quién es este celular ahora. */
export const entrarCon = async (proveedor: Proveedor, credencial: string, nombre?: string): Promise<CuentaAbierta> =>
  local
    ? { ...(await deEjemplo('')), proveedor, contrasena: 'puede' }
    : pedir('/entrar', json('POST', { proveedor, credencial, nombre }))

// En la práctica ningún correo tiene cuenta todavía: se crea una de ejemplo y se entra con cualquier contraseña.
const deEjemplo = async (correo: string, datos?: DatosPersona): Promise<CuentaAbierta> => {
  const u = datos ? await (await local!).actualizarPersona(datos) : await (await local!).getUsuario()
  const { nombre, nombres, apellidos, nacimiento, telefono, completo } = u
  return { clienteId: clienteId(), proveedor: 'correo', nombre, nombres, apellidos, nacimiento, telefono, completo, contrasena: 'tiene', correo: correo.trim().toLowerCase() }
}

/** Si el correo ya tiene cuenta se pide su contraseña; si no, se crea una. */
/** `entraCon`: ese correo ya entra con Google (u otro), y por ahí tiene que seguir. */
export const buscarCorreo = async (correo: string): Promise<{ existe: boolean; entraCon?: string | null }> =>
  local ? { existe: false } : pedir('/correo/buscar', json('POST', { correo }))

export const crearConCorreo = async (correo: string, clave: string, datos: DatosPersona): Promise<CuentaAbierta> =>
  local ? deEjemplo(correo, datos) : pedir('/correo/crear', json('POST', { correo, clave, ...datos }))

export const entrarConCorreo = async (correo: string, clave: string): Promise<CuentaAbierta> =>
  local ? deEjemplo(correo) : pedir('/correo/entrar', json('POST', { correo, clave }))

/** Sin `actual`: la primera contraseña de quien entró con Google. */
export const cambiarClave = async (actual: string, nueva: string): Promise<{ ok: true }> =>
  local ? { ok: true } : pedir('/correo/clave', json('POST', { actual, nueva }))

/** «¿Olvidaste tu contraseña?»: le llega un enlace a su correo. */
export const pedirEnlaceClave = async (correo: string): Promise<void> => (local ? undefined : pedir<void>('/correo/olvido', json('POST', { correo })))

/** Desde el enlace del correo: pone la contraseña nueva y deja la cuenta abierta. */
export const crearClaveNueva = async (token: string, clave: string): Promise<CuentaAbierta> =>
  local ? deEjemplo('ejemplo@caserita.shop') : pedir('/correo/nueva', json('POST', { token, clave }))

/** Borra la cuenta y los datos de esta persona. Sus pedidos pasados quedan sin sus datos. */
export const borrarCuenta = async (): Promise<void> => (local ? undefined : pedir<void>('/cuenta', json('DELETE')))

/** Responde si recogió el pedido que el negocio marcó «No vino». */
export const responderRecogio = async (id: string, si: boolean) =>
  local ? (await local).responderRecogio(id, si) : pedir<ReservaConBolsa>(`/reservas/${id}/recogi`, json('POST', { si }))

/** Crea el QR de este pedido, o devuelve el que sigue vigente. */
export const crearCobro = async (id: string) =>
  local ? (await local).crearCobro(id) : preparando.then(() => pedir<Cobro>(`/reservas/${id}/cobro`, json('POST')))

export const getCobro = async (id: string) => (local ? (await local).getCobro(id) : pedir<Cobro>(`/reservas/${id}/cobro`))

export const pagarAlRecoger = async (id: string) =>
  local ? (await local).pagarAlRecoger(id) : (cobros.delete(id), pedir<ReservaConBolsa>(`/reservas/${id}/efectivo`, json('PATCH')))

export const cancelarReservaApi = async (id: string) =>
  local ? (await local).cancelarReservaApi(id) : pedir<void>(`/reservas/${id}`, json('DELETE'))

export const calificarApi = async (id: string, estrellas: number, comentario: string) =>
  local
    ? (await local).calificarApi(id, estrellas, comentario)
    : pedir<ReservaConBolsa>(`/reservas/${id}/calificar`, json('POST', { estrellas, comentario }))

// ------------------------------------------------------------------ usuario

export const getUsuario = async () => (local ? (await local).getUsuario() : pedir<Usuario>('/usuario'))

export const actualizarUsuario = async (datos: { nombre: string; telefono: string }) =>
  local ? (await local).actualizarUsuario(datos) : pedir<Usuario>('/usuario', json('PUT', datos))

export const actualizarPersona = async (datos: DatosPersona) =>
  local ? (await local).actualizarPersona(datos) : pedir<Usuario>('/usuario', json('PUT', datos))

// -------------------------------------------------------- panel del negocio

export const entrarVendedor = async (pin: string) =>
  local ? (await local).entrarVendedor(pin) : pedir<SesionVendedor>('/vendedor/entrar', json('POST', { pin }))

export const getPublicaciones = async () =>
  local ? (await local).getPublicaciones() : pedir<Publicacion[]>('/publicaciones')

/** Lo que publicó otros días, para volver a publicarlo sin escribirlo de nuevo. */
export const getPublicacionesDeAntes = async () =>
  local ? (await local).getPublicacionesDeAntes() : pedir<Publicacion[]>('/publicaciones/anteriores')

export const crearPublicacion = async (datos: NuevaPublicacion) =>
  local ? (await local).crearPublicacion(datos) : pedir<Publicacion>('/publicaciones', json('POST', datos))

/** Cambia cuántos le quedan, el precio o la hora, o la pausa y la vuelve a activar. */
export const cambiarPublicacion = async (id: string, cambio: CambioPublicacion) =>
  local ? (await local).cambiarPublicacion(id, cambio) : pedir<Publicacion>(`/publicaciones/${id}`, json('PATCH', cambio))

export const getMiCuenta = async () => (local ? (await local).getMiCuenta() : pedir<MiCuenta>('/vendedor/cuenta'))

export const getPedidosVendedor = async () =>
  local ? (await local).getPedidosVendedor() : pedir<ReservaConBolsa[]>('/vendedor/pedidos')

/** `enEfectivo` solo hace falta si pidió pagar con QR y el banco no lo confirmó. */
export const entregarPedido = async (id: string, enEfectivo?: boolean) =>
  local
    ? (await local).entregarPedido(id, enEfectivo)
    : pedir<ReservaConBolsa>(`/vendedor/pedidos/${id}/entregar`, json('PATCH', { enEfectivo }))

/** "No lo tengo": cierra el pedido y, si estaba pagado, se le devuelve todo al vecino. */
export const rechazarPedido = async (id: string) =>
  local ? (await local).rechazarPedido(id) : pedir<ReservaConBolsa>(`/vendedor/pedidos/${id}/no-tengo`, json('PATCH'))

/** "No vino": era en efectivo, terminó el recojo y no vino. Esa venta no suma; se le pregunta al vecino. */
export const noVinoPedido = async (id: string) =>
  local ? (await local).noVinoPedido(id) : pedir<ReservaConBolsa>(`/vendedor/pedidos/${id}/no-vino`, json('PATCH'))

// ------------------------------------------------------------------- equipo

// Sin versión de demostración: las cuentas solo existen donde hay base de datos.
const conClave = (clave: string) => ({ headers: { 'X-Caserita-Clave': clave } })

export const getCuentas = (clave: string) => pedir<Cuentas>('/admin/cuentas', conClave(clave))

export const saldarCuenta = (clave: string, vendedorId: string, pedidos: string[]) =>
  pedir<{ netoCentavos: number }>(`/admin/cuentas/${vendedorId}/saldar`, { ...json('POST', { pedidos }), ...conClave(clave) })

export const anotarDevolucion = (clave: string, id: string) =>
  pedir<{ ok: true }>(`/admin/devoluciones/${id}/hecha`, { ...json('POST'), ...conClave(clave) })

export const getCaseras = (clave: string) => pedir<Casera[]>('/admin/caseras', conClave(clave))

export interface ClaveProvisoria {
  correo: string
  clave: string
  nombre: string
  telefono: string
}

/** Para quien olvidó su contraseña: el servidor le pone una provisoria y la devuelve una sola vez. */
export const claveProvisoria = (clave: string, correo: string) =>
  pedir<ClaveProvisoria>('/admin/claves', { ...json('POST', { correo }), ...conClave(clave) })

/** Agrega un negocio o, con `id`, corrige los datos de uno que ya está. */
export const guardarCasera = (clave: string, datos: DatosCasera, id?: string) =>
  pedir<Casera>(`/admin/caseras${id ? `/${id}` : ''}`, { ...json(id ? 'PUT' : 'POST', datos), ...conClave(clave) })

export const cambiarCasera = (clave: string, id: string, cambios: { activo?: boolean; codigoNuevo?: true }) =>
  pedir<Casera>(`/admin/caseras/${id}`, { ...json('PATCH', cambios), ...conClave(clave) })
