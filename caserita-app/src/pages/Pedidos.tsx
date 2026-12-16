import { ChevronRight, Receipt, Star, WifiOff } from 'lucide-react'
import type { ReservaConBolsa } from '../types'
import { useSondeo, useStore, useUsuario } from '../store'
import { explicarPedido } from '../lib/explicarPedido'
import { cuandoRecoge, queLleva } from '../lib/producto'
import { useTitulo } from '../lib/useTitulo'
import { INTERVALO_SONDEO_MS } from '../services/pago'
import Foto from '../components/Foto'
import { Button, Enlace, LinkButton, Skeleton, Vacio } from '../components/ui'

/** Un pedido en la lista. Todo lo que se puede hacer con él está en su pantalla, no aquí apretado. */
function Fila({ reserva }: { reserva: ReservaConBolsa }) {
  const bolsa = reserva.bolsa!
  const { corto, detalle } = explicarPedido(reserva)
  const activa = reserva.estado === 'activa'
  const faltaPagar = activa && Boolean(reserva.pagarHasta)
  const porRecoger = activa && !faltaPagar
  const porCalificar = reserva.estado === 'entregada' && !reserva.calificacion
  const chip = !activa
    ? reserva.estado === 'entregada'
      ? 'bg-brand-soft text-brand-dark'
      : 'bg-surface text-muted-foreground'
    : faltaPagar || reserva.estadoPago === 'verificando'
      ? 'bg-ambar-soft text-ambar-ink'
      : 'bg-brand text-primary-foreground'

  return (
    <li className="min-w-0">
      <Enlace to={`/reserva/${reserva.id}${porCalificar ? '?calificar=1' : ''}`} className="tap flex min-w-0 items-center gap-3 rounded-3xl border border-border bg-card p-3 shadow-suave">
        <Foto src={bolsa.imagen} alt="" className={`size-20 shrink-0 rounded-2xl object-cover ${activa ? '' : 'grayscale'}`} />
        <div className="min-w-0 flex-1 space-y-1">
          {/* En «Por recoger» el título de la sección ya lo dice. */}
          {!porRecoger && <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${chip}`}>{corto}</span>}
          <p className="truncate text-base font-bold text-ink">{queLleva(reserva.cantidad, bolsa.titulo)}</p>
          <p className="truncate text-sm text-muted-foreground">
            {bolsa.vendedor.nombre} · Bs {reserva.total}
          </p>
          <p className="truncate text-sm font-semibold text-ink">
            {porRecoger ? (
              <>
                <span className="font-mono font-extrabold tracking-widest text-brand-dark">{reserva.codigo}</span> · {cuandoRecoge(bolsa).toLowerCase()}
              </>
            ) : activa ? (
              detalle
            ) : porCalificar ? (
              <span className="inline-flex items-center gap-1 text-ambar-ink">
                <Star className="size-4 fill-ambar text-ambar" aria-hidden /> Califica tu pedido
              </span>
            ) : (
              reserva.fecha
            )}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Enlace>
    </li>
  )
}

export default function Pedidos() {
  const { reservas, cargando, errorRed, actualizadoEn, refrescar } = useStore()
  const usuario = useUsuario()
  const visibles = reservas.filter((r) => r.bolsa)
  const activas = visibles.filter((r) => r.estado === 'activa')
  const anteriores = visibles.filter((r) => r.estado !== 'activa')

  useTitulo('Mis pedidos · Caserita', 'Tus pedidos por recoger, con su código, y los anteriores.')
  // Con pedidos en pie, la lista se entera sola si entra un pago o el negocio entrega.
  useSondeo(activas.length > 0, INTERVALO_SONDEO_MS * 2)

  const secciones = [
    { titulo: 'Por recoger', pedidos: activas },
    { titulo: 'Anteriores', pedidos: anteriores },
  ].filter((s) => s.pedidos.length > 0)

  return (
    <div className="pagina space-y-6 pb-8 pt-5">
      <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Mis pedidos</h1>

      {usuario.comidasRescatadas > 0 && (
        <p className="rounded-2xl bg-brand-soft p-4 text-sm font-semibold text-brand-dark lg:max-w-xl">
          Llevas {usuario.comidasRescatadas} {usuario.comidasRescatadas === 1 ? 'comida rescatada' : 'comidas rescatadas'}
          {usuario.bsAhorrados > 0 && ` y Bs ${usuario.bsAhorrados} ahorrados`}.
        </p>
      )}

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
          <Vacio icono={<Receipt className="size-8" aria-hidden />} titulo="Todavía no reservaste nada">
            <div className="mt-5">
              <LinkButton to="/" variant="brand">
                Ver qué hay cerca
              </LinkButton>
            </div>
          </Vacio>
        ))}

      {secciones.map(({ titulo, pedidos }) => (
        <section key={titulo} className="space-y-3">
          <h2 className="text-lg font-extrabold text-ink">{titulo}</h2>
          <ul className="rejilla !gap-3 [--tarjeta:24rem]">
            {pedidos.map((r) => (
              <Fila key={r.id} reserva={r} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
