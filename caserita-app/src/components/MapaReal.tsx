import { useEffect, useMemo, useRef } from 'react'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import type { BolsaConVendedor, Vendedor } from '../types'
import { CENTRO_SCZ } from '../data/seed'
import { distanciaKm } from '../lib/geo'
import { useLugar, type Lugar } from '../lugar'
import { useStore } from '../store'

/**
 * Mapa de Santa Cruz con un pin por negocio. Se arrastra y se acerca con dos dedos, como
 * cualquier mapa. El punto azul solo aparece si el celular dijo dónde está el vecino:
 * nunca se dibuja una ubicación inventada.
 */

interface Pin {
  vendedor: Vendedor
  texto: string
  agotado: boolean
}

/** Un pin por negocio, con su precio más bajo de hoy. */
function pinesDe(bolsas: BolsaConVendedor[]): Pin[] {
  const porNegocio = new Map<string, BolsaConVendedor[]>()
  for (const b of bolsas) porNegocio.set(b.vendedorId, [...(porNegocio.get(b.vendedorId) ?? []), b])
  return [...porNegocio.values()].map((suyas) => {
    const hay = suyas.filter((b) => b.disponibles > 0)
    const desde = Math.min(...(hay.length ? hay : suyas).map((b) => b.precioNuevo))
    return { vendedor: suyas[0].vendedor, agotado: hay.length === 0, texto: hay.length === 0 ? 'Agotado' : `${hay.length > 1 ? 'desde ' : ''}Bs ${desde}` }
  })
}

/**
 * Los iconos se guardan: construir uno nuevo en cada pasada obliga a rehacer el pin entero
 * y corta su animación.
 */
const cachePines = new Map<string, L.DivIcon>()

const escapar = (texto: string) => texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function iconoDe({ vendedor, texto, agotado }: Pin, activo: boolean) {
  const clave = `${vendedor.nombre}|${texto}|${activo}`
  const guardado = cachePines.get(clave)
  if (guardado) return guardado

  const color = activo ? 'bg-brand-dark text-primary-foreground ring-2 ring-white' : agotado ? 'bg-surface text-muted-foreground ring-1 ring-black/10' : 'bg-white text-brand-dark ring-1 ring-black/10'
  const cola = activo ? 'bg-brand-dark' : agotado ? 'bg-surface' : 'bg-white'
  const icono = L.divIcon({
    className: 'caserita-pin',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    // El nombre va en el HTML porque Leaflet no le pone `alt` a un pin que no es una imagen.
    html: `<span class="absolute whitespace-nowrap rounded-full px-3 py-2 text-sm font-extrabold shadow-lift ${color}" style="transform-origin:bottom center;transition:transform .16s ease;transform:translate(-50%,-100%) scale(${
      activo ? 1.12 : 1
    })"><span class="sr-only">${escapar(vendedor.nombre)}, </span>${texto}<span class="absolute left-1/2 top-full size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 ${cola}"></span></span>`,
  })
  cachePines.set(clave, icono)
  return icono
}

const ICONO_VECINO = L.divIcon({
  className: 'caserita-pin',
  iconSize: [0, 0],
  iconAnchor: [0, 0],
  html: `<span class="absolute -translate-x-1/2 -translate-y-1/2"><span class="block size-[18px] rounded-full border-[3px] border-white bg-ubicacion shadow-suave"></span><span class="absolute inset-0 -m-3 animate-ping rounded-full bg-ubicacion/25"></span></span>`,
})

/** Leaflet hace cuentas con el tamaño del contenedor: si mide cero, revienta. */
const tieneTamano = (map: L.Map) => map.getSize().x > 0 && map.getSize().y > 0

/** Cuántos negocios cercanos entran en el primer encuadre, además del vecino. */
const CERCANOS = 4

/**
 * Encuadra al abrir: con ubicación, el vecino y lo que tiene más cerca; sin ella, todos
 * los negocios. Después respeta lo que la persona mueva.
 */
function Encuadre({ pines, lugar, abajo }: { pines: Pin[]; lugar: Lugar | null; abajo: number }) {
  const map = useMap()
  const hecho = useRef(false)
  const lugarPrevio = useRef(lugar)

  useEffect(() => {
    if (hecho.current) return
    const encuadrar = () => {
      map.invalidateSize()
      if (!tieneTamano(map)) return false
      const puntos = pines.map((p): [number, number] => [p.vendedor.lat, p.vendedor.lng])
      const margen = { paddingTopLeft: L.point(40, 70), paddingBottomRight: L.point(40, abajo + 30), animate: false }
      if (lugar) {
        const yo: [number, number] = [lugar.lat, lugar.lng]
        const cerca = [...puntos].sort((a, b) => distanciaKm(yo, a) - distanciaKm(yo, b)).slice(0, CERCANOS)
        if (cerca.length) map.fitBounds(L.latLngBounds([yo, ...cerca]), { ...margen, maxZoom: 16 })
        else map.setView(yo, 15, { animate: false })
      } else if (puntos.length > 1) map.fitBounds(L.latLngBounds(puntos), { ...margen, maxZoom: 15 })
      else if (puntos.length === 1) map.setView(puntos[0], 15, { animate: false })
      hecho.current = true
      return true
    }
    if (encuadrar()) return
    // El contenedor todavía no tiene alto: se vuelve a intentar.
    const t = window.setTimeout(encuadrar, 200)
    return () => window.clearTimeout(t)
  }, [map, pines, lugar, abajo])

  // Si cambia de zona o el celular lo encuentra, el mapa va hasta ahí.
  useEffect(() => {
    if (lugarPrevio.current === lugar) return
    lugarPrevio.current = lugar
    if (lugar && hecho.current && tieneTamano(map)) map.flyTo([lugar.lat, lugar.lng], Math.max(map.getZoom(), 15), { duration: 0.7 })
  }, [map, lugar])

  return null
}

/** Al elegir un negocio, el mapa va suave hasta su pin y lo deja a la vista sobre las tarjetas. */
function Seguir({ pin, abajo }: { pin: Pin | undefined; abajo: number }) {
  const map = useMap()
  const id = pin?.vendedor.id
  const previo = useRef(id)

  useEffect(() => {
    if (!pin || id === previo.current) {
      previo.current = id
      return
    }
    previo.current = id
    if (!tieneTamano(map)) return
    const zoom = Math.max(map.getZoom(), 15)
    const punto = map.project([pin.vendedor.lat, pin.vendedor.lng], zoom).add([0, abajo / 2])
    map.flyTo(map.unproject(punto, zoom), zoom, { duration: 0.6 })
  }, [map, pin, id, abajo])

  return null
}

/** Mantiene el mapa cuadrado con su contenedor cuando este cambia de tamaño. */
function AjustarAlContenedor() {
  const map = useMap()
  useEffect(() => {
    const observador = new ResizeObserver(() => map.invalidateSize())
    observador.observe(map.getContainer())
    return () => observador.disconnect()
  }, [map])
  return null
}

const BOTON = 'tap grid size-12 place-items-center bg-white text-ink'

function Controles({ abajo }: { abajo: number }) {
  const map = useMap()
  const { lugar, usarGps, buscando, abrirSelector } = useLugar()
  const { mostrarToast } = useStore()

  const ubicarme = async () => {
    if (lugar?.exacto) return map.flyTo([lugar.lat, lugar.lng], Math.max(map.getZoom(), 16), { duration: 0.7 })
    if (await usarGps()) return // el mapa va solo hasta ahí
    mostrarToast('No pudimos ver dónde estás. Elige tu zona')
    abrirSelector()
  }

  return (
    <div className="absolute right-3 z-[600] flex flex-col gap-2" style={{ bottom: abajo + 16 }}>
      <div className="hidden overflow-hidden rounded-full shadow-lift lg:block">
        <button type="button" aria-label="Acercar" onClick={() => map.zoomIn()} className={`${BOTON} hover:bg-surface`}>
          <Plus className="size-5" aria-hidden />
        </button>
        <span className="mx-auto block h-px w-6 bg-border" />
        <button type="button" aria-label="Alejar" onClick={() => map.zoomOut()} className={`${BOTON} hover:bg-surface`}>
          <Minus className="size-5" aria-hidden />
        </button>
      </div>
      <button type="button" aria-label="Ir a mi ubicación" onClick={() => void ubicarme()} className={`${BOTON} rounded-full shadow-lift active:scale-95`}>
        <LocateFixed className={`size-5 ${buscando ? 'animate-spin text-brand' : lugar?.exacto ? 'text-ubicacion' : ''}`} aria-hidden />
      </button>
    </div>
  )
}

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
  const { lugar } = useLugar()
  const pines = useMemo(() => pinesDe(bolsas), [bolsas])
  const elegido = pines.find((p) => p.vendedor.id === negocioId)

  return (
    <div className={`relative isolate overflow-hidden ${className}`} role="region" aria-label="Mapa de Santa Cruz con los negocios que hoy tienen comida">
      <MapContainer
        center={lugar ? [lugar.lat, lugar.lng] : CENTRO_SCZ}
        zoom={13}
        minZoom={11}
        maxZoom={19}
        zoomControl={false}
        scrollWheelZoom
        className="size-full"
      >
        {/* Los tiles de OpenStreetMap no piden clave. Van con menos color para que manden los pines. */}
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
          className="tiles-suaves"
        />
        <AjustarAlContenedor />
        <Encuadre pines={pines} lugar={lugar} abajo={abajo} />
        <Seguir pin={elegido} abajo={abajo} />

        {pines.map((p) => {
          const activo = p.vendedor.id === negocioId
          const elegir = () => onNegocio?.(p.vendedor.id)
          return (
            <Marker
              key={p.vendedor.id}
              position={[p.vendedor.lat, p.vendedor.lng]}
              icon={iconoDe(p, activo)}
              zIndexOffset={activo ? 600 : p.agotado ? -100 : 0}
              eventHandlers={{
                click: elegir,
                // Leaflet deja los pines enfocables; sin esto, Enter y Espacio no harían nada.
                keypress: (e: L.LeafletKeyboardEvent) => {
                  if (e.originalEvent.key !== 'Enter' && e.originalEvent.key !== ' ') return
                  e.originalEvent.preventDefault()
                  elegir()
                },
              }}
            />
          )
        })}

        {lugar?.exacto && <Marker position={[lugar.lat, lugar.lng]} icon={ICONO_VECINO} interactive={false} keyboard={false} zIndexOffset={-200} />}
        <Controles abajo={abajo} />
      </MapContainer>
    </div>
  )
}
