import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import type { Opinion } from '../types'
import { getOpiniones } from '../services/api'
import { TARJETA } from './estilos'

/** Lo que dijeron otros vecinos de un negocio. `cuantas` limita la lista en la ficha del producto. */
export default function Opiniones({ vendedorId, cuantas }: { vendedorId: string; cuantas?: number }) {
  const [opiniones, setOpiniones] = useState<Opinion[] | null>(null)

  useEffect(() => {
    let vivo = true
    getOpiniones(vendedorId).then(
      (o) => vivo && setOpiniones(o),
      () => vivo && setOpiniones([]), // sin señal: la ficha sirve igual sin opiniones
    )
    return () => {
      vivo = false
    }
  }, [vendedorId])

  if (opiniones === null) return <p className="text-sm text-muted-foreground">Cargando opiniones…</p>
  if (opiniones.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía nadie lo calificó. Puedes ser el primero cuando recojas tu pedido.</p>
  }

  return (
    <ul className={`divide-y divide-border ${TARJETA}`}>
      {opiniones.slice(0, cuantas).map((o, i) => (
        <li key={i} className="px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-base font-semibold text-ink">{o.nombre}</span>
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-ink">
              <Star className="size-4 fill-ambar text-ambar" aria-hidden /> {o.estrellas}
              <span className="sr-only"> de 5 estrellas</span>
              <span className="font-normal text-muted-foreground"> · {o.fecha}</span>
            </span>
          </div>
          {o.comentario && <p className="mt-1 text-sm text-muted-foreground">{o.comentario}</p>}
        </li>
      ))}
    </ul>
  )
}
