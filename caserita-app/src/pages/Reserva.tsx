import { useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Check, ChevronRight, CircleHelp, Loader, Navigation, QrCode, Send, Star, X } from 'lucide-react'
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
import Foto from '../components/Foto'
import Hoja from '../components/Hoja'
import ModalPagoQr from '../components/ModalPagoQr'
import { ATAJO, TARJETA } from '../components/estilos'
import { Button, Cabecera, Enlace, EnlaceExterno, GhostButton, LinkButton, Skeleton, Vacio } from '../components/ui'

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="shrink-0 text-base text-muted-foreground">{nombre}</dt>
      <dd className="min-w-0 text-right text-base font-semibold text-ink">{children}</dd>
    </div>
  )
}

/** El corte del boleto: una raya punteada con una muesca a cada lado. */
function Corte() {
  return (
    <div className="relative border-t-2 border-dashed border-border" aria-hidden>
      <span className="absolute -left-3 -top-3 size-6 rounded-full border border-border bg-background" />
      <span className="absolute -right-3 -top-3 size-6 rounded-full border border-border bg-background" />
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
  const [cancelando, setCancelando] = useState(false)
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

  const cancelar = () => cancelarReserva(reserva.id).then(() => mostrarToast('Pedido cancelado'))

  const atajos = [
    porRecoger && (
      <a key="codigo" href={enlaceWhatsApp(celularDe(datosCliente().telefono), mensajeDelPedido(reserva))} target="_blank" rel="noreferrer" className={ATAJO}>
        <Send aria-hidden />
        Enviarme el código
      </a>
    ),
    porRecoger && !pagado && !verificando && hayQrPara(reserva.total, qrAutomatico) && (
      <button key="qr" type="button" onClick={() => setPagando(true)} className={ATAJO}>
        <QrCode aria-hidden />
        Pagar con QR
      </button>
    ),
    WHATSAPP_CASERITA && (
      <a
        key="ayuda"
        href={enlaceWhatsApp(WHATSAPP_CASERITA, `Hola, necesito ayuda con mi pedido ${reserva.codigo} de ${vendedor.nombre} en Caserita.`)}
        target="_blank"
        rel="noreferrer"
        className={ATAJO}
      >
        <CircleHelp aria-hidden />
        Ayuda
      </a>
    ),
  ].filter(Boolean)

  return (
    // Computadora: el boleto a la izquierda y lo que se puede hacer a la derecha.
    <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-10 lg:space-y-0">
      <div className="space-y-5">
        <div className="flex flex-col items-center text-center">
          <span
            className={`grid size-16 place-items-center rounded-full ${recien ? 'animate-pop' : ''} ${
              verificando || faltaPagar ? 'bg-ambar-soft text-ambar-ink' : enPie ? 'bg-brand text-primary-foreground' : 'bg-surface text-muted-foreground'
            }`}
          >
            {verificando ? (
              <Loader className="size-8 animate-spin" aria-hidden />
            ) : faltaPagar ? (
              <QrCode className="size-8" aria-hidden />
            ) : enPie ? (
              <Check className="size-8" strokeWidth={3} aria-hidden />
            ) : (
              <X className="size-8" strokeWidth={3} aria-hidden />
            )}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold text-ink">{titulo}</h2>
          <p className="mt-0.5 text-base text-muted-foreground">{detalle}</p>
        </div>

        {/* El boleto: qué es y, mientras se pueda recoger, su código en grande. */}
        <section className={TARJETA}>
          <Enlace to={`/negocio/${vendedor.id}`} className="tap flex items-center gap-4 p-4 hover:bg-surface">
            <Foto src={bolsa.imagen} alt="" className={`size-16 shrink-0 rounded-2xl object-cover ${seCayo ? 'grayscale' : ''}`} />
            <span className="min-w-0 flex-1">
              <b className="line-clamp-2 text-base font-bold leading-snug text-ink">{queLleva(reserva.cantidad, bolsa.titulo)}</b>
              <span className="block truncate text-sm text-muted-foreground">{vendedor.nombre}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
          </Enlace>
          <Corte />
          {porRecoger && (
            <div className="px-5 pb-1 pt-5 text-center">
              <p className="text-sm text-muted-foreground">Tu código</p>
              <p className="font-mono text-5xl font-extrabold tracking-[0.2em] text-brand-dark [margin-right:-0.2em]">{reserva.codigo}</p>
            </div>
          )}
          <dl className="px-5 py-2">
            <Dato nombre="Recojo">
              {reserva.fecha} · {bolsa.recojoInicio}–{bolsa.recojoFin}
            </Dato>
            <Dato nombre="Lugar">
              {vendedor.direccion}
              {km !== null && porRecoger && <span className="block text-sm text-ubicacion">{textoDistancia(km, !lugar?.exacto)}</span>}
            </Dato>
            <Dato nombre="Pago">
              {reserva.metodoPago === 'qr' ? 'QR' : 'Efectivo'}
              {(activa || entregada || pagado) && <span className={pagado ? 'text-brand' : ''}> · {ETIQUETA_ESTADO[reserva.estadoPago].toLowerCase()}</span>}
            </Dato>
            <Dato nombre="Total">Bs {reserva.total}</Dato>
            {!porRecoger && <Dato nombre="Código">{reserva.codigo}</Dato>}
          </dl>
        </section>
      </div>

      <div className="space-y-4 lg:sticky lg:top-[calc(var(--franja,0px)+var(--barra)+1.5rem)]">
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
        {faltaPagar && !verificando && (
          <Button full onClick={() => setPagando(true)}>
            <QrCode className="size-5" aria-hidden /> Pagar con QR · Bs {reserva.total}
          </Button>
        )}
        {verificando && (
          <Button full onClick={() => setPagando(true)}>
            Ver cómo va el pago
          </Button>
        )}
        {porRecoger && !verificando && (
          <EnlaceExterno href={comoLlegar(vendedor)} variant="brand">
            <Navigation className="size-5" aria-hidden /> Cómo llegar
          </EnlaceExterno>
        )}
        {entregada && (
          <Button full onClick={() => setCalificando(true)}>
            <Star className="size-5" aria-hidden />
            {reserva.calificacion ? `Le diste ${reserva.calificacion.estrellas} de 5 · cambiar` : 'Calificar'}
          </Button>
        )}
        {seCayo && bolsa.enVenta && bolsa.disponibles > 0 && (
          <LinkButton to={`/bolsa/${bolsa.id}`} variant="brand">
            Reservar otra vez
          </LinkButton>
        )}

        {atajos.length > 0 && <div className={`flex gap-3 ${atajos.length === 1 ? '[&>*]:min-h-14 [&>*]:flex-row' : ''}`}>{atajos}</div>}

        {porRecoger && <ActivarAvisos para="pedidos" titulo="¿Te avisamos si cambia algo?" />}

        {activa && !pagado && (
          <button type="button" onClick={() => setCancelando(true)} className="tap mx-auto block min-h-12 px-4 text-base font-semibold text-destructive">
            Cancelar pedido
          </button>
        )}
      </div>

      {cancelando && (
        <Hoja titulo="¿Cancelar tu pedido?" onCerrar={() => setCancelando(false)}>
          <Cancelar onSi={cancelar} onCerrar={() => setCancelando(false)} />
        </Hoja>
      )}
      {pagando && activa && !pagado && <ModalPagoQr reserva={reserva} onCerrar={() => setPagando(false)} />}
      {calificando && entregada && <Calificar reserva={reserva} onCerrar={() => setCalificando(false)} />}
    </div>
  )
}

/** Cancelar no tiene vuelta: el botón fácil de tocar es el de quedarse con el pedido. */
function Cancelar({ onSi, onCerrar }: { onSi: () => Promise<unknown>; onCerrar: () => void }) {
  const [enviando, setEnviando] = useState(false)
  const si = async () => {
    setEnviando(true)
    await onSi().catch(() => undefined) // el aviso del error ya salió
    onCerrar()
  }
  return (
    <div className="space-y-4">
      <p className="text-base text-ink">La comida vuelve a la venta.</p>
      <div className="grid grid-cols-2 gap-3">
        <GhostButton onClick={() => void si()} disabled={enviando} className="!text-destructive">
          {enviando ? 'Cancelando…' : 'Sí, cancelar'}
        </GhostButton>
        <Button onClick={onCerrar} disabled={enviando}>
          No
        </Button>
      </div>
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
