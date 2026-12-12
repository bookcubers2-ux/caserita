import { useSyncExternalStore } from 'react'
import type { Vendedor } from '../types'
import { guardar, leer } from './almacen'

/** Los negocios que el vecino marcó con el corazón. Viven en su celular, sin cuenta. */
export type Favorito = Pick<Vendedor, 'id' | 'nombre' | 'tipo' | 'direccion'>

const CLAVE = 'favoritos'
let lista: Favorito[] = leer<Favorito[]>(CLAVE, [])
const oyentes = new Set<() => void>()

const escuchar = (avisar: () => void) => {
  oyentes.add(avisar)
  return () => void oyentes.delete(avisar)
}

export const useFavoritos = () => useSyncExternalStore(escuchar, () => lista)

export const esFavorito = (favoritos: Favorito[], id: string) => favoritos.some((f) => f.id === id)

/** Lo agrega o lo saca. Devuelve si quedó como favorito. */
export function alternarFavorito({ id, nombre, tipo, direccion }: Favorito): boolean {
  const estaba = esFavorito(lista, id)
  lista = estaba ? lista.filter((f) => f.id !== id) : [{ id, nombre, tipo, direccion }, ...lista]
  guardar(CLAVE, lista)
  oyentes.forEach((avisar) => avisar())
  return !estaba
}
