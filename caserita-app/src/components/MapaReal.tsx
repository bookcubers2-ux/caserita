import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { LngLatBounds, Map as Motor, Marker, setWorkerUrl } from 'maplibre-gl'
import trabajador from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import type { BolsaConVendedor, Vendedor } from '../types'
import { CENTRO_SCZ } from '../data/seed'
import { ESTILO, ESTILO_RESPALDO } from '../lib/estiloMapa'
import { distanciaKm } from '../lib/geo'
import { useLugar } from '../lugar'
import { useStore } from '../store'
import Foto from './Foto'

setWorkerUrl(trabajador)

/**
 * Mapa de Santa Cruz con un pin por negocio: la foto de su comida y su precio más bajo de hoy.
 * Lo dibuja la tarjeta gráfica del celular, así que se mueve y se acerca sin saltos. El punto
 * azul solo aparece si el celular dijo dónde está el vecino: nunca se inventa una ubicación.
 */

interface Pin {
  vendedor: Vendedor
  foto: string
  texto: string
  agotado: boolean
}

/** Uno o varios negocios que a esta distancia se pisarían. */
interface Grupo {
  clave: string
  lat: number
  lng: number
  pines: Pin[]
}

function pinesDe(bolsas: BolsaConVendedor[]): Pin[] {
  const porNegocio = new Map<string, BolsaConVendedor[]>()
  for (const b of bolsas) porNegocio.set(b.vendedorId, [...(porNegocio.get(b.vendedorId) ?? []), b])
  return [...porNegocio.values()].map((suyas) => {
    const hay = suyas.filter((b) => b.disponibles > 0)
    const barata = (hay.length ? hay : suyas).reduce((a, b) => (b.precioNuevo < a.precioNuevo ? b : a))
    return { vendedor: barata.vendedor, foto: barata.imagen, agotado: hay.length === 0, texto: hay.length === 0 ? 'Agotado' : `Bs ${barata.precioNuevo}` }
  })
}

/** Lo que ocupa un pin en pantalla: más juntos que esto se muestran como un solo círculo con el número. */
const ANCHO_PIN = 84
const ALTO_PIN = 40

function agrupar(pines: Pin[], mapa: Motor, elegido?: string): Grupo[] {
  const grupos: (Grupo & { x: number; y: number })[] = []
  for (const p of pines) {
    const { x, y } = mapa.project([p.vendedor.lng, p.vendedor.lat])
    // El elegido nunca se esconde dentro de un grupo.
    const suyo = p.vendedor.id === elegido ? undefined : grupos.find((g) => g.pines[0].vendedor.id !== elegido && Math.abs(g.x - x) < ANCHO_PIN && Math.abs(g.y - y) < ALTO_PIN)
    if (suyo) suyo.pines.push(p)
    else grupos.push({ clave: '', lat: p.vendedor.lat, lng: p.vendedor.lng, x, y, pines: [p] })
  }
  return grupos.map((g) => ({
    clave: g.pines.map((p) => p.vendedor.id).join('+'),
    lat: g.pines.reduce((s, p) => s + p.vendedor.lat, 0) / g.pines.length,
    lng: g.pines.reduce((s, p) => s + p.vendedor.lng, 0) / g.pines.length,
    pines: g.pines,
  }))
}

/** Pone un trozo de React sobre un punto del mapa. */
function Marcador({ mapa, lat, lng, encima = 0, centrado = false, children }: { mapa: Motor; lat: number; lng: number; encima?: number; centrado?: boolean; children: ReactNode }) {
  const [caja] = useState(() => {
    const div = document.createElement('div')
    // El motor le pondría "Map marker" y foco propio: el botón de adentro ya tiene su nombre.
    div.setAttribute('role', 'presentation')
    div.setAttribute('aria-label', '')
    return div
  })
  useEffect(() => {
    const m = new Marker({ element: caja, anchor: centrado ? 'center' : 'bottom', subpixelPositioning: true }).setLngLat([lng, lat]).addTo(mapa)
    caja.removeAttribute('tabindex')
    return () => {
      m.remove()
    }
  }, [mapa, caja, lat, lng, centrado])
  useEffect(() => {
    caja.style.zIndex = String(encima)
  }, [caja, encima])
  return createPortal(children, caja)
}

function PinNegocio({ pin, activo, onElegir }: { pin: Pin; activo: boolean; onElegir: () => void }) {
  const color = activo ? 'bg-brand text-primary-foreground' : pin.agotado ? 'bg-surface text-muted-foreground' : 'bg-card text-ink'
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-pressed={activo}
      aria-label={`${pin.vendedor.nombre}, ${pin.texto}`}
      className={`pin-mapa relative mb-2 flex items-center gap-1.5 rounded-full p-1 pr-3 text-sm font-extrabold shadow-lift ring-1 ring-black/5 ${color} ${activo ? 'scale-[1.18]' : ''}`}
    >
      <Foto src={pin.foto} alt="" eager mini className={`size-8 rounded-full object-cover ${pin.agotado ? 'opacity-60 grayscale' : ''}`} />
      <span className="whitespace-nowrap">{pin.texto}</span>
      <span aria-hidden className={`absolute left-1/2 top-full size-3 -translate-x-1/2 -translate-y-[60%] rotate-45 rounded-[3px] ${activo ? 'bg-brand' : pin.agotado ? 'bg-surface' : 'bg-card'}`} />
    </button>
  )
}

function PinGrupo({ cuantos, onAbrir }: { cuantos: number; onAbrir: () => void }) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={`${cuantos} negocios juntos: acercar`}
      className="pin-mapa grid size-12 place-items-center rounded-full border-4 border-card bg-brand text-lg font-extrabold text-primary-foreground shadow-lift"
    >
      {cuantos}
    </button>
  )
}

/** Cuántos negocios cercanos entran en el primer encuadre, además del vecino. */
const CERCANOS = 4

const TEXTOS = {
  'AttributionControl.ToggleAttribution': 'De dónde salen los datos del mapa',
  'Map.Title': 'Mapa de Santa Cruz',
}

const BOTON = 'tap grid size-12 place-items-center bg-card text-ink'

interface Props {
  bolsas: BolsaConVendedor[]
  /** El negocio resaltado. */
  negocioId?: string
  onNegocio?: (vendedorId: string) => void
  className?: string
  /** Píxeles de abajo que tapan las tarjetas: los pines y los botones se acomodan por encima. */
  abajo?: number
}

export default function MapaReal({ bolsas, negocioId, onNegocio, className = 'h-[420px]', abajo = 0 }: Props) {
  const { lugar, usarGps, buscando, abrirSelector } = useLugar()
  const { mostrarToast } = useStore()
  const caja = useRef<HTMLDivElement>(null)
  const [mapa, setMapa] = useState<Motor | null>(null)
  const [listo, setListo] = useState(false)
  const [sinMapa, setSinMapa] = useState(false)
  /** Sube cuando cambia el acercamiento: ahí hay que volver a ver qué pines se pisan. */
  const [vista, setVista] = useState(0)
  const inicio = useRef(lugar)
  const encuadrado = useRef(false)

  const pines = useMemo(() => pinesDe(bolsas), [bolsas])

  useEffect(() => {
    if (!caja.current) return
    let m: Motor
    try {
      m = new Motor({
        container: caja.current,
        style: ESTILO,
        center: inicio.current ? [inicio.current.lng, inicio.current.lat] : [CENTRO_SCZ[1], CENTRO_SCZ[0]],
        zoom: 13,
        minZoom: 9,
        maxZoom: 19,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        fadeDuration: 120,
        locale: TEXTOS,
      })
    } catch (e) {
      // Celulares muy viejos sin gráficos 3D: quedan las tarjetas, que también llevan al negocio.
      console.error('[mapa]', e)
      setSinMapa(true)
      return
    }
    m.touchZoomRotate.disableRotation()
    m.keyboard.disableRotation()
    let dibujado = false
    let respaldo = false
    m.once('load', () => {
      dibujado = true
      setListo(true)
    })
    m.on('error', (e) => {
      console.warn('[mapa]', e.error?.message)
      if (dibujado || respaldo) return
      respaldo = true
      m.setStyle(ESTILO_RESPALDO)
      setListo(true)
    })
    m.on('zoomend', () => setVista((v) => v + 1))
    setMapa(m)
    return () => {
      m.remove()
      setMapa(null)
      setListo(false)
      encuadrado.current = false
    }
  }, [])

  const margen = useMemo(() => ({ top: 84, bottom: abajo + 36, left: 60, right: 60 }), [abajo])

  // Al abrir: con ubicación, el vecino y lo que tiene más cerca; sin ella, todos los negocios.
  // Después respeta lo que la persona mueva.
  useEffect(() => {
    if (!mapa || encuadrado.current || (!lugar && pines.length === 0)) return
    const puntos = pines.map((p): [number, number] => [p.vendedor.lat, p.vendedor.lng])
    const yo: [number, number] | null = lugar ? [lugar.lat, lugar.lng] : null
    const cerca = yo ? [yo, ...[...puntos].sort((a, b) => distanciaKm(yo, a) - distanciaKm(yo, b)).slice(0, CERCANOS)] : puntos
    const marco = new LngLatBounds()
    for (const [lat, lng] of cerca) marco.extend([lng, lat])
    mapa.fitBounds(marco, { padding: margen, maxZoom: 15.5, animate: false })
    // Con ubicación pero sin comida todavía, se vuelve a encuadrar cuando lleguen los negocios.
    encuadrado.current = pines.length > 0
    setVista((v) => v + 1)
  }, [mapa, lugar, pines, margen])

  // Si cambia de zona o el celular lo encuentra, el mapa va hasta ahí.
  const lugarPrevio = useRef(lugar)
  useEffect(() => {
    if (!mapa || lugarPrevio.current === lugar) return
    lugarPrevio.current = lugar
    if (lugar) mapa.flyTo({ center: [lugar.lng, lugar.lat], zoom: Math.max(mapa.getZoom(), 14.5), padding: margen, duration: 900 })
  }, [mapa, lugar, margen])

  // Al elegir un negocio, el mapa va suave hasta su pin y lo deja a la vista sobre las tarjetas.
  const elegido = pines.find((p) => p.vendedor.id === negocioId)?.vendedor
  const elegidoPrevio = useRef(elegido?.id)
  useEffect(() => {
    if (!mapa || !elegido || elegidoPrevio.current === elegido.id) {
      elegidoPrevio.current ??= elegido?.id
      return
    }
    elegidoPrevio.current = elegido.id
    mapa.easeTo({ center: [elegido.lng, elegido.lat], zoom: Math.max(mapa.getZoom(), 14.5), padding: margen, duration: 550 })
  }, [mapa, elegido, margen])

  // `vista` no se usa adentro, pero es lo que dice que el acercamiento cambió.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const grupos = useMemo(() => (mapa ? agrupar(pines, mapa, negocioId) : []), [mapa, pines, negocioId, vista])

  const abrirGrupo = useCallback(
    (g: Grupo) => {
      if (!mapa) return
      const marco = new LngLatBounds()
      for (const p of g.pines) marco.extend([p.vendedor.lng, p.vendedor.lat])
      // Dos negocios en la misma puerta no se separan por más que se acerque: se elige el primero.
      if (mapa.getZoom() >= 18) return onNegocio?.(g.pines[0].vendedor.id)
      mapa.fitBounds(marco, { padding: margen, maxZoom: Math.min(19, mapa.getZoom() + 3), duration: 600 })
    },
    [mapa, margen, onNegocio],
  )

  const ubicarme = async () => {
    if (lugar?.exacto) return mapa?.flyTo({ center: [lugar.lng, lugar.lat], zoom: Math.max(mapa.getZoom(), 15.5), padding: margen, duration: 900 })
    if (await usarGps()) return // el mapa va solo hasta ahí
    mostrarToast('No pudimos ver dónde estás. Elige tu zona')
    abrirSelector()
  }

  return (
    <div
      className={`relative isolate overflow-hidden bg-[#FBF5EA] ${className}`}
      style={{ '--tapa': `${abajo}px` } as React.CSSProperties}
      role="region"
      aria-label="Mapa de Santa Cruz con los negocios que hoy tienen comida"
    >
      <div ref={caja} className={`mapa-caserita size-full transition-opacity duration-300 ${listo ? '' : 'opacity-0'}`} />
      {sinMapa && <p className="absolute inset-x-6 top-1/3 text-center text-base font-semibold text-muted-foreground">Tu celular no puede mostrar el mapa.</p>}

      {mapa &&
        grupos.map((g) =>
          g.pines.length === 1 ? (
            <Marcador key={g.clave} mapa={mapa} lat={g.lat} lng={g.lng} encima={g.pines[0].vendedor.id === negocioId ? 5 : g.pines[0].agotado ? 1 : 3}>
              <PinNegocio pin={g.pines[0]} activo={g.pines[0].vendedor.id === negocioId} onElegir={() => onNegocio?.(g.pines[0].vendedor.id)} />
            </Marcador>
          ) : (
            <Marcador key={g.clave} mapa={mapa} lat={g.lat} lng={g.lng} encima={4} centrado>
              <PinGrupo cuantos={g.pines.length} onAbrir={() => abrirGrupo(g)} />
            </Marcador>
          ),
        )}
      {mapa && lugar?.exacto && (
        <Marcador mapa={mapa} lat={lugar.lat} lng={lugar.lng} encima={2} centrado>
          <span className="pointer-events-none relative block" role="img" aria-label="Estás aquí">
            <span className="absolute inset-0 -m-4 animate-ping rounded-full bg-ubicacion/25 motion-reduce:hidden" />
            <span className="relative block size-5 rounded-full border-[3px] border-white bg-ubicacion shadow-lift" />
          </span>
        </Marcador>
      )}

      {!sinMapa && (
        <div className="absolute right-3 z-[6] flex flex-col gap-2" style={{ bottom: abajo + 16 }}>
          <div className="hidden overflow-hidden rounded-full shadow-lift lg:block">
            <button type="button" aria-label="Acercar" onClick={() => mapa?.zoomIn()} className={`${BOTON} hover:bg-surface`}>
              <Plus className="size-5" aria-hidden />
            </button>
            <span className="mx-auto block h-px w-6 bg-border" />
            <button type="button" aria-label="Alejar" onClick={() => mapa?.zoomOut()} className={`${BOTON} hover:bg-surface`}>
              <Minus className="size-5" aria-hidden />
            </button>
          </div>
          <button type="button" aria-label="Ir a mi ubicación" onClick={() => void ubicarme()} className={`${BOTON} rounded-full shadow-lift active:scale-95`}>
            <LocateFixed className={`size-5 ${buscando ? 'animate-spin text-brand' : lugar?.exacto ? 'text-ubicacion' : ''}`} aria-hidden />
          </button>
        </div>
      )}
    </div>
  )
}
