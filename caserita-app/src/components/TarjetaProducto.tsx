import { Clock } from 'lucide-react'
import type { BolsaConVendedor } from '../types'
import { textoDistancia } from '../lib/geo'
import { esTarjetaTocada, tocarTarjeta } from '../lib/navegar'
import { agotado, apuro, cuandoRecoge, textoQuedan } from '../lib/producto'
import { useLugar } from '../lugar'
import Corazon from './Corazon'
import Foto from './Foto'
import { Confianza, Descuento, Enlace, PrecioAntes } from './ui'

/**
 * Un producto en el inicio. Primero qué es y cuánto cuesta; después de quién y a qué distancia.
 * `donde` es la fila en la que está: el mismo producto puede salir en dos. En la página de su
 * negocio no se repiten el nombre, las estrellas ni el corazón: ya están arriba.
 */
export default function TarjetaProducto({
  bolsa,
  donde,
  ahora,
  className = '',
}: {
  bolsa: BolsaConVendedor
  donde: string
  ahora: number
  className?: string
}) {
  const { lugar, distanciaA } = useLugar()
  const km = distanciaA(bolsa.vendedor)
  const sinStock = agotado(bolsa)
  const falta = apuro(bolsa, ahora)
  const clave = `${donde}:${bolsa.id}`
  const tocada = esTarjetaTocada(clave)
  const enSuNegocio = donde === 'negocio'

  return (
    <article className={`relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-suave ${className}`}>
      <Enlace
        to={`/bolsa/${bolsa.id}`}
        onClick={(e) => tocarTarjeta(clave, e.currentTarget.querySelector('img'))}
        className="tap flex flex-1 flex-col transition-transform active:scale-[0.985]"
      >
        <div className="relative">
          <Foto
            src={bolsa.imagen}
            alt=""
            viva={tocada}
            style={tocada ? { viewTransitionName: 'foto' } : undefined}
            className={`aspect-[16/10] w-full object-cover ${sinStock ? 'grayscale' : ''}`}
          />
          <Descuento bolsa={bolsa} className="absolute left-3 top-3" />
          <span
            className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs font-bold ${
              sinStock ? 'bg-ink/85 text-background' : bolsa.disponibles <= 2 ? 'bg-ambar text-ink' : 'bg-card/95 text-ink'
            }`}
          >
            {textoQuedan(bolsa)}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink">{bolsa.titulo}</h3>
          {!enSuNegocio && (
            <p className="truncate text-sm text-muted-foreground">
              {bolsa.vendedor.nombre}
              {km !== null && <b className="font-semibold text-ubicacion"> · {textoDistancia(km, !lugar?.exacto)}</b>}
            </p>
          )}
          <p className={`flex items-center gap-1.5 text-sm ${falta ? 'font-bold text-ambar-ink' : 'font-medium text-ink'}`}>
            <Clock className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{falta ?? cuandoRecoge(bolsa, ahora)}</span>
          </p>
          <div className="mt-auto flex items-end justify-between gap-3 pt-1">
            <p className="flex items-baseline gap-2">
              <span className="whitespace-nowrap text-xl font-extrabold text-brand">Bs {bolsa.precioNuevo}</span>
              <PrecioAntes bolsa={bolsa} className="text-sm" />
            </p>
            {!enSuNegocio && <Confianza vendedor={bolsa.vendedor} corto />}
          </div>
        </div>
      </Enlace>
      {!enSuNegocio && <Corazon vendedor={bolsa.vendedor} className="absolute right-2 top-2" />}
    </article>
  )
}
