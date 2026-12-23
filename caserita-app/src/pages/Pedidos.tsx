import { ChevronRight, Receipt, Star, WifiOff } from 'lucide-react'
import type { ReservaConBolsa } from '../types'
import { useSondeo, useStore } from '../store'
import { explicarPedido } from '../lib/explicarPedido'
import { horaCorta } from '../lib/horarios'
import { cuandoRecoge, queLleva } from '../lib/producto'
import { useTitulo } from '../lib/useTitulo'
import { INTERVALO_SONDEO_MS } from '../services/pago'
import Foto from '../components/Foto'
import { TARJETA } from '../components/estilos'
import { Button, Enlace, LinkButton, Skeleton, Vacio } from '../components/ui'

/** Un pedido en pie: qué es, hasta cuándo y su código. Lo demás está en su pantalla. */
function EnCurso({ reserva }: { reserva: ReservaConBolsa }) {
  const bolsa = reserva.bolsa!
  const { corto } = explicarPedido(reserva)
  const faltaPagar = Boolean(reserva.pagarHasta)
  const esperaPago = faltaPagar || reserva.estadoPago === 'verificando'

  return (
    <li className="min-w-0">
      <Enlace to={`/reserva/${reserva.id}`} className={`tap block hover:bg-surface ${TARJETA}`}>
        <span className="flex items-center gap-4 p-4">
          <Foto src={bolsa.imagen} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
          <span className="min-w-0 flex-1">
            <span className={`text-sm font-bold ${esperaPago ? 'text-ambar-ink' : 'text-brand'}`}>{corto}</span>
            <b className="line-clamp-2 text-base font-bold leading-snug text-ink">{queLleva(reserva.cantidad, bolsa.titulo)}</b>
            <span className="block truncate text-sm text-muted-foreground">{bolsa.vendedor.nombre}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
        </span>
        <span className={`flex min-h-[3.25rem] items-center justify-between gap-3 px-5 py-2 ${esperaPago ? 'bg-ambar-soft text-ambar-ink' : 'bg-brand-soft text-brand-dark'}`}>
          <span className="min-w-0 truncate text-sm font-semibold">
            {faltaPagar ? `Hasta las ${horaCorta(reserva.pagarHasta!)}` : esperaPago ? 'Te avisamos aquí' : cuandoRecoge(bolsa)}
          </span>
          {faltaPagar && <b className="shrink-0 text-base font-extrabold">Pagar Bs {reserva.total}</b>}
          {!esperaPago && <span className="shrink-0 font-mono text-xl font-extrabold tracking-widest">{reserva.codigo}</span>}
        </span>
      </Enlace>
    </li>
  )
}

/** Un pedido que ya terminó: una fila de la lista. */
function Anterior({ reserva }: { reserva: ReservaConBolsa }) {
  const bolsa = reserva.bolsa!
  const entregada = reserva.estado === 'entregada'
  const porCalificar = entregada && !reserva.calificacion

  return (
    <li>
      <Enlace to={`/reserva/${reserva.id}${porCalificar ? '?calificar=1' : ''}`} className="tap flex items-center gap-4 p-4 hover:bg-surface">
        <Foto src={bolsa.imagen} alt="" className={`size-14 shrink-0 rounded-xl object-cover ${entregada ? '' : 'opacity-60 grayscale'}`} />
        <span className="min-w-0 flex-1">
          <b className="block truncate text-base font-semibold text-ink">{bolsa.vendedor.nombre}</b>
          <span className="block truncate text-sm text-muted-foreground">{queLleva(reserva.cantidad, bolsa.titulo)}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {explicarPedido(reserva).corto} · {reserva.fecha} · Bs {reserva.total}
          </span>
          {porCalificar && (
            <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-ambar-ink">
              <Star className="size-4 fill-ambar text-ambar" aria-hidden /> Calificar
            </span>
          )}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
      </Enlace>
    </li>
  )
}

export default function Pedidos() {
  const { reservas, cargando, errorRed, actualizadoEn, refrescar } = useStore()
  const visibles = reservas.filter((r) => r.bolsa)
  const activas = visibles.filter((r) => r.estado === 'activa')
  const anteriores = visibles.filter((r) => r.estado !== 'activa')

  useTitulo('Mis pedidos · Caserita', 'Tus pedidos por recoger, con su código, y los anteriores.')
  // Con pedidos en pie, la lista se entera sola si entra un pago o el negocio entrega.
  useSondeo(activas.length > 0, INTERVALO_SONDEO_MS * 2)

  return (
    <div className="pagina space-y-6 pb-8 pt-5">
      <h1 className="text-3xl font-extrabold text-ink">Pedidos</h1>

      {visibles.length === 0 &&
        (cargando ? (
          <div className="space-y-3 lg:max-w-xl">
            <Skeleton className="h-28 rounded-3xl" />
            <Skeleton className="h-28 rounded-3xl" />
          </div>
        ) : errorRed && actualizadoEn === null ? (
          // Sin señal y sin nada guardado: no se puede afirmar que no reservó nada.
          <Vacio icono={<WifiOff className="size-8" aria-hidden />} titulo="No pudimos cargar tus pedidos">
            <p className="mt-1 text-sm text-muted-foreground">Revisa tu conexión.</p>
            <Button full className="mt-5" onClick={() => void refrescar()}>
              Reintentar
            </Button>
          </Vacio>
        ) : (
          <Vacio icono={<Receipt className="size-8" aria-hidden />} titulo="Todavía no tienes pedidos">
            <div className="mt-5">
              <LinkButton to="/" variant="brand">
                Ver comida
              </LinkButton>
            </div>
          </Vacio>
        ))}

      {activas.length > 0 && (
        <ul className="rejilla [--tarjeta:22rem]" aria-label="Pedidos en curso">
          {activas.map((r) => (
            <EnCurso key={r.id} reserva={r} />
          ))}
        </ul>
      )}

      {anteriores.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-ink">Anteriores</h2>
          <ul className={`divide-y divide-border lg:max-w-3xl ${TARJETA}`}>
            {anteriores.map((r) => (
              <Anterior key={r.id} reserva={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
