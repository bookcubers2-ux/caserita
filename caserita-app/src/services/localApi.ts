/**
 * Caserita funcionando dentro del navegador, sin servidor. Se usa en la demostración (/demo)
 * y para desarrollar. Repite las reglas de server/app.ts y guarda en este celular.
 *
 * Lo que en la vida real hace otro, aquí se simula: el pago con QR se confirma solo a los
 * pocos segundos. Los productos de muestra vuelven a abrir cuando cierran, para que siempre
 * haya algo que ver.
 */
import type {
  BolsaConVendedor,
  Categoria,
  Cobro,
  MetodoPago,
  MiCuenta,
  CambioPublicacion,
  NuevaPublicacion,
  Opinion,
  Publicacion,
  Reserva,
  ReservaConBolsa,
  SesionVendedor,
  DatosPersona,
  Usuario,
  Vendedor,
} from '../types'
import { COMISION_PCT, ERROR_PRECIO, ERROR_PRECIO_NORMAL, MAX_POR_PEDIDO, precioNormalValido, precioValido } from '../data/precios'
import { BOLSAS, PLANTILLA_POR_CATEGORIA, recojoDeMuestra, VENDEDORES } from '../data/seed'
import { guardar as guardarEnCelular, leer } from '../lib/almacen'
import { celularDe } from '../lib/celular'
import { datosCliente, guardarDatosCliente } from '../lib/cliente'
import { alcanzaParaQr, ERROR_HORARIO, inicioDelDia, leerHorario, MINUTOS_PARA_PAGAR } from '../lib/horarios'
import { ErrorApi } from './errores'

// ------------------------------------------------------------------ estado

interface BolsaInterna extends Omit<BolsaConVendedor, 'vendedor' | 'enVenta'> {
  quitada?: boolean
  cantidad: number
  /** 0 en las de muestra. */
  creadaEn: number
}

interface ReservaInterna extends Reserva {
  vendedorId: string
  creadaEn: number
  /** Desde cuándo corre el tiempo para pagar. */
  actualizadaEn: number
}

interface OpinionInterna extends Omit<Opinion, 'id' | 'autor'> {
  vendedorId: string
  reservaId: string
}

interface Estado {
  bolsas: BolsaInterna[]
  reservas: ReservaInterna[]
  opiniones: OpinionInterna[]
  vendedorActual: string | null
}

/** Códigos para entrar a los negocios de muestra: 10000001, 10000002... Los de verdad se sortean. */
const PIN_DEMO = new Map(VENDEDORES.map((v, i) => [String(10000001 + i), v.id]))

// La versión sube cuando cambia el catálogo de muestra o la forma del estado.
const CLAVE = 'estado:v9'

/** Opiniones y entregas de ejemplo: en la app de verdad cada negocio empieza en cero. */
const DE_MUESTRA: Record<string, { entregados: number; opiniones: [string, number, string][] }> = {
  v1: { entregados: 34, opiniones: [['Camila', 5, 'Todo seguía fresco.'], ['Jorge', 5, 'Alcanzó para toda la casa.'], ['Rosa', 4, '']] },
  v2: { entregados: 21, opiniones: [['Marcelo', 5, 'Porción grande y bien atendido.'], ['Ana', 4, 'La hamburguesa estaba recién hecha.']] },
  v3: { entregados: 47, opiniones: [['Lucía', 5, 'Mis hijos felices.'], ['Diego', 5, ''], ['Carla', 4, 'Muy rico, llegué justo a tiempo.']] },
  v5: { entregados: 15, opiniones: [['Pablo', 5, 'Crocantes todavía.'], ['Sofía', 4, '']] },
  v4: { entregados: 28, opiniones: [['Andrea', 5, 'La pizza todavía estaba caliente.'], ['Mateo', 4, '']] },
  v8: { entregados: 9, opiniones: [['Luis', 5, 'Fresco y bien armado.']] },
  v9: { entregados: 62, opiniones: [['Patricia', 5, 'Mucha comida por ese precio.'], ['Raúl', 4, ''], ['Elena', 5, 'Volvería todas las semanas.']] },
}

/** Lo que el negocio de ejemplo vendió otros días, para probar "Volver a vender". */
const DE_OTROS_DIAS: Record<string, Publicacion[]> = {
  v9: [
    { id: 'antes-1', titulo: 'Bowl del día', descripcion: 'Arroz, garbanzos, verduras y pollo. Una porción.', categoria: 'Almuerzo', imagen: '/img/bowl.jpg', cantidad: 5, precio: 16, precioNormal: 35 },
    { id: 'antes-2', titulo: 'Almuerzo completo', descripcion: 'Sopa y segundo. Una porción.', categoria: 'Almuerzo', imagen: '/img/almuerzo.jpg', cantidad: 8, precio: 12, precioNormal: 25 },
    { id: 'antes-3', titulo: 'Torta de chocolate', descripcion: 'Una porción con crema.', categoria: 'Repostería', imagen: '/img/torta.jpg', cantidad: 4, precio: 10, precioNormal: 22 },
  ].map((p) => ({ ...p, categoria: p.categoria as Categoria, horario: '20:00-22:00', vendidas: p.cantidad, vendido: p.cantidad * p.precio, disponibles: 0, estado: 'cerrada' })),
}

function estadoInicial(): Estado {
  return {
    bolsas: BOLSAS.map((b) => ({ ...b, ...recojoDeMuestra(b), cantidad: b.disponibles, creadaEn: 0 })),
    reservas: [],
    opiniones: Object.entries(DE_MUESTRA).flatMap(([vendedorId, m]) =>
      m.opiniones.map(([nombre, estrellas, comentario], i) => ({
        vendedorId, nombre, estrellas, comentario, fecha: 'Ejemplo', reservaId: `muestra-${vendedorId}-${i}`,
      })),
    ),
    vendedorActual: null,
  }
}

/** Los de muestra que ya cerraron abren de nuevo, como si los hubieran publicado otra vez. */
function reabrirMuestras(e: Estado): Estado {
  for (const b of e.bolsas) {
    const muestra = b.creadaEn === 0 && b.cierraEn <= Date.now() && BOLSAS.find((x) => x.id === b.id)
    if (muestra) Object.assign(b, recojoDeMuestra(muestra), { disponibles: b.cantidad })
  }
  return e
}

const guardar = () => guardarEnCelular(CLAVE, estado)

const estado: Estado = reabrirMuestras(leer<Estado | null>(CLAVE, null) ?? estadoInicial())
guardar()

// --------------------------------------------------------------- utilidades

const VENDEDOR_POR_ID = new Map(VENDEDORES.map((v) => [v.id, v] as const))

function conConfianza(v: Vendedor): Vendedor {
  const suyas = estado.opiniones.filter((o) => o.vendedorId === v.id)
  const promedio = suyas.reduce((s, o) => s + o.estrellas, 0) / (suyas.length || 1)
  const entregadas = estado.reservas.filter((r) => r.vendedorId === v.id && r.estado === 'entregada').length
  return {
    ...v,
    rating: Math.round(promedio * 10) / 10,
    opiniones: suyas.length,
    entregados: (DE_MUESTRA[v.id]?.entregados ?? 0) + entregadas,
  }
}

const enVenta = (b: BolsaInterna) => !b.quitada && b.cierraEn > Date.now()

const armarBolsa = (b: BolsaInterna): BolsaConVendedor => ({
  ...b,
  enVenta: enVenta(b),
  vendedor: conConfianza(VENDEDOR_POR_ID.get(b.vendedorId)!),
})

const bolsaDe = (r: ReservaInterna) => estado.bolsas.find((b) => b.id === r.bolsaId)!

const esperaPago = (r: ReservaInterna) => r.estado === 'activa' && r.metodoPago === 'qr' && r.estadoPago === 'pendiente'
const limiteDePago = (r: ReservaInterna) => Math.min(r.actualizadaEn + MINUTOS_PARA_PAGAR * 60_000, bolsaDe(r).cierraEn)

/** Nadie vino a recogerlo. No se guarda: se deduce de la hora, igual que en el servidor. */
const sinRecoger = (r: ReservaInterna) => r.estado === 'activa' && !esperaPago(r) && bolsaDe(r).cierraEn <= Date.now()

/** Lo que se reservó con QR y no se pagó a tiempo vuelve a la venta. */
function liberarSinPagar() {
  for (const r of estado.reservas) {
    if (!esperaPago(r) || limiteDePago(r) > Date.now()) continue
    r.estado = 'vencida'
    bolsaDe(r).disponibles += r.cantidad
  }
}

/** Igual que el servidor: en efectivo, un día después del recojo para marcar «No vino». */
const MARCAR_NO_VINO_MS = 24 * 3_600_000

function armar(r: ReservaInterna, conCliente = false): ReservaConBolsa {
  const faltaMarcar = sinRecoger(r) && r.metodoPago === 'efectivo' && r.estadoPago !== 'pagado'
  return {
    ...r,
    estado: sinRecoger(r) ? 'sin_recoger' : r.estado,
    pagarHasta: esperaPago(r) ? limiteDePago(r) : undefined,
    marcarHasta: faltaMarcar ? bolsaDe(r).cierraEn + MARCAR_NO_VINO_MS : undefined,
    responderHasta: r.estado === 'no_vino' && !r.clienteDijo ? r.actualizadaEn + 7 * 86_400_000 : undefined,
    cliente: conCliente ? datosCliente() : undefined,
    bolsa: armarBolsa(bolsaDe(r)),
  }
}

function buscar(id: string): ReservaInterna {
  const r = estado.reservas.find((x) => x.id === id)
  if (!r) throw new ErrorApi('Reserva no encontrada', 404)
  return r
}

/** La que se puede cambiar: ni entregada ni cancelada. */
function buscarActiva(id: string): ReservaInterna {
  const r = buscar(id)
  if (r.estado !== 'activa') throw new ErrorApi('Este pedido ya está cerrado', 409)
  return r
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

// -------------------------------------------------------------------- bolsas

export async function getBolsas(): Promise<BolsaConVendedor[]> {
  await espera(250)
  reabrirMuestras(estado)
  liberarSinPagar()
  return estado.bolsas.filter(enVenta).sort((a, b) => b.creadaEn - a.creadaEn).map(armarBolsa)
}

export async function getBolsa(id: string): Promise<BolsaConVendedor> {
  const b = estado.bolsas.find((x) => x.id === id)
  if (!b) throw new ErrorApi('Esta comida ya no está', 404)
  return armarBolsa(b)
}

export async function getNegocio(id: string): Promise<Vendedor> {
  const v = VENDEDOR_POR_ID.get(id)
  if (!v) throw new ErrorApi('Este negocio ya no está en Caserita', 404)
  return conConfianza(v)
}

export async function getOpiniones(vendedorId: string): Promise<Opinion[]> {
  return estado.opiniones
    .filter((o) => o.vendedorId === vendedorId)
    .map(({ estrellas, comentario, fecha, nombre }, i) => ({ id: `${vendedorId}-${i}`, autor: nombre, estrellas, comentario, fecha, nombre }))
    .reverse()
}

// ------------------------------------------------------------------ reservas

export async function getReservas(): Promise<ReservaConBolsa[]> {
  liberarSinPagar()
  return [...estado.reservas].sort((a, b) => b.creadaEn - a.creadaEn).map((r) => armar(r))
}

export async function crearReserva(
  bolsaId: string,
  metodoPago: MetodoPago,
  datos: { nombre: string; telefono: string; cantidad: number },
): Promise<ReservaConBolsa> {
  await espera(400)
  const { cantidad } = datos
  const b = estado.bolsas.find((x) => x.id === bolsaId)
  if (!b) throw new ErrorApi('Esta comida ya no está', 404)
  if (cantidad < 1 || cantidad > MAX_POR_PEDIDO) throw new ErrorApi(`En un pedido puedes llevar de 1 a ${MAX_POR_PEDIDO}`, 400)
  if (!enVenta(b)) throw new ErrorApi('Esta comida ya no está a la venta', 409)
  if (b.disponibles < cantidad) {
    throw new ErrorApi(b.disponibles > 0 ? `Solo quedan ${b.disponibles}: baja la cantidad` : 'Se agotó mientras reservabas', 409)
  }
  if (metodoPago === 'qr') {
    if (!celularDe(datos.telefono)) throw new ErrorApi('Para pagar con QR escribe tu celular de 8 números', 400)
    if (!alcanzaParaQr(b.cierraEn)) throw new ErrorApi('Falta poco para que termine el recojo: elige efectivo y paga al llegar', 409)
  }
  guardarDatosCliente(datos)

  b.disponibles -= cantidad
  const ahora = Date.now()
  const nueva: ReservaInterna = {
    id: `r${ahora.toString(36)}`,
    bolsaId,
    vendedorId: b.vendedorId,
    codigo: String(1000 + Math.floor(Math.random() * 9000)),
    estado: 'activa',
    fecha: 'Hoy',
    cantidad,
    total: b.precioNuevo * cantidad,
    metodoPago,
    estadoPago: 'pendiente',
    creadaEn: ahora,
    actualizadaEn: ahora,
  }
  estado.reservas.push(nueva)
  guardar()
  return armar(nueva)
}

/** Cuánto tarda en "pagarse" un QR de la demostración. */
const PAGO_DEMO_MS = 8_000
const qrAbiertos = new Map<string, number>()

/** Un QR que no cobra nada: si alguien lo escanea, lee justamente eso. */
export async function crearCobro(id: string): Promise<Cobro> {
  const r = buscarActiva(id)
  if (r.estadoPago === 'pagado') return { estado: 'pagado', prueba: true }
  if (!qrAbiertos.has(id)) qrAbiertos.set(id, Date.now())
  const { toDataURL } = await import('qrcode')
  const qr = await toDataURL('Ejemplo de Caserita: este QR no cobra nada.', { width: 480, margin: 2, color: { dark: '#17201A' } })
  return { estado: 'pendiente', qr, segundos: 300, prueba: true }
}

export async function getCobro(id: string): Promise<Cobro> {
  const r = buscar(id)
  if (r.estadoPago !== 'pagado' && Date.now() - (qrAbiertos.get(id) ?? Infinity) > PAGO_DEMO_MS) {
    r.metodoPago = 'qr'
    r.estadoPago = 'pagado'
    r.referenciaPago = 'EJEMPLO'
    guardar()
  }
  return r.estadoPago === 'pagado' ? { estado: 'pagado', prueba: true } : crearCobro(id)
}

export async function subirComprobante(id: string): Promise<ReservaConBolsa> {
  const r = buscarActiva(id)
  Object.assign(r, { metodoPago: 'qr', estadoPago: 'pagado', referenciaPago: 'EJEMPLO' })
  guardar()
  return armar(r)
}

export async function pagarAlRecoger(id: string): Promise<ReservaConBolsa> {
  const r = buscarActiva(id)
  if (r.estadoPago === 'pagado') throw new ErrorApi('Este pedido ya está pagado', 409)
  r.metodoPago = 'efectivo'
  r.estadoPago = 'pendiente'
  guardar()
  return armar(r)
}

function entregar(r: ReservaInterna) {
  r.estado = 'entregada'
  if (r.metodoPago === 'efectivo' && r.estadoPago !== 'pagado') {
    r.estadoPago = 'pagado'
    r.referenciaPago = 'EFECTIVO'
  }
}

export async function cancelarReservaApi(id: string): Promise<void> {
  const r = buscarActiva(id)
  if (r.estadoPago === 'pagado') throw new ErrorApi('Ya está pagado: este pedido no se puede cancelar', 409)
  r.estado = 'cancelada'
  r.canceladaPor = 'vecino'
  bolsaDe(r).disponibles += r.cantidad
  guardar()
}

export async function calificarApi(id: string, estrellas: number, comentario: string): Promise<ReservaConBolsa> {
  const r = buscar(id)
  if (r.estado !== 'entregada') throw new ErrorApi('Podrás calificar cuando recojas tu pedido', 409)
  if (!(estrellas >= 1 && estrellas <= 5)) throw new ErrorApi('Elige de 1 a 5 estrellas', 400)
  r.calificacion = { estrellas, comentario }
  estado.opiniones = estado.opiniones.filter((o) => o.reservaId !== id)
  estado.opiniones.push({
    reservaId: id,
    vendedorId: r.vendedorId,
    estrellas,
    comentario,
    fecha: 'Hoy',
    nombre: datosCliente().nombre.split(' ')[0] || 'Vecino',
  })
  guardar()
  return armar(r)
}

// ------------------------------------------------------------------- usuario

/** En la práctica los datos duran mientras la app está abierta. */
let persona: DatosPersona | null = null

export async function getUsuario(): Promise<Usuario> {
  const validas = estado.reservas.filter((r) => r.estado === 'entregada' || (r.estado === 'activa' && !sinRecoger(r)))
  const sumar = (cuanto: (r: ReservaInterna) => number) => validas.reduce((s, r) => s + cuanto(r), 0)
  const comidas = sumar((r) => r.cantidad)
  return {
    id: 'local',
    ...datosCliente(),
    nombres: persona?.nombres ?? datosCliente().nombre,
    apellidos: persona?.apellidos ?? '',
    nacimiento: persona?.nacimiento ?? '',
    completo: persona !== null,
    contrasena: 'no',
    ciudad: 'Santa Cruz de la Sierra',
    comidasRescatadas: comidas,
    comidasEsteMes: comidas,
    kgCO2Evitado: Math.round(sumar((r) => bolsaDe(r).kgCO2 * r.cantidad) * 10) / 10,
    bsAhorrados: sumar((r) => (bolsaDe(r).precioViejo - bolsaDe(r).precioNuevo) * r.cantidad),
  }
}

export async function actualizarUsuario(datos: { nombre: string; telefono: string }): Promise<Usuario> {
  guardarDatosCliente(datos)
  return getUsuario()
}

export async function actualizarPersona(datos: DatosPersona): Promise<Usuario> {
  persona = datos
  return actualizarUsuario({ nombre: `${datos.nombres} ${datos.apellidos}`, telefono: datos.telefono })
}

// --------------------------------------------------------- panel del negocio

export async function entrarVendedor(pin: string): Promise<SesionVendedor> {
  await espera(300)
  const id = PIN_DEMO.get(pin.trim())
  if (!id) throw new ErrorApi('Ese código no corresponde a ningún negocio', 401)
  const { nombre, tipo, direccion } = VENDEDOR_POR_ID.get(id)!
  estado.vendedorActual = id
  guardar()
  return { token: `demo.${id}`, vendedor: { id, nombre, tipo, direccion } }
}

function vendedorActual(): string {
  if (!estado.vendedorActual) throw new ErrorApi('Entra con el código de tu negocio', 401)
  return estado.vendedorActual
}

const pedidosDe = (b: BolsaInterna) => estado.reservas.filter((r) => r.bolsaId === b.id && (r.estado === 'activa' || r.estado === 'entregada'))

const armarPublicacion = (b: BolsaInterna): Publicacion => ({
  id: b.id,
  categoria: b.categoria,
  cantidad: b.cantidad,
  precio: b.precioNuevo,
  precioNormal: b.precioViejo > b.precioNuevo ? b.precioViejo : undefined,
  horario: `${b.recojoInicio}-${b.recojoFin}`,
  vendidas: pedidosDe(b).reduce((s, r) => s + r.cantidad, 0),
  vendido: pedidosDe(b).reduce((s, r) => s + r.total, 0),
  disponibles: b.disponibles,
  titulo: b.titulo,
  descripcion: b.descripcion,
  imagen: b.imagen,
  estado: b.quitada ? 'quitada' : b.cierraEn <= Date.now() ? 'cerrada' : b.disponibles > 0 ? 'activa' : 'agotada',
})

const esDeHoy = (b: BolsaInterna) => b.creadaEn >= inicioDelDia(Date.now()) || b.cierraEn > Date.now()

const publicacionesDe = (vid: string, cuales: (b: BolsaInterna) => boolean) =>
  estado.bolsas
    .filter((b) => b.vendedorId === vid && cuales(b))
    .sort((a, b) => b.creadaEn - a.creadaEn)
    .map(armarPublicacion)

export async function getPublicaciones(): Promise<Publicacion[]> {
  return publicacionesDe(vendedorActual(), esDeHoy)
}

export async function getPublicacionesDeAntes(): Promise<Publicacion[]> {
  const vid = vendedorActual()
  return [...publicacionesDe(vid, (b) => !esDeHoy(b)), ...(DE_OTROS_DIAS[vid] ?? [])].slice(0, 40)
}

export async function cambiarPublicacion(id: string, cambio: CambioPublicacion): Promise<Publicacion> {
  const { sumar = 0, aLaVenta, precio, horario } = cambio
  const vid = vendedorActual()
  const b = estado.bolsas.find((x) => x.id === id && x.vendedorId === vid)
  if (!b) throw new ErrorApi('Publicación no encontrada', 404)
  if (b.cierraEn <= Date.now()) throw new ErrorApi('Su horario ya terminó. Ponlo a la venta de nuevo', 409)
  if (b.disponibles + sumar < 0 || b.cantidad + sumar < 1 || b.cantidad + sumar > 200) {
    throw new ErrorApi('No se pudo cambiar. Revisa cuántos te quedan', 409)
  }
  const precioNormal = cambio.precioNormal ?? precio
  if (precio !== undefined) {
    if (!precioValido(precio)) throw new ErrorApi(ERROR_PRECIO, 400)
    if (precioNormal !== precio && !precioNormalValido(precioNormal!, precio)) throw new ErrorApi(ERROR_PRECIO_NORMAL, 400)
  }
  const recojo = horario === undefined ? null : leerHorario(horario)
  if (horario !== undefined && !recojo) throw new ErrorApi(ERROR_HORARIO, 400)
  if (recojo && estado.reservas.some((r) => r.bolsaId === id && r.estado === 'activa')) {
    throw new ErrorApi('Ya tienes pedidos con esta hora. Para no confundir a tus clientes, la hora queda como está', 409)
  }
  b.cantidad += sumar
  b.disponibles += sumar
  if (aLaVenta !== undefined) b.quitada = !aLaVenta
  if (precio !== undefined) {
    b.precioNuevo = precio
    b.precioViejo = precioNormal!
  }
  if (recojo) Object.assign(b, recojo)
  guardar()
  return armarPublicacion(b)
}

export async function crearPublicacion(datos: NuevaPublicacion): Promise<Publicacion> {
  const vid = vendedorActual()
  await espera(400)
  const { categoria, cantidad, precio, precioNormal = precio, horario, titulo, descripcion, imagen } = datos
  const plantilla = PLANTILLA_POR_CATEGORIA[categoria as Categoria]
  if (!plantilla) throw new ErrorApi('Categoría desconocida', 400)
  if (!Number.isFinite(cantidad) || cantidad < 1) throw new ErrorApi('Cantidad inválida', 400)
  if (!precioValido(precio)) throw new ErrorApi(ERROR_PRECIO, 400)
  if (precioNormal !== precio && !precioNormalValido(precioNormal, precio)) throw new ErrorApi(ERROR_PRECIO_NORMAL, 400)
  const recojo = leerHorario(horario)
  if (!recojo) throw new ErrorApi(ERROR_HORARIO, 400)
  const marca = Date.now()
  const b: BolsaInterna = {
    id: `b-${marca}`,
    vendedorId: vid,
    titulo: titulo?.trim() || plantilla.titulo,
    descripcion: descripcion?.trim() || plantilla.descripcion,
    categoria,
    precioViejo: precioNormal,
    precioNuevo: precio,
    ...recojo,
    cantidad,
    disponibles: cantidad,
    imagen: imagen || plantilla.imagen,
    kgComida: plantilla.kgComida,
    kgCO2: plantilla.kgCO2,
    creadaEn: marca,
  }
  estado.bolsas.unshift(b)
  guardar()
  return armarPublicacion(b)
}

export async function getPedidosVendedor(): Promise<ReservaConBolsa[]> {
  const vid = vendedorActual()
  liberarSinPagar()
  return estado.reservas
    .filter((r) => r.vendedorId === vid && r.estado !== 'vencida')
    .sort((a, b) => b.creadaEn - a.creadaEn)
    .map((r) => armar(r, true))
}

function pedidoDelNegocio(id: string): ReservaInterna {
  const vid = vendedorActual()
  const r = buscarActiva(id)
  if (r.vendedorId !== vid) throw new ErrorApi('Pedido no encontrado', 404)
  return r
}

export async function rechazarPedido(id: string): Promise<ReservaConBolsa> {
  const r = pedidoDelNegocio(id)
  r.estado = 'cancelada'
  r.canceladaPor = 'casera'
  if (r.metodoPago === 'qr' && r.estadoPago === 'pagado') r.devolucion = { monto: r.total, hecha: false }
  bolsaDe(r).quitada = true
  guardar()
  return armar(r, true)
}

export async function noVinoPedido(id: string): Promise<ReservaConBolsa> {
  const r = pedidoDelNegocio(id)
  if (!sinRecoger(r) || r.metodoPago !== 'efectivo') throw new ErrorApi('Todavía es su horario de recojo: espera a que termine', 409)
  r.estado = 'no_vino'
  r.actualizadaEn = Date.now()
  guardar()
  return armar(r, true)
}

export async function responderRecogio(id: string, si: boolean): Promise<ReservaConBolsa> {
  const r = buscar(id)
  if (r.estado !== 'no_vino' || r.clienteDijo) throw new ErrorApi('Este pedido ya no se puede cambiar', 409)
  r.clienteDijo = si ? 'si' : 'no'
  if (si) {
    r.estado = 'entregada'
    r.estadoPago = 'pagado'
  }
  guardar()
  return armar(r)
}

export async function getMiCuenta(): Promise<MiCuenta> {
  const vid = vendedorActual()
  const pagados = estado.reservas.filter(
    (r) => r.vendedorId === vid && r.estadoPago === 'pagado' && (r.estado === 'entregada' || sinRecoger(r)),
  )
  const suma = (metodo: MetodoPago) => pagados.reduce((s, r) => s + (r.metodoPago === metodo ? r.total : 0), 0)
  const [ventasQr, ventasEfectivo] = [suma('qr'), suma('efectivo')]
  return {
    comisionPct: COMISION_PCT,
    ventasQr,
    ventasEfectivo,
    netoCentavos: ventasQr * (100 - COMISION_PCT) - ventasEfectivo * COMISION_PCT,
  }
}

export async function entregarPedido(id: string, enEfectivo?: boolean): Promise<ReservaConBolsa> {
  const r = pedidoDelNegocio(id)
  if (r.metodoPago === 'qr' && r.estadoPago !== 'pagado') {
    if (enEfectivo) r.metodoPago = 'efectivo'
    else r.estadoPago = 'verificando'
  }
  entregar(r)
  guardar()
  return armar(r, true)
}
