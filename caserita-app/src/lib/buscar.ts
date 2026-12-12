import { CATEGORIA } from '../data/seed'
import type { BolsaConVendedor } from '../types'

/** Sin tildes, sin eñes y en minúsculas: "Salteña" y "saltena" son lo mismo. */
const simple = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** "empanadas" encuentra "empanada", y "panes" encuentra "pan". */
const raiz = (palabra: string) => (palabra.length > 3 ? palabra.replace(/(es|s)$/, '') : palabra)

const palabrasDe = (texto: string) => simple(texto).split(/[^a-z0-9]+/).filter(Boolean)

/** ¿Este producto es lo que busca? Cada palabra tiene que ser el comienzo de alguna de las suyas. */
export function coincide(b: BolsaConVendedor, busqueda: string): boolean {
  const buscadas = palabrasDe(busqueda).map(raiz)
  if (buscadas.length === 0) return true
  const suyas = palabrasDe(
    [
      b.titulo, b.sorpresa ? 'sorpresa' : b.descripcion, b.vendedor.nombre, b.vendedor.tipo, b.vendedor.direccion,
      b.categoria, CATEGORIA[b.categoria].palabras,
    ].join(' '),
  )
  return buscadas.every((p) => suyas.some((s) => s.startsWith(p)))
}

export const contiene = (texto: string, busqueda: string) => simple(texto).includes(simple(busqueda.trim()))
