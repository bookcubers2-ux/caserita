import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Heart, Navigation, Share2, Store } from 'lucide-react'
import type { Vendedor } from '../types'
import { ErrorApi, getNegocio } from '../services/api'
import { useStore } from '../store'
import { useLugar } from '../lugar'
import { compartir, vibrar } from '../lib/compartir'
import { alternarFavorito, esFavorito, useFavoritos } from '../lib/favoritos'
import { minutosAPie, textoDistancia } from '../lib/geo'
import { comoLlegar } from '../lib/producto'
import { useAhora } from '../lib/useAhora'
import { useTitulo } from '../lib/useTitulo'
import Opiniones from '../components/Opiniones'
import TarjetaProducto from '../components/TarjetaProducto'
import { ATAJO, TARJETA } from '../components/estilos'
import { BackButton, Button, Cabecera, Confianza, LinkButton, Skeleton, Vacio } from '../components/ui'

/** La página de un negocio: quién es, dónde queda, qué tiene hoy y qué dicen de él. */
export default function Negocio() {
  const { id = '' } = useParams()
  const { bolsas } = useStore()
  const { lugar, distanciaA } = useLugar()
  const guardado = esFavorito(useFavoritos(), id)
  const ahora = useAhora()
  const [pedido, setPedido] = useState<{ id: string; negocio?: Vendedor; falla?: 'no-existe' | 'sin-senal' } | null>(null)
  const [intento, setIntento] = useState(0)

  const suyas = bolsas.filter((b) => b.vendedorId === id)
  // Si hoy tiene algo a la venta ya sabemos quién es: no hace falta esperar al servidor.
  const negocio = (pedido?.id === id ? pedido.negocio : undefined) ?? suyas[0]?.vendedor
  const falla = pedido?.id === id ? pedido.falla : undefined

  useEffect(() => {
    let vivo = true
    getNegocio(id).then(
      (n) => vivo && setPedido({ id, negocio: n }),
      (e) => vivo && setPedido({ id, falla: e instanceof ErrorApi && e.status === 404 ? 'no-existe' : 'sin-senal' }),
    )
    return () => {
      vivo = false
    }
  }, [id, intento])

  useTitulo(negocio ? `${negocio.nombre} · Caserita` : 'Caserita', negocio ? `${negocio.tipo} en ${negocio.direccion}. Mira qué tiene hoy en Caserita.` : undefined)

  if (!negocio) {
    return (
      <div className="pagina space-y-4 pb-10 pt-3">
        <Cabecera titulo="Negocio" volverA="/" />
        {falla === 'no-existe' ? (
          <Vacio icono={<Store className="size-8" aria-hidden />} titulo="Este negocio ya no está en Caserita">
            <div className="mt-5">
              <LinkButton to="/" variant="brand">
                Ver lo de hoy
              </LinkButton>
            </div>
          </Vacio>
        ) : falla === 'sin-senal' ? (
          <Vacio titulo="No pudimos cargar este negocio">
            <p className="mt-1 text-sm text-muted-foreground">Parece que no hay señal. Revisa tu conexión y vuelve a intentar.</p>
            <Button full className="mt-5" onClick={() => setIntento((n) => n + 1)}>
              Reintentar
            </Button>
          </Vacio>
        ) : (
          <>
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-64 rounded-3xl" />
          </>
        )}
      </div>
    )
  }

  const km = distanciaA(negocio)
  const aPie = km === null ? null : minutosAPie(km)

  return (
    <div className="pagina pb-10 pt-3">
     {/* Computadora: los datos del negocio y sus opiniones a la izquierda, su comida de hoy a la derecha. */}
     <div className="space-y-6 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-x-8 lg:space-y-0 xl:grid-cols-[26rem_minmax(0,1fr)]">
      <div className="space-y-3">
        <section className={`${TARJETA} relative flex flex-col items-center p-6 text-center`}>
          <div className="absolute left-4 top-3">
            <BackButton to="/" />
          </div>
          <span className="grid size-20 place-items-center rounded-full bg-brand text-3xl font-extrabold text-primary-foreground" aria-hidden>
            {negocio.nombre.charAt(0).toUpperCase()}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight text-ink">{negocio.nombre}</h1>
          <Confianza vendedor={negocio} />
          <p className="mt-2 text-base text-muted-foreground">{negocio.direccion}</p>
          {km !== null && (
            <p className="text-sm font-semibold text-ubicacion">
              {textoDistancia(km, !lugar?.exacto)}
              {aPie && ` · unos ${aPie} min a pie`}
            </p>
          )}
        </section>
        <div className="flex gap-3">
          <a href={comoLlegar(negocio)} target="_blank" rel="noreferrer" className={ATAJO}>
            <Navigation aria-hidden />
            Cómo llegar
          </a>
          <button
            type="button"
            aria-pressed={guardado}
            onClick={() => {
              alternarFavorito(negocio)
              vibrar()
            }}
            className={ATAJO}
          >
            <Heart className={guardado ? 'fill-rosa text-rosa' : ''} aria-hidden />
            {guardado ? 'Guardado' : 'Guardar'}
          </button>
          <button type="button" onClick={() => compartir(`Mira lo que ${negocio.nombre} tiene hoy en Caserita:`, `/negocio/${negocio.id}`)} className={ATAJO}>
            <Share2 aria-hidden />
            Compartir
          </button>
        </div>
      </div>

      <section className="space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <h2 className="text-lg font-extrabold text-ink">Hoy</h2>
        {suyas.length === 0 ? (
          <p className={`${TARJETA} p-5 text-base text-muted-foreground`}>Todavía no publicó nada.</p>
        ) : (
          <div className="rejilla">
            {suyas.map((b) => (
              <TarjetaProducto key={b.id} bolsa={b} donde="negocio" ahora={ahora} />
            ))}
          </div>
        )}
      </section>

      {negocio.rating > 0 && (
        <section className="space-y-3 lg:col-start-1 lg:pt-6">
          <h2 className="text-lg font-extrabold text-ink">Opiniones</h2>
          <Opiniones vendedorId={negocio.id} />
        </section>
      )}
     </div>
    </div>
  )
}
