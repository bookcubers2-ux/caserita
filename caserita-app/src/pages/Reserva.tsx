import { useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Check, Loader, MessageCircle, Navigation, QrCode, Send, Star, X } from 'lucide-react'
import type { ReservaConBolsa } from '../types'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { useSondeo, useStore } from '../store'
import { useLugar } from '../lugar'
import { celularDe, enlaceWhatsApp } from '../lib/celular'
import { datosCliente } from '../lib/cliente'
import { explicarPedido, puedeResponder } from '../lib/explicarPedido'
import { textoDistancia } from '../lib/geo'
import { comoLlegar, queLleva } from '../lib/producto'
import { useTitulo } from '../lib/useTitulo'
import { ETIQUETA_ESTADO, hayQrPara, INTERVALO_SONDEO_MS } from '../services/pago'
import Calificar from '../components/Calificar'
import { ActivarAvisos } from '../components/Avisos'
import Confirmar from '../components/Confirmar'
import ModalPagoQr from '../components/ModalPagoQr'
import { Button, Cabecera, CodigoBox, Enlace, EnlaceExterno, GhostButton, LinkButton, Skeleton, Vacio } from '../components/ui'

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-muted-foreground">{nombre}</dt>
      <dd className="min-w-0 text-right text-sm font-bold text-ink">{children}</dd>
    </div>
  )
}

/**
 * Todo lo del pedido en un mensaje para mandárselo a sí mismo por WhatsApp: el pedido se ve solo
 * en este navegador, y así no lo pierde si después abre Caserita desde otro lado.
 */
function mensajeDelPedido(r: ReservaConBolsa): string {
  const b = r.bolsa!
  return [
    'Mi pedido de Caserita',
    `Código: ${r.codigo}`,
    `${queLleva(r.cantidad, b.titulo)}, de ${b.vendedor.nombre}`,
    `Recoger de ${b.recojoInicio} a ${b.recojoFin}`,
    `Dónde: ${b.vendedor.direccion}`,
    r.estadoPago === 'pagado' ? `Ya está pagado: Bs ${r.total}` : `Pago al recoger: Bs ${r.total} en efectivo`,
    `Cómo llegar: ${comoLlegar(b.vendedor)}`,
  ].join('\n')
}

function Pedido({ reserva, recien }: { reserva: ReservaConBolsa; recien: boolean }) {
  const { qrAutomatico, cancelarReserva, mostrarToast, responderRecogio } = useStore()
  const { lugar, distanciaA } = useLugar()
  const [pagando, setPagando] = useState(false)
  // Desde el aviso «¿Qué tal estuvo?» del inicio o de Mis pedidos, la hoja de estrellas se abre sola.
  const [calificando, setCalificando] = useState(() => new URLSearchParams(window.location.search).has('calificar'))
  const [preguntando, setPreguntando] = useState<'cancelar' | null>(null)
  const [respondiendo, setRespondiendo] = useState(false)

  const bolsa = reserva.bolsa!
  const { vendedor } = bolsa
  const { titulo, detalle } = explicarPedido(reserva)
  const pagado = reserva.estadoPago === 'pagado'
  const entregada = reserva.estado === 'entregada'
  const activa = reserva.estado === 'activa'
  const verificando = activa && reserva.estadoPago === 'verificando'
  const faltaPagar = activa && Boolean(reserva.pagarHasta)
  const porRecoger = activa && !faltaPagar
  const enPie = entregada || porRecoger
  const seCayo = reserva.estado === 'cancelada' || reserva.estado === 'vencida'
  const km = distanciaA(vendedor)
  // Pagaba en efectivo y el negocio dice que no vino: se le pregunta a él.
  const preguntaRecogio = puedeResponder(reserva)

  const responder = async (si: boolean) => {
    setRespondiendo(true)
    try {
      await responderRecogio(reserva.id, si)
      mostrarToast('Gracias por avisar')
    } catch {
      // El aviso del error ya salió.
    }
    setRespondiendo(false)
  }

  const cancelar = () => cancelarReserva(reserva.id).then(() => mostrarToast('Pedido cancelado. La comida volvió a la venta'))

  return (
    // Computadora: el código y lo que toca hacer a la izquierda; los pasos y los datos a la derecha.
    <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-10 lg:space-y-0">
     <div className="space-y-5 lg:sticky lg:top-[calc(var(--franja,0px)+var(--barra)+1.5rem)]">
      <div className="flex flex-col items-center text-center">
        <span
          className={`grid size-20 place-items-center rounded-full ${recien ? 'animate-pop' : ''} ${
            verificando || faltaPagar ? 'bg-ambar-soft text-ambar-ink' : enPie ? 'bg-brand text-primary-foreground' : 'bg-surface text-muted-foreground'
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
        <h2 className="mt-4 text-2xl font-extrabold text-ink">{titulo}</h2>
        <p className="mt-1 text-base text-muted-foreground">{detalle}</p>
      </div>

      {preguntaRecogio && (
        <div className="grid grid-cols-2 gap-3">
          <GhostButton disabled={respondiendo} onClick={() => void responder(false)}>
            No fui
          </GhostButton>
          <Button disabled={respondiendo} onClick={() => void responder(true)}>
            Sí, lo recogí
          </Button>
        </div>
      )}

      {porRecoger && (
        <div className="space-y-3">
          <CodigoBox codigo={reserva.codigo} />
          <EnlaceExterno href={enlaceWhatsApp(celularDe(datosCliente().telefono), mensajeDelPedido(reserva))}>
            <Send className="size-5" aria-hidden /> Mandarme el código por WhatsApp
          </EnlaceExterno>
        </div>
      )}

      {faltaPagar && (
        <Button full onClick={() => setPagando(true)}>
          <QrCode className="size-5" aria-hidden /> Pagar Bs {reserva.total} con QR
        </Button>
      )}
      {porRecoger && (
        <EnlaceExterno href={comoLlegar(vendedor)} variant="brand">
          <Navigation className="size-5" aria-hidden /> Cómo llegar
        </EnlaceExterno>
      )}
      {porRecoger && <ActivarAvisos para="pedidos" titulo="¿Te avisamos si cambia algo?" />}
      {entregada && (
        <Button full onClick={() => setCalificando(true)}>
          <Star className="size-5" aria-hidden />
          {reserva.calificacion ? `Le diste ${reserva.calificacion.estrellas} de 5 · cambiar` : 'Calificar al negocio'}
        </Button>
      )}
      {seCayo && bolsa.enVenta && bolsa.disponibles > 0 && (
        <LinkButton to={`/bolsa/${bolsa.id}`} variant="brand">
          Reservar otra vez
        </LinkButton>
      )}
     </div>

     <div className="space-y-5">

      <dl className="divide-y divide-border rounded-3xl border border-border bg-card px-5 shadow-suave">
        <Dato nombre="Negocio">
          <Enlace to={`/negocio/${vendedor.id}`} className="text-brand-dark underline underline-offset-4">
            {vendedor.nombre}
          </Enlace>
        </Dato>
        <Dato nombre="Qué">{queLleva(reserva.cantidad, bolsa.titulo)}</Dato>
        <Dato nombre="Cuándo">
          {reserva.fecha} · {bolsa.recojoInicio}–{bolsa.recojoFin}
        </Dato>
        <Dato nombre="Dónde">
          {vendedor.direccion}
          {km !== null && <span className="block font-semibold text-ubicacion">{textoDistancia(km, !lugar?.exacto)}</span>}
        </Dato>
        {!porRecoger && <Dato nombre="Código">{reserva.codigo}</Dato>}
        <Dato nombre={reserva.metodoPago === 'qr' ? 'Pago con QR' : 'Pago en efectivo'}>
          <span className={pagado ? 'text-brand' : ''}>
            Bs {reserva.total}
            {(activa || entregada || pagado) && ` · ${ETIQUETA_ESTADO[reserva.estadoPago].toLowerCase()}`}
          </span>
        </Dato>
      </dl>

      {preguntando === 'cancelar' && (
        <Confirmar
          pregunta="¿Cancelar este pedido? La comida vuelve a la venta para otra persona."
          si="Sí, cancelar"
          no="No, lo quiero"
          onSi={cancelar}
          onCerrar={() => setPreguntando(null)}
          peligro
        />
      )}

      {!preguntando && (
        <div className="space-y-3">
          {porRecoger && !pagado && !verificando && hayQrPara(reserva.total, qrAutomatico) && (
            <GhostButton full onClick={() => setPagando(true)}>
              <QrCode className="size-5" aria-hidden /> Prefiero pagar ahora con QR
            </GhostButton>
          )}
          {verificando && (
            <GhostButton full onClick={() => setPagando(true)}>
              <Loader className="size-5 animate-spin" aria-hidden /> Ver cómo va el pago
            </GhostButton>
          )}
          {WHATSAPP_CASERITA && (
            <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, `Hola, necesito ayuda con mi pedido ${reserva.codigo} de ${vendedor.nombre} en Caserita.`)}>
              <MessageCircle className="size-5" aria-hidden /> Ayuda por WhatsApp
            </EnlaceExterno>
          )}
          {activa && !pagado && (
            <button
              type="button"
              onClick={() => setPreguntando('cancelar')}
              className="tap mx-auto block min-h-12 px-4 text-base font-semibold text-destructive underline underline-offset-4"
            >
              Cancelar pedido
            </button>
          )}
        </div>
      )}


     </div>

      {pagando && activa && !pagado && <ModalPagoQr reserva={reserva} onCerrar={() => setPagando(false)} />}
      {calificando && entregada && <Calificar reserva={reserva} onCerrar={() => setCalificando(false)} />}
    </div>
  )
}

export default function Reserva() {
  const { id } = useParams()
  const recien = Boolean((useLocation().state as { recien?: boolean } | null)?.recien)
  const { reservaPorId, cargando, errorRed, refrescar } = useStore()
  const reserva = reservaPorId(id)

  useTitulo(`${reserva ? explicarPedido(reserva).titulo : 'Tu pedido'} · Caserita`)
  // Con el pedido en pie, esta pantalla se entera sola cuando entra el pago o el negocio lo entrega.
  useSondeo(reserva?.estado === 'activa', INTERVALO_SONDEO_MS * 2)

  return (
    <div className="pagina max-w-xl space-y-4 pb-10 pt-3 lg:max-w-6xl">
      <Cabecera titulo="Tu pedido" volverA="/pedidos" />
      {reserva?.bolsa ? (
        <Pedido reserva={reserva} recien={recien} />
      ) : cargando ? (
        <div className="space-y-4">
          <Skeleton className="mx-auto size-20 rounded-full" />
          <Skeleton className="mx-auto h-7 w-44" />
          <Skeleton className="h-44 rounded-3xl" />
        </div>
      ) : errorRed ? (
        <Vacio titulo="No pudimos cargar tu pedido">
          <p className="mt-1 text-sm text-muted-foreground">Parece que no hay señal. Tu pedido sigue en pie: revisa tu conexión y vuelve a intentar.</p>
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
