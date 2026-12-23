import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, MapPin, Search, Star, X } from 'lucide-react'
import type { BolsaConVendedor, Categoria, ReservaConBolsa } from '../types'
import { REFRESCO_MS, useSondeo, useStore } from '../store'
import { useLugar } from '../lugar'
import { coincide } from '../lib/buscar'
import { esFavorito, useFavoritos } from '../lib/favoritos'
import { horaCorta, yaAbrio } from '../lib/horarios'
import { agotado, cuandoRecoge } from '../lib/producto'
import { useRecordado, useScrollLateral } from '../lib/recordar'
import { plural } from '../lib/texto'
import { useAhora } from '../lib/useAhora'
import { useTitulo } from '../lib/useTitulo'
import { descuento, PRECIO_MIN } from '../data/precios'
import { CATEGORIA, CATEGORIAS } from '../data/seed'
import Foto from '../components/Foto'
import Simbolo from '../components/Simbolo'
import SinBolsas from '../components/SinBolsas'
import TarjetaProducto from '../components/TarjetaProducto'
import { Chip, Enlace, Skeleton } from '../components/ui'

type Orden = 'cerca' | 'descuento' | 'precio' | 'pronto'

interface Fila {
  b: BolsaConVendedor
  /** Kilómetros hasta el negocio, o null si no sabemos dónde está el vecino. */
  km: number | null
}

const COMPARAR: Record<Orden, (x: Fila, y: Fila) => number> = {
  cerca: (x, y) => (x.km ?? Infinity) - (y.km ?? Infinity),
  descuento: (x, y) => descuento(y.b) - descuento(x.b),
  precio: (x, y) => x.b.precioNuevo - y.b.precioNuevo,
  pronto: (x, y) => x.b.cierraEn - y.b.cierraEn,
}

const ORDENES: [Orden, string][] = [
  ['cerca', 'Más cerca'],
  ['descuento', 'Mayor descuento'],
  ['precio', 'Más barato'],
  ['pronto', 'Termina pronto'],
]

/** Más lejos que esto ya no es "cerca de ti". */
const CERCA_KM = 6
/** Con menos productos que estos, las filas destacadas repetirían la lista entera. */
const MINIMO_PARA_DESTACAR = 6

function Buscador({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-2 rounded-2xl bg-card px-4 text-ink focus-within:ring-2 focus-within:ring-ambar">
      <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <input
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        placeholder="¿Qué se te antoja hoy?"
        aria-label="Buscar comida"
        enterKeyHint="search"
        className="min-h-11 w-full min-w-0 bg-transparent text-base text-ink placeholder:text-muted-foreground focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <button type="button" onClick={() => onChange('')} aria-label="Borrar la búsqueda" className="tap -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground">
          <X className="size-5" aria-hidden />
        </button>
      )}
    </label>
  )
}

/** El pedido que el vecino tiene pendiente, siempre a la vista en el inicio. */
function PedidoEnCurso({ reserva, otros }: { reserva: ReservaConBolsa; otros: number }) {
  const bolsa = reserva.bolsa!
  const faltaPagar = Boolean(reserva.pagarHasta)
  return (
    <Enlace
      to={faltaPagar ? `/pago/${reserva.id}` : `/reserva/${reserva.id}`}
      className="tap flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand-soft p-3 text-ink shadow-suave"
    >
      <Foto src={bolsa.imagen} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1">
        <b className="block truncate text-sm">{faltaPagar ? 'Falta pagar tu pedido' : 'Pedido por recoger'}</b>
        <span className="block truncate text-sm text-brand-dark">
          {faltaPagar ? `Paga hasta las ${horaCorta(reserva.pagarHasta!)}` : `${cuandoRecoge(bolsa)} · ${bolsa.vendedor.nombre}`}
          {otros > 0 && ` · y ${otros} más`}
        </span>
      </span>
      {!faltaPagar && <span className="rounded-lg bg-brand px-2 py-1 font-mono text-base font-extrabold tracking-widest text-primary-foreground">{reserva.codigo}</span>}
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </Enlace>
  )
}

/** Lo último que recogió y no calificó, a la vista en el inicio durante dos días: así se juntan opiniones de verdad. */
function PorCalificar({ reserva }: { reserva: ReservaConBolsa }) {
  const bolsa = reserva.bolsa!
  return (
    <Enlace to={`/reserva/${reserva.id}?calificar=1`} className="tap flex items-center gap-3 rounded-2xl border border-border bg-card p-3 text-ink shadow-suave">
      <Foto src={bolsa.imagen} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1">
        <b className="block truncate text-sm">¿Qué tal estuvo?</b>
        <span className="block truncate text-sm text-muted-foreground">Califica a {bolsa.vendedor.nombre}</span>
      </span>
      <span className="flex shrink-0 gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className="size-4 fill-ambar text-ambar" />
        ))}
      </span>
    </Enlace>
  )
}

const FLECHA = 'tap grid size-10 place-items-center rounded-full border border-border bg-card text-ink shadow-suave hover:bg-surface'

/** Fila que se desliza de lado: con el dedo en el teléfono, con las flechas en la computadora. */
function Destacados({ titulo, clave, filas, ahora }: { titulo: string; clave: string; filas: Fila[]; ahora: number }) {
  const ref = useScrollLateral<HTMLDivElement>(`inicio:${clave}`)
  const [sobra, setSobra] = useState(false)

  // Las flechas solo salen si hay tarjetas que no entran en la pantalla.
  useEffect(() => {
    const fila = ref.current
    if (!fila) return
    const medir = () => setSobra(fila.scrollWidth > fila.clientWidth + 4)
    const observador = new ResizeObserver(medir)
    observador.observe(fila)
    return () => observador.disconnect()
  }, [ref, filas.length])

  const mover = (hacia: 1 | -1) => ref.current?.scrollBy({ left: hacia * ref.current.clientWidth * 0.85, behavior: 'smooth' })

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-ink lg:text-xl">{titulo}</h2>
        {sobra && (
          <div className="hidden gap-2 lg:flex">
            <button type="button" aria-label="Ver los anteriores" onClick={() => mover(-1)} className={FLECHA}>
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button type="button" aria-label="Ver los siguientes" onClick={() => mover(1)} className={FLECHA}>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <div ref={ref} className="carrusel -mx-4 px-4 pb-2 lg:mx-0 lg:gap-4 lg:px-0 lg:[scroll-padding-inline:0]">
        {filas.map(({ b }) => (
          <TarjetaProducto key={b.id} bolsa={b} donde={clave} ahora={ahora} className="w-[17rem]" />
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const { bolsas, cargando, reservas } = useStore()
  const { lugar, distanciaA, abrirSelector } = useLugar()
  const favoritos = useFavoritos()
  const ahora = useAhora()
  const [busqueda, setBusqueda] = useRecordado('inicio:busqueda', '')
  const [categoria, setCategoria] = useRecordado<Categoria | null>('inicio:categoria', null)
  const [ordenElegido, setOrden] = useRecordado<Orden | null>('inicio:orden', null)
  const [soloAhora, setSoloAhora] = useRecordado('inicio:ahora', false)
  const [soloFavoritos, setSoloFavoritos] = useRecordado('inicio:favoritos', false)

  useTitulo(
    'Caserita · Comida del día con descuento en Santa Cruz',
    `Comida del día que sobró en buen estado, con descuento y cerca de ti en Santa Cruz. Mira qué es, reserva y recoge. Desde Bs ${PRECIO_MIN}.`,
  )
  useSondeo(true, REFRESCO_MS)

  const filas = useMemo<Fila[]>(() => bolsas.map((b) => ({ b, km: distanciaA(b.vendedor) })), [bolsas, distanciaA])

  // Sin saber dónde está, "más cerca" no significa nada: se ordena por lo que cierra antes.
  const orden: Orden = ordenElegido && (ordenElegido !== 'cerca' || lugar) ? ordenElegido : lugar ? 'cerca' : 'pronto'
  const conFavoritos = soloFavoritos && favoritos.length > 0
  const filtrando = busqueda.trim() !== '' || categoria !== null || soloAhora || conFavoritos

  const lista = useMemo(
    () =>
      filas
        .filter(
          ({ b }) =>
            (!categoria || b.categoria === categoria) &&
            (!soloAhora || yaAbrio(b, ahora)) &&
            (!conFavoritos || esFavorito(favoritos, b.vendedorId)) &&
            coincide(b, busqueda),
        )
        // Lo agotado va al final: se ve que existió, pero no estorba.
        .sort((x, y) => Number(agotado(x.b)) - Number(agotado(y.b)) || COMPARAR[orden](x, y)),
    [filas, categoria, soloAhora, conFavoritos, favoritos, busqueda, orden, ahora],
  )

  const destacados = useMemo(() => {
    const hay = filas.filter(({ b }) => !agotado(b))
    if (filtrando || hay.length < MINIMO_PARA_DESTACAR) return null
    const cerca = hay.filter(({ km }) => km !== null && km <= CERCA_KM)
    const base = cerca.length >= 3 ? cerca : hay
    return {
      // Con su ubicación, lo primero que ve es lo que tiene más cerca.
      cerca: [...cerca].sort(COMPARAR.cerca).slice(0, 8),
      ofertas: base.filter(({ b }) => descuento(b) >= 30).sort((x, y) => COMPARAR.descuento(x, y) || COMPARAR.cerca(x, y)).slice(0, 8),
      favoritos: hay.filter(({ b }) => esFavorito(favoritos, b.vendedorId)).sort(COMPARAR.pronto).slice(0, 8),
      pronto: hay.filter(({ b }) => yaAbrio(b, ahora) && b.cierraEn - ahora < 60 * 60_000).sort(COMPARAR.pronto).slice(0, 8),
    }
  }, [filas, filtrando, favoritos, ahora])

  const categorias = CATEGORIAS.filter((c) => bolsas.some((b) => b.categoria === c))
  const activos = reservas.filter((r) => r.estado === 'activa' && r.bolsa)
  const porCalificar = reservas.find((r) => r.estado === 'entregada' && !r.calificacion && r.bolsa && ahora - (r.creadaEn ?? 0) < 2 * 86_400_000)
  const limpiar = () => {
    setBusqueda('')
    setCategoria(null)
    setSoloAhora(false)
    setSoloFavoritos(false)
  }
  const nombreLugar = lugar?.nombre.replace(/^Cerca de /, '')
  const vacio = !cargando && bolsas.length === 0

  return (
    <>
      {/* Teléfono: se queda pegado solo el buscador; la fila de la ubicación se va al bajar. */}
      <header className="sticky z-30 bg-brand px-4 pb-3 text-primary-foreground lg:hidden" style={{ top: 'calc(var(--franja, 0px) - 3.75rem)' }}>
        <div className="flex h-[3.75rem] items-center justify-between gap-3">
          <button type="button" onClick={abrirSelector} className="tap flex min-w-0 flex-col items-start text-left">
            <span className="text-xs font-semibold opacity-90">{lugar ? 'Recoges cerca de' : 'Santa Cruz de la Sierra'}</span>
            <span className="flex max-w-full items-center gap-1 text-lg font-extrabold leading-tight">
              <MapPin className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{nombreLugar ?? 'Elige dónde recoger'}</span>
              <ChevronDown className="size-5 shrink-0" aria-hidden />
            </span>
          </button>
          <Simbolo className="h-9 w-auto shrink-0" />
        </div>
        <Buscador valor={busqueda} onChange={setBusqueda} />
      </header>

      <div className="pagina flex flex-col gap-6 pb-8 pt-4 lg:pt-8">
        {/* Computadora: el título a la izquierda y el buscador a la derecha, en la misma franja. */}
        <div className="hidden items-end justify-between gap-10 lg:flex">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight text-ink xl:text-4xl">Comida del día cerca de ti</h1>
          </div>
          <div className="w-[26rem] shrink-0 xl:w-[34rem] 2xl:w-[42rem] [&>label]:border [&>label]:border-border">
            <Buscador valor={busqueda} onChange={setBusqueda} />
          </div>
        </div>

        {activos.length > 0 && <PedidoEnCurso reserva={activos[0]} otros={activos.length - 1} />}
        {activos.length === 0 && porCalificar && <PorCalificar reserva={porCalificar} />}

        {cargando && bolsas.length === 0 && (
          <div className="rejilla">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-72 rounded-3xl" />
            ))}
          </div>
        )}

        {vacio && <SinBolsas />}

        {bolsas.length > 0 && (
          <>
            {categorias.length > 1 && (
              <nav aria-label="Tipos de comida" className="deslizable -mx-4 gap-3 px-4 py-1.5 lg:mx-0 lg:gap-6 lg:px-1">
                {[null, ...categorias].map((c) => {
                  const activa = categoria === c
                  return (
                    <button
                      key={c ?? 'todo'}
                      type="button"
                      aria-pressed={activa}
                      onClick={() => setCategoria(activa ? null : c)}
                      className="tap flex w-[4.75rem] flex-col items-center gap-1.5"
                    >
                      <span className={`grid size-16 place-items-center overflow-hidden rounded-full bg-brand-soft ring-offset-2 ring-offset-background ${activa ? 'ring-[3px] ring-brand' : ''}`}>
                        {c ? <Foto src={CATEGORIA[c].foto} alt="" eager mini className="size-full object-cover" /> : <Simbolo className="h-8 w-auto text-brand" />}
                      </span>
                      <span className={`text-center text-sm leading-tight ${activa ? 'font-extrabold text-brand-dark' : 'font-semibold text-ink'}`}>{c ? CATEGORIA[c].nombre : 'Todo'}</span>
                    </button>
                  )
                })}
              </nav>
            )}

            {destacados && destacados.cerca.length >= 2 && <Destacados titulo="Cerca de ti" clave="cerca" filas={destacados.cerca} ahora={ahora} />}
            {destacados && destacados.ofertas.length >= 3 && (
              <Destacados titulo={'Mejores ofertas'} clave="ofertas" filas={destacados.ofertas} ahora={ahora} />
            )}
            {destacados && destacados.favoritos.length > 0 && <Destacados titulo="De tus favoritos" clave="favoritos" filas={destacados.favoritos} ahora={ahora} />}
            {destacados && destacados.pronto.length >= 2 && <Destacados titulo="Termina pronto" clave="pronto" filas={destacados.pronto} ahora={ahora} />}

            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-extrabold text-ink lg:text-xl">{filtrando ? 'Esto encontramos' : destacados || !lugar ? 'Todo lo de hoy' : 'Cerca de ti'}</h2>
                <p className="shrink-0 text-sm text-muted-foreground">{plural(lista.length, 'producto', 'productos')}</p>
              </div>

              <div className="deslizable -mx-4 gap-2 px-4 lg:mx-0 lg:flex-wrap lg:px-0">
                {ORDENES.filter(([o]) => o !== 'cerca' || lugar).map(([o, nombre]) => (
                  <Chip key={o} activo={orden === o} onClick={() => setOrden(o)}>
                    {nombre}
                  </Chip>
                ))}
                <span aria-hidden className="my-2 w-px bg-border" />
                <Chip activo={soloAhora} onClick={() => setSoloAhora(!soloAhora)}>
                  Recoge ahora
                </Chip>
                {favoritos.length > 0 && (
                  <Chip activo={soloFavoritos} onClick={() => setSoloFavoritos(!soloFavoritos)}>
                    Favoritos
                  </Chip>
                )}
              </div>

              {lista.length === 0 ? (
                <SinBolsas filtrando onLimpiar={limpiar} />
              ) : (
                <div className="rejilla">
                  {lista.map(({ b }) => (
                    <TarjetaProducto key={b.id} bolsa={b} donde="lista" ahora={ahora} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

    </>
  )
}
