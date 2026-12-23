import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Clock, MapPin } from 'lucide-react'
import type { BolsaConVendedor } from '../types'
import { REFRESCO_MS, useSondeo, useStore } from '../store'
import { useLugar } from '../lugar'
import { textoDistancia } from '../lib/geo'
import { agotado, apuro, cuandoRecoge, textoQuedan } from '../lib/producto'
import { plural } from '../lib/texto'
import { useAhora } from '../lib/useAhora'
import { useEsEscritorio } from '../lib/useMedia'
import { useTitulo } from '../lib/useTitulo'
import Foto from '../components/Foto'
import SinBolsas from '../components/SinBolsas'
import { Descuento, Enlace, PrecioAntes, Skeleton } from '../components/ui'

/** El motor del mapa pesa: llega aparte, y mientras tanto ya se ven las tarjetas. */
const MapaReal = lazy(() => import('../components/MapaReal'))
const Papel = <div className="size-full bg-[#FBF5EA]" />

/** Lo que mide la fila de tarjetas del teléfono, con su margen: el mapa acomoda sus pines por encima. */
const ALTO_TARJETAS = 148

/** Un producto, chico, para acompañar al mapa. */
function Tarjeta({ bolsa, km, aproximada, ahora, activa, className = '' }: { bolsa: BolsaConVendedor; km: number | null; aproximada: boolean; ahora: number; activa: boolean; className?: string }) {
  const falta = apuro(bolsa, ahora)
  return (
    <Enlace
      to={`/bolsa/${bolsa.id}`}
      data-bolsa={bolsa.id}
      className={`tap flex gap-3 rounded-3xl border bg-card p-3 shadow-lift transition-colors ${activa ? 'border-brand' : 'border-border'} ${className}`}
    >
      <div className="relative shrink-0">
        <Foto src={bolsa.imagen} alt="" className={`size-24 rounded-2xl object-cover ${agotado(bolsa) ? 'grayscale' : ''}`} />
        <Descuento bolsa={bolsa} className="absolute left-1.5 top-1.5 !px-1.5 !py-0.5 !text-xs" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div>
          <p className="truncate text-base font-bold text-ink">{bolsa.titulo}</p>
          <p className="truncate text-sm text-muted-foreground">
            {km !== null && <b className="font-semibold text-ubicacion">{textoDistancia(km, aproximada).replace(/^a/, 'A')} · </b>}
            {bolsa.vendedor.nombre}
          </p>
          <p className={`flex items-center gap-1 truncate text-sm ${falta ? 'font-bold text-ambar-ink' : 'text-muted-foreground'}`}>
            <Clock className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{falta ?? cuandoRecoge(bolsa, ahora)}</span>
          </p>
        </div>
        {/* En celulares de 360 px no entra todo en una línea: el precio nunca se parte y «quedan» baja. */}
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="whitespace-nowrap text-lg font-extrabold text-brand">Bs {bolsa.precioNuevo}</span>
          <PrecioAntes bolsa={bolsa} className="text-sm" />
          <span className="ml-auto shrink-0 text-xs font-semibold text-muted-foreground">{textoQuedan(bolsa)}</span>
        </p>
      </div>
    </Enlace>
  )
}

export default function Mapa() {
  const { bolsas, cargando } = useStore()
  const { lugar, distanciaA, abrirSelector } = useLugar()
  const ahora = useAhora()
  const esEscritorio = useEsEscritorio()
  const [elegida, setElegida] = useState<string | undefined>()
  const fila = useRef<HTMLDivElement>(null)
  /** true mientras la fila se mueve porque se tocó un pin: ese movimiento no cambia la elección. */
  const llevando = useRef(false)

  useTitulo('Mapa · Caserita', 'Mira en el mapa de Santa Cruz qué negocios tienen hoy comida con descuento cerca de ti.')
  useSondeo(true, REFRESCO_MS)

  // Lo más cerca primero; sin ubicación, lo que cierra antes. Lo agotado, al final.
  const lista = useMemo(
    () =>
      bolsas
        .map((b) => ({ b, km: distanciaA(b.vendedor) }))
        .sort((x, y) => Number(agotado(x.b)) - Number(agotado(y.b)) || (x.km ?? 0) - (y.km ?? 0) || x.b.cierraEn - y.b.cierraEn),
    [bolsas, distanciaA],
  )
  // La elegida puede haber cerrado mientras se miraba el mapa.
  const actual = lista.find(({ b }) => b.id === elegida) ?? lista[0]
  const negocioId = actual?.b.vendedorId

  const llevarA = (id: string) => {
    const tarjeta = fila.current?.querySelector<HTMLElement>(`[data-bolsa="${id}"]`)
    if (!tarjeta) return
    llevando.current = true
    tarjeta.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    window.setTimeout(() => (llevando.current = false), 600)
  }

  const alTocarPin = (vendedorId: string) => {
    const primera = lista.find(({ b }) => b.vendedorId === vendedorId)
    if (!primera) return
    setElegida(primera.b.id)
    llevarA(primera.b.id)
  }

  // Al deslizar las tarjetas del teléfono, la que queda al centro es la elegida.
  useEffect(() => {
    const caja = fila.current
    if (!caja || esEscritorio) return
    let espera = 0
    const alDeslizar = () => {
      window.clearTimeout(espera)
      espera = window.setTimeout(() => {
        if (llevando.current) return
        const centro = caja.getBoundingClientRect().left + caja.clientWidth / 2
        let mejor: { id: string; lejos: number } | null = null
        for (const t of caja.querySelectorAll<HTMLElement>('[data-bolsa]')) {
          const r = t.getBoundingClientRect()
          const lejos = Math.abs(r.left + r.width / 2 - centro)
          if (!mejor || lejos < mejor.lejos) mejor = { id: t.dataset.bolsa!, lejos }
        }
        if (mejor) setElegida(mejor.id)
      }, 90)
    }
    caja.addEventListener('scroll', alDeslizar, { passive: true })
    return () => {
      window.clearTimeout(espera)
      caja.removeEventListener('scroll', alDeslizar)
    }
  }, [esEscritorio, lista.length])

  const negocios = new Set(bolsas.map((b) => b.vendedorId)).size
  const vacio = !cargando && bolsas.length === 0

  const pildora = (
    <button
      type="button"
      onClick={abrirSelector}
      className="tap flex h-11 max-w-full items-center gap-1.5 rounded-full bg-card px-4 text-sm font-bold text-ink shadow-lift"
    >
      <MapPin className="size-4 shrink-0 text-ubicacion" aria-hidden />
      <span className="truncate">{lugar ? lugar.nombre : 'Elige dónde recoger'}</span>
      <ChevronDown className="size-4 shrink-0" aria-hidden />
    </button>
  )

  if (vacio) {
    return (
      <div className="pagina space-y-5 pb-8 pt-5">
        <h1 className="text-3xl font-extrabold text-ink">Mapa</h1>
        <SinBolsas />
      </div>
    )
  }

  // Se monta UNA sola versión: esconder la otra con CSS crearía un segundo mapa bajando imágenes.
  if (esEscritorio) {
    return (
      <div className="alto-pantalla flex overflow-hidden">
        <div className="flex w-[26rem] shrink-0 flex-col border-r border-border">
          <div className="px-6 pb-3 pt-6">
            <h1 className="text-2xl font-extrabold text-ink">Mapa</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {cargando && bolsas.length === 0 ? 'Buscando qué hay hoy…' : `${plural(negocios, 'negocio tiene', 'negocios tienen')} comida hoy. Toca un pin o elige de la lista.`}
            </p>
          </div>
          <div ref={fila} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-6">
            {cargando && bolsas.length === 0 && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[7.5rem] rounded-3xl" />)}
            {lista.map(({ b, km }) => (
              <div key={b.id} onMouseEnter={() => setElegida(b.id)}>
                <Tarjeta bolsa={b} km={km} aproximada={!lugar?.exacto} ahora={ahora} activa={b.id === actual?.b.id} className="!shadow-suave" />
              </div>
            ))}
          </div>
        </div>
        <div className="relative min-w-0 flex-1">
          <Suspense fallback={Papel}>
            <MapaReal bolsas={bolsas} negocioId={negocioId} onNegocio={alTocarPin} className="size-full" />
          </Suspense>
        </div>
      </div>
    )
  }

  return (
    <div className="alto-pantalla relative overflow-hidden">
      <h1 className="sr-only">Mapa</h1>
      <Suspense fallback={Papel}>
        <MapaReal bolsas={bolsas} negocioId={negocioId} onNegocio={alTocarPin} className="size-full" abajo={ALTO_TARJETAS} />
      </Suspense>
      <div className="pointer-events-none absolute inset-x-0 top-3 z-[600] flex justify-center px-4 [&>*]:pointer-events-auto">{pildora}</div>

      <div
        ref={fila}
        aria-label="Comida de hoy"
        className="carrusel absolute inset-x-0 bottom-0 z-[600] px-4 pb-4 pt-2 [&>*]:snap-center"
      >
        {cargando && bolsas.length === 0 && <Skeleton className="h-[7.5rem] w-[85vw] max-w-sm rounded-3xl" />}
        {lista.map(({ b, km }) => (
          <Tarjeta key={b.id} bolsa={b} km={km} aproximada={!lugar?.exacto} ahora={ahora} activa={b.id === actual?.b.id} className="w-[85vw] max-w-sm" />
        ))}
      </div>
    </div>
  )
}
