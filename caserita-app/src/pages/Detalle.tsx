import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ChevronRight, Clock, MapPin, Share2, ShoppingBag } from 'lucide-react'
import type { BolsaConVendedor } from '../types'
import { REFRESCO_MS, useSondeo, useStore } from '../store'
import { useLugar } from '../lugar'
import { compartir } from '../lib/compartir'
import { minutosAPie, textoDistancia } from '../lib/geo'
import { agotado, apuro, cerrado, comoLlegar, textoQuedan, textoRecojo } from '../lib/producto'
import { useAhora } from '../lib/useAhora'
import { useBolsa } from '../lib/useBolsa'
import { useTitulo } from '../lib/useTitulo'
import { esFotoDeReferencia } from '../data/seed'
import Corazon from '../components/Corazon'
import Foto from '../components/Foto'
import HojaReserva from '../components/HojaReserva'
import NoCargo from '../components/NoCargo'
import Opiniones from '../components/Opiniones'
import Reportar from '../components/Reportar'
import { FILA, TARJETA } from '../components/estilos'
import { BackButton, Button, Confianza, Descuento, Enlace, Fila, LinkButton, PrecioAntes, Skeleton, Vacio } from '../components/ui'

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
  /** El negocio la sacó antes de su hora: no es lo mismo que haber terminado. */
  const quitada = yaCerro && bolsa.cierraEn > ahora
  const falta = apuro(bolsa, ahora)
  const otros = bolsas.filter((b) => b.vendedorId === bolsa.vendedorId && b.id !== bolsa.id)
  const sePuede = !sinStock && !yaCerro

  const boton = (
    <Button full disabled={!sePuede} onClick={() => setReservando(true)}>
      {quitada ? 'Ya no está a la venta' : yaCerro ? 'Ya terminó por hoy' : sinStock ? 'Agotado por hoy' : `Reservar · Bs ${bolsa.precioNuevo}`}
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
            <h1 className="text-2xl font-extrabold leading-tight text-ink lg:text-3xl">{bolsa.titulo}</h1>
            <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-extrabold text-brand">Bs {bolsa.precioNuevo}</span>
              <PrecioAntes bolsa={bolsa} className="text-lg" />
            </p>
            <p className="mt-2 text-base text-muted-foreground">{bolsa.descripcion}</p>
          </div>

          <section className={TARJETA}>
            <Enlace to={`/negocio/${vendedor.id}`} className={`${FILA} !pl-4`}>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-lg font-extrabold text-primary-foreground" aria-hidden>
                {vendedor.nombre.charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-1 items-center gap-2 border-b border-border py-3 pr-4">
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-bold">{vendedor.nombre}</b>
                  <Confianza vendedor={vendedor} />
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
              </span>
            </Enlace>
            <div className={FILA}>
              <Fila icono={<Clock aria-hidden />} flecha={false}>
                {quitada ? 'El negocio la quitó' : textoRecojo(bolsa, ahora)}
                {!quitada && (yaCerro || falta) && (
                  <span className={`block text-sm ${falta ? 'font-bold text-ambar-ink' : 'font-normal text-muted-foreground'}`}>{yaCerro ? 'Esta comida era solo de hoy.' : falta}</span>
                )}
              </Fila>
            </div>
            <a href={comoLlegar(vendedor)} target="_blank" rel="noreferrer" className={FILA}>
              <Fila icono={<MapPin aria-hidden />} valor={<b className="font-bold text-brand-dark">Cómo llegar</b>} flecha={false}>
                {vendedor.direccion}
                {km !== null && (
                  <span className="block text-sm font-semibold text-ubicacion">
                    {textoDistancia(km, !lugar?.exacto)}
                    {aPie && ` · unos ${aPie} min a pie`}
                  </span>
                )}
              </Fila>
            </a>
            <div className={FILA}>
              <Fila icono={<ShoppingBag aria-hidden />} flecha={false}>
                {yaCerro ? 'Ya no se puede reservar' : textoQuedan(bolsa)}
              </Fila>
            </div>
          </section>

          <div className="hidden lg:block">{boton}</div>
         </div>

         <div className="space-y-5">
          {vendedor.rating > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold text-ink">Opiniones</h2>
              <Opiniones vendedorId={vendedor.id} cuantas={3} />
            </section>
          )}

          {otros.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold text-ink">Más de {vendedor.nombre}</h2>
              <ul className={`divide-y divide-border ${TARJETA}`}>
                {otros.map((o) => (
                  <li key={o.id}>
                    <Enlace to={`/bolsa/${o.id}`} replace className="tap flex items-center gap-3 p-3 pr-4 hover:bg-surface">
                      <Foto src={o.imagen} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-base font-semibold text-ink">{o.titulo}</b>
                        <span className="block truncate text-sm text-muted-foreground">{textoRecojo(o, ahora)}</span>
                      </span>
                      <span className="shrink-0 text-base font-extrabold text-brand">Bs {o.precioNuevo}</span>
                    </Enlace>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Reportar tipo="producto" id={bolsa.id} />
         </div>
        </div>
      </div>

      {/* Teléfono: el botón siempre a la vista. */}
      <div className="fixed inset-x-0 bottom-0 z-40 bg-card px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-barra lg:hidden">{boton}</div>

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
          {falla !== 'no-existe' ? (
            <NoCargo que="esta comida" falla={falla} onReintentar={reintentar} />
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
