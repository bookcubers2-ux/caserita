import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { MapPin, Navigation, Share2, Store } from 'lucide-react'
import type { Vendedor } from '../types'
import { ErrorApi, getNegocio } from '../services/api'
import { useStore } from '../store'
import { useLugar } from '../lugar'
import { compartir } from '../lib/compartir'
import { minutosAPie, textoDistancia } from '../lib/geo'
import { comoLlegar } from '../lib/producto'
import { useAhora } from '../lib/useAhora'
import { useTitulo } from '../lib/useTitulo'
import Corazon from '../components/Corazon'
import Opiniones from '../components/Opiniones'
import TarjetaProducto from '../components/TarjetaProducto'
import { Button, Cabecera, Confianza, EnlaceExterno, LinkButton, Skeleton, Vacio } from '../components/ui'

/** La página de un negocio: quién es, dónde queda, qué tiene hoy y qué dicen de él. */
export default function Negocio() {
  const { id = '' } = useParams()
  const { bolsas } = useStore()
  const { lugar, distanciaA } = useLugar()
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
    <div className="pagina space-y-6 pb-10 pt-3">
      <Cabecera titulo={negocio.nombre} volverA="/">
        <button
          type="button"
          aria-label="Compartir"
          onClick={() => compartir(`Mira lo que ${negocio.nombre} tiene hoy en Caserita:`, `/negocio/${negocio.id}`)}
          className="tap grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-surface"
        >
          <Share2 className="size-5" aria-hidden />
        </button>
        <Corazon vendedor={negocio} className="!bg-transparent !shadow-none" />
      </Cabecera>

     {/* Computadora: los datos del negocio y sus opiniones a la izquierda, su comida de hoy a la derecha. */}
     <div className="space-y-6 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-x-8 lg:space-y-0 xl:grid-cols-[26rem_minmax(0,1fr)]">
      <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-suave">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-brand text-2xl font-extrabold text-primary-foreground">
            {negocio.nombre.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="text-base font-bold text-ink">{negocio.tipo}</p>
            <Confianza vendedor={negocio} />
          </div>
        </div>
        <p className="flex items-start gap-2 text-base text-ink">
          <MapPin className="mt-0.5 size-5 shrink-0 text-ubicacion" aria-hidden />
          <span>
            {negocio.direccion}
            {km !== null && (
              <b className="block text-sm font-semibold text-ubicacion">
                {textoDistancia(km, !lugar?.exacto)}
                {aPie && ` · unos ${aPie} min a pie`}
              </b>
            )}
          </span>
        </p>
        <EnlaceExterno href={comoLlegar(negocio)}>
          <Navigation className="size-5" aria-hidden /> Cómo llegar
        </EnlaceExterno>
      </section>

      <section className="space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <h2 className="text-lg font-extrabold text-ink">Hoy tiene</h2>
        {suyas.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            Hoy todavía no publicó nada. Tócale el corazón y lo encuentras rápido en tus favoritos cuando publique.
          </p>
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
          <h2 className="text-lg font-extrabold text-ink">Lo que dicen los vecinos</h2>
          <Opiniones vendedorId={negocio.id} />
        </section>
      )}
     </div>
    </div>
  )
}
