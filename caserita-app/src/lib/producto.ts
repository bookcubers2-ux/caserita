import type { BolsaConVendedor, Vendedor } from '../types'
import { etiquetaRecojo, minutosParaCerrar, yaAbrio } from './horarios'
import { plural } from './texto'

type Producto = Pick<BolsaConVendedor, 'disponibles' | 'cierraEn' | 'recojoInicio' | 'recojoFin' | 'enVenta'>

export const agotado = (b: Producto) => b.disponibles <= 0

/** Ya no se puede reservar: terminó su horario o el negocio lo quitó. */
export const cerrado = (b: Producto, ahora = Date.now()) => !b.enVenta || b.cierraEn <= ahora

/** Cuántos quedan, dicho corto. Sin "quedan": esa palabra ya la usa el tiempo que falta. */
export function textoQuedan(b: Producto): string {
  if (agotado(b)) return 'Agotado por hoy'
  return b.disponibles === 1 ? '1 disponible' : `${b.disponibles} disponibles`
}

/** Cuándo se recoge: "Recoge ahora, hasta las 19:00" o "Recoge hoy 18:00–19:00". */
export function textoRecojo(b: Producto, ahora = Date.now()): string {
  if (b.cierraEn <= ahora) return `Terminó a las ${b.recojoFin}`
  return yaAbrio(b, ahora) ? `Recoge ahora, hasta las ${b.recojoFin}` : `Recoge ${etiquetaRecojo(b, ahora).toLowerCase()}`
}

/** Lo mismo en dos palabras, para que entre en el celular más angosto: "Hasta las 19:00" u "Hoy 18:00–19:00". */
export function cuandoRecoge(b: Producto, ahora = Date.now()): string {
  if (b.cierraEn <= ahora) return textoRecojo(b, ahora)
  return yaAbrio(b, ahora) ? `Hasta las ${b.recojoFin}` : etiquetaRecojo(b, ahora)
}

/** Cuando falta menos de una hora para que cierre: "Termina en 40 min". */
export function apuro(b: Producto, ahora = Date.now()): string | null {
  const minutos = minutosParaCerrar(b.cierraEn, ahora)
  return minutos > 0 && minutos < 60 && yaAbrio(b, ahora) ? `Termina en ${minutos} min` : null
}

/** Por qué confiar en este negocio, con lo que de verdad se sabe de él. */
export function confianza(v: Pick<Vendedor, 'rating' | 'opiniones' | 'entregados'>): string {
  if (v.rating && v.opiniones) return plural(v.opiniones, 'opinión', 'opiniones')
  return v.entregados ? plural(v.entregados, 'pedido entregado', 'pedidos entregados') : 'Nuevo en Caserita'
}

/** Lo que lleva un pedido: "3 × Bolsa de pan". */
export const queLleva = (cantidad: number, titulo: string) => (cantidad > 1 ? `${cantidad} × ${titulo}` : titulo)

export const comoLlegar = (v: Pick<Vendedor, 'lat' | 'lng'>) => `https://www.google.com/maps/dir/?api=1&destination=${v.lat},${v.lng}`
