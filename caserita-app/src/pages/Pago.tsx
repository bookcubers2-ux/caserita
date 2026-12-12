import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { cuandoRecoge, queLleva } from '../lib/producto'
import { useTitulo } from '../lib/useTitulo'
import PanelPagoQr from '../components/PanelPagoQr'
import { Button, Cabecera, LinkButton, Skeleton, Vacio } from '../components/ui'

export default function Pago() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { reservaPorId, cargando, errorRed, refrescar } = useStore()
  const reserva = reservaPorId(id)

  useTitulo('Pagar con QR · Caserita')

  // Se le pasó la hora, lo canceló o ya se entregó: la pantalla del pedido explica qué pasó.
  if (reserva?.bolsa && reserva.estado !== 'activa') return <Navigate to={`/reserva/${reserva.id}`} replace />

  const alPedido = () => navigate(`/reserva/${id}`, { replace: true, viewTransition: true })

  return (
    <div className="pagina space-y-4 pb-10 pt-3">
      <Cabecera titulo="Pagar con QR" volverA="/pedidos" />
      {reserva?.bolsa ? (
        <div className="lg:grid lg:max-w-4xl lg:grid-cols-2 lg:items-start lg:gap-8">
          <PanelPagoQr reserva={reserva} onPagado={alPedido} onPagarAlRecoger={alPedido} />
          <dl className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card px-5 shadow-suave lg:mt-0">
            {[
              ['Negocio', reserva.bolsa.vendedor.nombre],
              ['Qué', queLleva(reserva.cantidad, reserva.bolsa.titulo)],
              ['Cuándo', cuandoRecoge(reserva.bolsa)],
              ['Dónde', reserva.bolsa.vendedor.direccion],
            ].map(([nombre, valor]) => (
              <div key={nombre} className="flex items-start justify-between gap-4 py-3">
                <dt className="shrink-0 text-sm text-muted-foreground">{nombre}</dt>
                <dd className="min-w-0 text-right text-sm font-bold text-ink">{valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : cargando ? (
        <div className="space-y-4">
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-12 rounded-2xl" />
        </div>
      ) : errorRed ? (
        <Vacio titulo="No pudimos cargar tu pedido">
          <p className="mt-1 text-sm text-muted-foreground">Parece que no hay señal. Revisa tu conexión y vuelve a intentar.</p>
          <Button full className="mt-5" onClick={() => void refrescar()}>
            Reintentar
          </Button>
        </Vacio>
      ) : (
        <Vacio titulo="No encontramos este pedido">
          <p className="mt-1 text-sm text-muted-foreground">Cada pedido se ve solo en el celular y el navegador donde lo reservaste.</p>
          <div className="mt-5">
            <LinkButton to="/pedidos" variant="brand">
              Ver mis pedidos
            </LinkButton>
          </div>
        </Vacio>
      )}
    </div>
  )
}
