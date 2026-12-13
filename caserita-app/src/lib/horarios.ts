/**
 * Horarios de recojo. Los usan la app, el servidor y el modo demo, para que
 * "ya cerró" signifique lo mismo en los tres.
 *
 * Caserita vende comida del día: cada publicación tiene una sola ventana de
 * recojo, la de hoy. Cuando termina deja de venderse; lo que sobró no pasa a mañana.
 */

const MINUTO = 60_000
const DIA = 86_400_000
/** Bolivia está todo el año en UTC−4: no hay cambio de hora que considerar. */
const DESFASE = 4 * 60 * MINUTO

/** Cuánto espera el pago un pedido con QR antes de que la comida vuelva a la venta. */
export const MINUTOS_PARA_PAGAR = 15

/** Con menos tiempo que esto solo se acepta efectivo: alguien podría pagar el QR y no llegar a recoger. */
const MINUTOS_MINIMOS_QR = 30

/** Si dura más que esto, lo normal es que la hora esté mal escrita (6:00 en vez de 18:00). */
const VENTANA_MAXIMA_MIN = 12 * 60

export const ERROR_HORARIO = 'Revisa el horario de recojo: tiene que ser de hoy y no haber terminado'

export interface Recojo {
  recojoInicio: string
  recojoFin: string
  /** Momento exacto en que termina. */
  cierraEn: number
}

function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** "22:00" a "01:00" son 180 minutos: los puestos de noche cierran pasada la medianoche. */
const duracionMin = (inicio: string, fin: string) => (aMinutos(fin) - aMinutos(inicio) + 1440) % 1440

const abreEn = (r: Recojo) => r.cierraEn - duracionMin(r.recojoInicio, r.recojoFin) * MINUTO

/** ¿Ya se puede ir a recoger? */
export const yaAbrio = (r: Recojo, ahora = Date.now()) => abreEn(r) <= ahora

/** La medianoche con la que empezó ese día en Bolivia. */
export const inicioDelDia = (ms: number) => Math.floor((ms - DESFASE) / DIA) * DIA + DESFASE

/** La próxima vez que el reloj marque esa hora. */
export function proximaVez(hhmm: string, ahora = Date.now()): number {
  const hoy = inicioDelDia(ahora) + aMinutos(hhmm) * MINUTO
  return hoy > ahora ? hoy : hoy + DIA
}

/** La hora de Bolivia, por ejemplo "18:20". */
export const horaCorta = (ms: number) => new Date(ms - DESFASE).toISOString().slice(11, 16)

/** Lee "18:00-19:30". Devuelve null si está mal escrito, dura más de 12 horas o ya no puede ser de hoy. */
export function leerHorario(texto: string, ahora = Date.now()): Recojo | null {
  const partes = /^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/.exec(texto.trim())
  if (!partes) return null
  const [recojoInicio, recojoFin] = [partes[1].padStart(5, '0'), partes[2].padStart(5, '0')]
  if (![recojoInicio, recojoFin].every((h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h))) return null
  const dura = duracionMin(recojoInicio, recojoFin)
  if (dura === 0 || dura > VENTANA_MAXIMA_MIN) return null
  const recojo = { recojoInicio, recojoFin, cierraEn: proximaVez(recojoFin, ahora) }
  // Si recién abriría otro día, la ventana de hoy ya pasó.
  return abreEn(recojo) < inicioDelDia(ahora) + DIA ? recojo : null
}

/** Hasta qué hora se puede recoger, en tres opciones para tocar: dentro de una, dos o tres horas, en horas redondas. */
export function finesSugeridos(ahora = Date.now()): string[] {
  const siguiente = Math.ceil(ahora / (30 * MINUTO)) * 30 * MINUTO
  return [1, 2, 3].map((horas) => horaCorta(siguiente + horas * 60 * MINUTO))
}

/** Lo que se propone al publicar: se puede recoger desde ya y por unas dos horas. */
export function horarioSugerido(ahora = Date.now()): { inicio: string; fin: string } {
  return { inicio: horaCorta(Math.floor(ahora / (30 * MINUTO)) * 30 * MINUTO), fin: finesSugeridos(ahora)[1] }
}

/** Cuándo se recoge, en palabras: "Hoy 18:00–19:00". */
export function etiquetaRecojo(r: Recojo, ahora = Date.now()): string {
  const abre = abreEn(r)
  const abierta = abre <= ahora && ahora < r.cierraEn
  const dias = abierta ? 0 : Math.round((inicioDelDia(abre) - inicioDelDia(ahora)) / DIA)
  const dia =
    dias === 0 ? 'Hoy'
    : dias === 1 ? 'Mañana'
    : dias === -1 ? 'Ayer'
    : new Date(abre).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', day: 'numeric', month: 'short' })
  return `${dia} ${r.recojoInicio}–${r.recojoFin}`
}

/** Minutos que quedan para recoger (0 si ya terminó). */
export const minutosParaCerrar = (cierraEn: number, ahora = Date.now()) => Math.max(0, Math.ceil((cierraEn - ahora) / MINUTO))

export const alcanzaParaQr = (cierraEn: number, ahora = Date.now()) => cierraEn - ahora >= MINUTOS_MINIMOS_QR * MINUTO
