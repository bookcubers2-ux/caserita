import { useSyncExternalStore } from 'react'
import { guardar, leer } from './almacen'

/** De quién no quiere ver más opiniones: a quien reportó. Vive en su celular. */
const CLAVE = 'autores-ocultos'
let autores: string[] = leer<string[]>(CLAVE, [])
const oyentes = new Set<() => void>()

const escuchar = (o: () => void) => {
  oyentes.add(o)
  return () => void oyentes.delete(o)
}

export const useAutoresOcultos = () => useSyncExternalStore(escuchar, () => autores)

export function ocultarAutor(autor: string) {
  autores = [...new Set([autor, ...autores])].slice(0, 200)
  guardar(CLAVE, autores)
  oyentes.forEach((o) => o())
}
