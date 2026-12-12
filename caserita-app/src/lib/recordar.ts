import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/** Dura mientras la app siga abierta: al recargar, todo empieza limpio. */
const memoria = new Map<string, unknown>()

/** Como useState, pero al volver a la pantalla sigue como la dejaste. */
export function useRecordado<T>(clave: string, inicial: T) {
  const [valor, setValor] = useState<T>(() => (memoria.has(clave) ? (memoria.get(clave) as T) : inicial))
  useEffect(() => {
    memoria.set(clave, valor)
  }, [clave, valor])
  return [valor, setValor] as const
}

/** Un carrusel que, al volver, queda en la misma tarjeta. */
export function useScrollLateral<T extends HTMLElement>(clave: string) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const caja = ref.current
    if (!caja) return
    caja.scrollLeft = (memoria.get(clave) as number | undefined) ?? 0
    const anotar = () => memoria.set(clave, caja.scrollLeft)
    caja.addEventListener('scroll', anotar, { passive: true })
    return () => caja.removeEventListener('scroll', anotar)
  }, [clave])
  return ref
}
