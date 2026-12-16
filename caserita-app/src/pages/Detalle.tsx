import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ChevronRight, Clock, Leaf, MapPin, Navigation, Share2, ShoppingBag } from 'lucide-react'
import type { BolsaConVendedor } from '../types'
import { REFRESCO_MS, useSondeo, useStore } from '../store'
import { useLugar } from '../lugar'
import { compartir } from '../lib/compartir'
import { minutosAPie, textoDistancia } from '../lib/geo'
import { agotado, apuro, cerrado, comoLlegar, textoQuedan, textoRecojo } from '../lib/producto'
import { useAhora } from '../lib/useAhora'
import { useBolsa } from '../lib/useBolsa'
import { useTitulo } from '../lib/useTitulo'
import { descuento } from '../data/precios'
import { esFotoDeReferencia } from '../data/seed'
import Corazon from '../components/Corazon'
import Foto from '../components/Foto'
import HojaReserva from '../components/HojaReserva'
import Opiniones from '../components/Opiniones'
import { BackButton, Button, Confianza, Descuento, Enlace, LinkButton, PrecioAntes, Skeleton, Vacio } from '../components/ui'

function Renglon({ icono, titulo, children }: { icono: React.ReactNode; titulo: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3.5">
      <span className="mt-0.5 shrink-0 text-brand-dark">{icono}</span>
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold text-ink">{titulo}</p>
        {children}
      </div>
    </div>
  )
}

function Ficha({ bolsa }: { bolsa: BolsaConVendedor }) {
  const { bolsas } = useStore()
  const { lugar, distanciaA } = useLugar()
  const ahora = useAhora()
  const [reservando, setReservando] = useState(false)

  const { vendedor } = bolsa
  const km = distanciaA(vendedor)
  const aPie = km === null ? null : minutosAPie(km)
  const sinStock = agotado(bolsa)
  const yaCerro = cerrado(bolsa, ahora)
  const falta = apuro(bolsa, ahora)
  const ahorro = bolsa.precioViejo - bolsa.precioNuevo
  const otros = bolsas.filter((b) => b.vendedorId === bolsa.vendedorId && b.id !== bolsa.id)
  const sePuede = !sinStock && !yaCerro

  const boton = (
    <Button full disabled={!sePuede} onClick={() => setReservando(true)}>
      {yaCerro ? 'Ya terminó por hoy' : sinStock ? 'Agotado por hoy' : 'Reservar'}
    </Button>
  )

  return (
    <div className="pb-28 lg:pb-12">
      {/* Computadora: foto y datos lado a lado; en pantalla ancha, una tercera columna con el negocio y las opiniones. */}
      <div className="lg:pagina lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-10 lg:pt-8 2xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="relative lg:sticky lg:top-[calc(var(--franja,0px)+var(--barra)+2rem)]">
          <Foto
            src={bolsa.imagen}
            alt={`${bolsa.titulo} de ${vendedor.nombre}`}
            eager
            viva
            style={{ viewTransitionName: 'foto' }}
            className={`aspect-[4/3] max-h-[22rem] w-full object-cover lg:max-h-none lg:rounded-3xl ${sePuede ? '' : 'grayscale'}`}
          />
          <div className="absolute inset-x-3 top-3 flex items-center justify-between">
            <BackButton to="/" sobreFoto />
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Compartir"
                onClick={() => compartir(`${bolsa.titulo} a Bs ${bolsa.precioNuevo} en ${vendedor.nombre}. Míralo en Caserita:`, `/bolsa/${bolsa.id}`)}
                className="tap grid size-11 place-items-center rounded-full bg-card/95 text-ink shadow-suave backdrop-blur"
              >
                <Share2 className="size-5" aria-hidden />
              </button>
              <Corazon vendedor={vendedor} />
            </div>
          </div>
          <Descuento bolsa={bolsa} className="absolute bottom-3 left-3 !px-3 !py-1.5 !text-sm" />
          {/* Los negocios pueden usar fotos ya hechas: que nadie crea que es la de su comida. */}
          {esFotoDeReferencia(bolsa.imagen) && (
            <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-semibold text-background">Foto de referencia</span>
          )}
        </div>

        <div className="space-y-5 px-4 pt-5 lg:px-0 lg:pt-0 2xl:grid 2xl:grid-cols-2 2xl:items-start 2xl:gap-10 2xl:space-y-0">
         <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold leading-tight text-ink lg:text-3xl">{bolsa.titulo}</h1>
            </div>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-4xl font-extrabold text-brand">Bs {bolsa.precioNuevo}</span>
              <PrecioAntes bolsa={bolsa} className="text-lg" />
              {descuento(bolsa) > 0 && <span className="text-sm font-bold text-brand-dark">Ahorras Bs {ahorro}</span>}
            </p>
            <p className="mt-3 text-base text-ink">{bolsa.descripcion}</p>
          </div>

          <div className="divide-y divide-border rounded-3xl border border-border bg-card px-4 shadow-suave">
            <Renglon icono={<Clock className="size-5" aria-hidden />} titulo={textoRecojo(bolsa, ahora)}>
              <p className={`text-sm ${falta ? 'font-bold text-ambar-ink' : 'text-muted-foreground'}`}>
                {yaCerro ? 'Esta comida era solo de hoy.' : falta ? `${falta} para recoger` : 'Llega dentro de ese horario: después ya no se entrega.'}
              </p>
            </Renglon>
            <Renglon icono={<MapPin className="size-5" aria-hidden />} titulo={vendedor.direccion}>
              {km !== null && (
                <p className="text-sm font-semibold text-ubicacion">
                  {textoDistancia(km, !lugar?.exacto)}
                  {aPie && ` · unos ${aPie} min a pie`}
                </p>
              )}
              <a href={comoLlegar(vendedor)} target="_blank" rel="noreferrer" className="tap mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand-dark underline underline-offset-4">
                <Navigation className="size-4" aria-hidden /> Cómo llegar
              </a>
            </Renglon>
            <Renglon icono={<ShoppingBag className="size-5" aria-hidden />} titulo={yaCerro ? 'Ya no se puede reservar' : textoQuedan(bolsa)}>
              <p className="text-sm text-muted-foreground">Reservas aquí y recoges en el negocio. No hay envío a domicilio.</p>
            </Renglon>
          </div>

          <div className="hidden lg:block">{boton}</div>
         </div>

         <div className="space-y-5">
          <Enlace to={`/negocio/${vendedor.id}`} className="tap flex items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-suave">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-lg font-extrabold text-primary-foreground">
              {vendedor.nombre.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-base text-ink">{vendedor.nombre}</b>
              <span className="block truncate text-sm text-muted-foreground">{vendedor.tipo}</span>
              <Confianza vendedor={vendedor} />
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Enlace>

          <div className="flex items-center gap-3 rounded-2xl bg-brand-soft p-4">
            <Leaf className="size-5 shrink-0 text-brand-dark" aria-hidden />
            <p className="text-sm font-semibold text-brand-dark">Con esto evitas que se boten cerca de {bolsa.kgComida.toLocaleString('es-BO')} kg de comida.</p>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">Lo que dicen los vecinos</h2>
            <Opiniones vendedorId={vendedor.id} cuantas={3} />
          </section>

          {otros.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold text-ink">Más de {vendedor.nombre}</h2>
              <ul className="space-y-2">
                {otros.map((o) => (
                  <li key={o.id}>
                    <Enlace to={`/bolsa/${o.id}`} replace className="tap flex items-center gap-3 rounded-2xl border border-border bg-card p-2.5 pr-4">
                      <Foto src={o.imagen} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-sm text-ink">{o.titulo}</b>
                        <span className="block truncate text-sm text-muted-foreground">{textoRecojo(o, ahora)}</span>
                      </span>
                      <span className="shrink-0 text-base font-extrabold text-brand">Bs {o.precioNuevo}</span>
                    </Enlace>
                  </li>
                ))}
              </ul>
            </section>
          )}
         </div>
        </div>
      </div>

      {/* Teléfono: el botón siempre a la vista. */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 bg-card px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-barra lg:hidden">
        <p className="shrink-0 leading-tight">
          <span className="block text-2xl font-extrabold text-brand">Bs {bolsa.precioNuevo}</span>
          <span className="text-xs font-semibold text-muted-foreground">cada uno</span>
        </p>
        <div className="min-w-0 flex-1">{boton}</div>
      </div>

      {reservando && <HojaReserva bolsa={bolsa} onCerrar={() => setReservando(false)} />}
    </div>
  )
}

export default function Detalle() {
  const { id } = useParams()
  const { bolsa, falla, reintentar } = useBolsa(id)

  useTitulo(
    bolsa ? `${bolsa.titulo} · ${bolsa.vendedor.nombre} · Caserita` : 'Caserita',
    bolsa?.descripcion,
  )
  useSondeo(true, REFRESCO_MS)

  if (bolsa) return <Ficha key={bolsa.id} bolsa={bolsa} />

  if (falla) {
    return (
      <div className="pagina py-6">
        <BackButton to="/" />
        <div className="mt-6">
          {falla === 'sin-senal' ? (
            <Vacio titulo="No pudimos cargar esta comida">
              <p className="mt-1 text-sm text-muted-foreground">Parece que no hay señal. Revisa tu conexión y vuelve a intentar.</p>
              <Button full className="mt-5" onClick={reintentar}>
                Reintentar
              </Button>
            </Vacio>
          ) : (
            <Vacio titulo="Esta comida ya no está">
              <p className="mt-1 text-sm text-muted-foreground">Cada publicación dura solo el día. Mira qué hay ahora.</p>
              <div className="mt-5">
                <LinkButton to="/" variant="brand">
                  Ver lo de hoy
                </LinkButton>
              </div>
            </Vacio>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="lg:pagina space-y-4 lg:pt-8">
      <Skeleton className="aspect-[4/3] max-h-[22rem] w-full rounded-none lg:rounded-3xl" />
      <div className="space-y-4 px-4 lg:px-0">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    </div>
  )
}
