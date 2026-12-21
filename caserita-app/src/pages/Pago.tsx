import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { useTitulo } from '../lib/useTitulo'
import PanelPagoQr from '../components/PanelPagoQr'
import { Button, Cabecera, LinkButton, Skeleton, Vacio } from '../components/ui'

export default function Pago() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { reservaPorId, cargando, errorRed, refrescar } = useStore()
  const reserva = reservaPorId(id)

  useTitulo('Pagar con QR · Caserita')

  // Apenas entra el pago, o si el pedido ya se cerró, sigue la pantalla del pedido: ahí está su código o qué pasó.
  const pagado = reserva?.estadoPago === 'pagado'
  if (reserva?.bolsa && (pagado || reserva.estado !== 'activa')) return <Navigate to={`/reserva/${reserva.id}`} replace state={{ recien: pagado }} />

  const alPedido = () => navigate(`/reserva/${id}`, { replace: true, viewTransition: true })

  return (
    <div className="pagina space-y-4 pb-10 pt-3">
      <Cabecera titulo="Pagar con QR" volverA="/pedidos" />
      {reserva?.bolsa ? (
        <div className="mx-auto max-w-md">
          <PanelPagoQr reserva={reserva} onPagarAlRecoger={alPedido} />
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
