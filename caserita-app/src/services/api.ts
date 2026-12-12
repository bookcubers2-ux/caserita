import type {
  BolsaConVendedor,
  Casera,
  Cobro,
  Cuentas,
  DatosCasera,
  Opinion,
  MetodoPago,
  MiCuenta,
  NuevaPublicacion,
  Publicacion,
  ReservaConBolsa,
  SesionVendedor,
  Usuario,
} from '../types'
import { clienteId } from '../lib/cliente'
import { ErrorApi } from './errores'
import * as local from './localApi'

/**
 * Cliente de datos de Caserita.
 *
 * - En producción habla con /api del mismo dominio (función de Vercel + Postgres).
 * - Con VITE_API_URL definida habla con ese servidor (por ejemplo el local en :3001).
 * - En desarrollo sin VITE_API_URL usa el backend de demostración que corre
 *   dentro del navegador (services/localApi.ts), para poder tocar la app sin
 *   levantar nada.
 */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const USAR_LOCAL = BASE === '' && !import.meta.env.PROD && import.meta.env.VITE_MODO_DEMO !== 'no'

export { ErrorApi }
export const modoDemo = USAR_LOCAL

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
    throw new ErrorApi('No pudimos conectar con el servidor de Caserita', 0)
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

// ----------------------------------------------------------------- catálogo

export const getBolsas = () => (USAR_LOCAL ? local.getBolsas() : pedir<BolsaConVendedor[]>('/bolsas'))

export const getBolsa = (id: string) =>
  USAR_LOCAL ? local.getBolsa(id) : pedir<BolsaConVendedor>(`/bolsas/${id}`)

export const getOpiniones = (vendedorId: string) =>
  USAR_LOCAL ? local.getOpiniones(vendedorId) : pedir<Opinion[]>(`/vendedores/${vendedorId}/opiniones`)

// ----------------------------------------------------------------- reservas

export const getReservas = () => (USAR_LOCAL ? local.getReservas() : pedir<ReservaConBolsa[]>('/reservas'))

export const getReserva = (id: string) =>
  USAR_LOCAL ? local.getReserva(id) : pedir<ReservaConBolsa>(`/reservas/${id}`)

export const crearReserva = (
  bolsaId: string,
  metodoPago: MetodoPago,
  datos: { nombre: string; telefono: string; nota?: string },
) =>
  USAR_LOCAL
    ? local.crearReserva(bolsaId, metodoPago, datos)
    : pedir<ReservaConBolsa>('/reservas', json('POST', { bolsaId, metodoPago, ...datos }))

/** Manda la captura del pago (data URL JPEG) para que la verifiquemos en Telegram. */
export const subirComprobante = (id: string, imagen: string) =>
  USAR_LOCAL
    ? local.subirComprobante(id, imagen)
    : pedir<ReservaConBolsa>(`/reservas/${id}/comprobante`, json('POST', { imagen }))

/** ¿La app puede crear un QR por pedido, o se cobra con los QR fijos? */
export const getPagos = () =>
  USAR_LOCAL ? Promise.resolve({ qrAutomatico: false }) : pedir<{ qrAutomatico: boolean }>('/pagos')

/** Crea el QR de este pedido, o devuelve el que sigue vigente. Solo existe con servidor. */
export const crearCobro = (id: string) => pedir<Cobro>(`/reservas/${id}/cobro`, json('POST'))

export const getCobro = (id: string) => pedir<Cobro>(`/reservas/${id}/cobro`)

export const pagarAlRecoger = (id: string) =>
  USAR_LOCAL ? local.pagarAlRecoger(id) : pedir<ReservaConBolsa>(`/reservas/${id}/efectivo`, json('PATCH'))

export const marcarRecogidaApi = (id: string) =>
  USAR_LOCAL ? local.marcarRecogidaApi(id) : pedir<ReservaConBolsa>(`/reservas/${id}/recogida`, json('PATCH'))

export const cancelarReservaApi = (id: string) =>
  USAR_LOCAL ? local.cancelarReservaApi(id) : pedir<void>(`/reservas/${id}`, json('DELETE'))

export const calificarApi = (id: string, estrellas: number, comentario: string) =>
  USAR_LOCAL
    ? local.calificarApi(id, estrellas, comentario)
    : pedir<ReservaConBolsa>(`/reservas/${id}/calificar`, json('POST', { estrellas, comentario }))

// ------------------------------------------------------------------ usuario

export const getUsuario = () => (USAR_LOCAL ? local.getUsuario() : pedir<Usuario>('/usuario'))

export const actualizarUsuario = (datos: { nombre: string; telefono: string }) =>
  USAR_LOCAL ? local.actualizarUsuario(datos) : pedir<Usuario>('/usuario', json('PUT', datos))

// ------------------------------------------------------------------- casera

export const entrarVendedor = (pin: string) =>
  USAR_LOCAL ? local.entrarVendedor(pin) : pedir<SesionVendedor>('/vendedor/entrar', json('POST', { pin }))

export const getPublicaciones = () =>
  USAR_LOCAL ? local.getPublicaciones() : pedir<Publicacion[]>('/publicaciones')

/** Lo que publicó otros días, para volver a publicarlo sin escribirlo de nuevo. */
export const getPublicacionesDeAntes = () =>
  USAR_LOCAL ? local.getPublicacionesDeAntes() : pedir<Publicacion[]>('/publicaciones/anteriores')

export const crearPublicacion = (datos: NuevaPublicacion) =>
  USAR_LOCAL ? local.crearPublicacion(datos) : pedir<Publicacion>('/publicaciones', json('POST', datos))

/** La saca de la venta. Los pedidos que ya le hicieron siguen en pie. */
export const quitarPublicacion = (id: string) =>
  USAR_LOCAL ? local.quitarPublicacion(id) : pedir<void>(`/publicaciones/${id}`, json('DELETE'))

export const getMiCuenta = () => (USAR_LOCAL ? local.getMiCuenta() : pedir<MiCuenta>('/vendedor/cuenta'))

export const getPedidosVendedor = () =>
  USAR_LOCAL ? local.getPedidosVendedor() : pedir<ReservaConBolsa[]>('/vendedor/pedidos')

/** `enEfectivo` solo hace falta si pidió pagar con QR y el banco no lo confirmó. */
export const entregarPedido = (id: string, enEfectivo?: boolean) =>
  USAR_LOCAL
    ? local.entregarPedido(id, enEfectivo)
    : pedir<ReservaConBolsa>(`/vendedor/pedidos/${id}/entregar`, json('PATCH', { enEfectivo }))

/** "No lo tengo": cierra el pedido y, si estaba pagado, se le devuelve todo al vecino. */
export const rechazarPedido = (id: string) =>
  USAR_LOCAL ? local.rechazarPedido(id) : pedir<ReservaConBolsa>(`/vendedor/pedidos/${id}/no-tengo`, json('PATCH'))

// ------------------------------------------------------------------- equipo

// Sin versión de demostración: las cuentas solo existen donde hay base de datos.
const conClave = (clave: string) => ({ headers: { 'X-Caserita-Clave': clave } })

export const getCuentas = (clave: string) => pedir<Cuentas>('/admin/cuentas', conClave(clave))

export const saldarCuenta = (clave: string, vendedorId: string, pedidos: string[]) =>
  pedir<{ netoCentavos: number }>(`/admin/cuentas/${vendedorId}/saldar`, { ...json('POST', { pedidos }), ...conClave(clave) })

export const anotarDevolucion = (clave: string, id: string) =>
  pedir<{ ok: true }>(`/admin/devoluciones/${id}/hecha`, { ...json('POST'), ...conClave(clave) })

export const getCaseras = (clave: string) => pedir<Casera[]>('/admin/caseras', conClave(clave))

/** Agrega una casera o, con `id`, corrige los datos de una que ya está. */
export const guardarCasera = (clave: string, datos: DatosCasera, id?: string) =>
  pedir<Casera>(`/admin/caseras${id ? `/${id}` : ''}`, { ...json(id ? 'PUT' : 'POST', datos), ...conClave(clave) })

export const cambiarCasera = (clave: string, id: string, cambios: { activo?: boolean; codigoNuevo?: true }) =>
  pedir<Casera>(`/admin/caseras/${id}`, { ...json('PATCH', cambios), ...conClave(clave) })

// --------------------------------------------------------------------- demo

export const reiniciarServidor = () =>
  USAR_LOCAL ? local.reiniciarServidor() : pedir<{ ok: true }>('/reiniciar', json('POST'))
