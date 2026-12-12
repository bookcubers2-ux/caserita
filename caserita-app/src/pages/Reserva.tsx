import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Check, Loader, MapPin, QrCode, Star, X } from 'lucide-react'
import { useSondeo, useStore, useUsuario } from '../store'
import { explicarPedido } from '../lib/explicarPedido'
import { plural } from '../lib/texto'
import { useTitulo } from '../lib/useTitulo'
import { etiquetaRecojo } from '../lib/horarios'
import { ETIQUETA_ESTADO, hayQrPara, INTERVALO_SONDEO_MS } from '../services/pago'
import ModalPagoQr from '../components/ModalPagoQr'
import Calificar from '../components/Calificar'
import { PedidoNoEncontrado } from './NoEncontrado'
import { Button, CodigoBox, EcoBadge, EnlaceExterno, GhostButton, LinkButton, Skeleton } from '../components/ui'

export default function Reserva() {
  const { id } = useParams()
  const { reservaPorId, cargando, qrAutomatico } = useStore()
  const usuario = useUsuario()
  const [abrirPago, setAbrirPago] = useState(false)
  const [abrirCalificar, setAbrirCalificar] = useState(false)
  const reserva = id ? reservaPorId(id) : undefined

  useTitulo(`${reserva ? explicarPedido(reserva).titulo : cargando ? 'Tu pedido' : 'Pedido no encontrado'} · Caserita`)

  // Si el pago está en revisión, esta pantalla se entera sola cuando se acepte.
  useSondeo(reserva?.estadoPago === 'verificando' || reserva?.estado === 'activa', INTERVALO_SONDEO_MS * 2)

  if (cargando || (reserva && !reserva.bolsa)) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-10">
        <Skeleton className="mx-auto size-20 rounded-full" />
        <Skeleton className="mx-auto h-6 w-40" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    )
  }

  if (!reserva || !reserva.bolsa) return <PedidoNoEncontrado />

  const { bolsa } = reserva
  const { titulo, detalle } = explicarPedido(reserva)
  const pagado = reserva.estadoPago === 'pagado'
  const entregada = reserva.estado === 'entregada'
  const activa = reserva.estado === 'activa'
  const verificando = activa && reserva.estadoPago === 'verificando'
  const faltaPagar = activa && Boolean(reserva.pagarHasta)
  const enPie = entregada || (activa && !faltaPagar)
  const seCayo = reserva.estado === 'cancelada' || reserva.estado === 'vencida'

  return (
    <div className="animate-rise mx-auto max-w-md space-y-6 px-4 pb-10 pt-10 lg:pt-14">
      <div className="flex flex-col items-center text-center">
        <span
          className={`animate-pop grid size-20 place-items-center rounded-full ${
            verificando || faltaPagar
              ? 'bg-ambar-soft text-ambar-ink'
              : enPie
                ? 'bg-brand text-primary-foreground'
                : 'bg-surface text-muted-foreground'
          }`}
        >
          {verificando ? (
            <Loader className="size-10 animate-spin" aria-hidden />
          ) : faltaPagar ? (
            <QrCode className="size-10" aria-hidden />
          ) : enPie ? (
            <Check className="size-10" strokeWidth={3} aria-hidden />
          ) : (
            <X className="size-10" strokeWidth={3} aria-hidden />
          )}
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-ink">{titulo}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{detalle}</p>
      </div>

      {enPie && <CodigoBox codigo={reserva.codigo} />}

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Puesto</span>
          <span className="min-w-0 truncate text-sm font-bold text-ink">{bolsa.vendedor.nombre}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Qué</span>
          <span className="min-w-0 truncate text-sm font-bold text-ink">{bolsa.titulo}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Recojo</span>
          <span className="text-sm font-bold text-ink">
            {etiquetaRecojo(bolsa)} · {bolsa.distanciaKm} km
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Dónde</span>
          <span className="min-w-0 text-right text-sm font-bold text-ink">{bolsa.vendedor.direccion}</span>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="text-sm text-muted-foreground">
            {reserva.metodoPago === 'qr' ? 'Pago con QR' : 'Pago en efectivo al recoger'}
          </span>
          <span className={`text-sm font-extrabold ${pagado ? 'text-brand' : 'text-ink'}`}>
            Bs {reserva.total}
            {(activa || entregada || pagado) && ` · ${ETIQUETA_ESTADO[reserva.estadoPago].toLowerCase()}`}
          </span>
        </div>
        {pagado && reserva.referenciaPago && (
          <p className="text-right font-mono text-xs text-muted-foreground">{reserva.referenciaPago}</p>
        )}
      </div>

      {enPie && <EcoBadge texto={`Llevas ${plural(usuario.comidasEsteMes, 'comida rescatada', 'comidas rescatadas')} este mes`} />}

      <div className="space-y-3">
        {faltaPagar && (
          <Button full onClick={() => setAbrirPago(true)}>
            <QrCode className="size-5" aria-hidden /> Pagar con QR ahora
          </Button>
        )}
        {activa && !faltaPagar && (
          <EnlaceExterno
            href={`https://www.google.com/maps/dir/?api=1&destination=${bolsa.vendedor.lat},${bolsa.vendedor.lng}`}
            variant="brand"
          >
            <MapPin className="size-5" aria-hidden /> Cómo llegar
          </EnlaceExterno>
        )}
        {activa && !faltaPagar && !pagado && !verificando && hayQrPara(reserva.total, qrAutomatico) && (
          <GhostButton full onClick={() => setAbrirPago(true)}>
            <QrCode className="size-5" aria-hidden /> Prefiero pagar ahora con QR
          </GhostButton>
        )}
        {verificando && (
          <GhostButton full onClick={() => setAbrirPago(true)}>
            <Loader className="size-5 animate-spin" aria-hidden /> Ver estado del pago
          </GhostButton>
        )}
        {entregada && (
          <Button full onClick={() => setAbrirCalificar(true)}>
            <Star className="size-5" aria-hidden />{' '}
            {reserva.calificacion ? `Tu calificación: ${reserva.calificacion.estrellas}/5 · cambiar` : 'Calificar a la casera'}
          </Button>
        )}
        {seCayo && bolsa.enVenta && bolsa.disponibles > 0 && (
          <LinkButton to={`/bolsa/${bolsa.id}`} variant="brand">
            Reservar otra vez
          </LinkButton>
        )}
        <LinkButton to="/pedidos">Ver mis pedidos</LinkButton>
      </div>

      {abrirPago && activa && <ModalPagoQr reserva={reserva} onCerrar={() => setAbrirPago(false)} />}
      {abrirCalificar && <Calificar reserva={reserva} onCerrar={() => setAbrirCalificar(false)} />}
    </div>
  )
}
