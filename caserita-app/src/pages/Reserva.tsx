import { useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Check, Download, Loader, MessageCircle, Navigation, QrCode, Send, Share2, Star, X } from 'lucide-react'
import type { ReservaConBolsa } from '../types'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { useSondeo, useStore } from '../store'
import { useLugar } from '../lugar'
import { celularDe, enlaceWhatsApp } from '../lib/celular'
import { datosCliente } from '../lib/cliente'
import { compartir } from '../lib/compartir'
import { explicarPedido } from '../lib/explicarPedido'
import { textoDistancia } from '../lib/geo'
import { horaCorta } from '../lib/horarios'
import { esIphone, instalar, usePuedeInstalar, yaInstalada } from '../lib/instalar'
import { comoLlegar, queLleva, textoRecojo } from '../lib/producto'
import { useTitulo } from '../lib/useTitulo'
import { ETIQUETA_ESTADO, hayQrPara, INTERVALO_SONDEO_MS } from '../services/pago'
import Calificar from '../components/Calificar'
import Confirmar from '../components/Confirmar'
import ModalPagoQr from '../components/ModalPagoQr'
import { Button, Cabecera, CodigoBox, Enlace, EnlaceExterno, GhostButton, LinkButton, Skeleton, Vacio } from '../components/ui'

function Paso({ hecho, actual, titulo, children }: { hecho: boolean; actual?: boolean; titulo: string; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      <span aria-hidden className="absolute bottom-0 left-[0.6875rem] top-6 w-0.5 bg-border [li:last-child>&]:hidden" />
      <span
        className={`relative grid size-6 shrink-0 place-items-center rounded-full ${
          hecho ? 'bg-brand text-primary-foreground' : actual ? 'border-2 border-ambar bg-ambar-soft' : 'border-2 border-border bg-card'
        }`}
      >
        {hecho && <Check className="size-4" strokeWidth={3} aria-hidden />}
      </span>
      <div className="min-w-0">
        <p className="text-base font-bold leading-6 text-ink">{titulo}</p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </li>
  )
}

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
  const { qrAutomatico, cancelarReserva, mostrarToast } = useStore()
  const { lugar, distanciaA } = useLugar()
  const puedeInstalar = usePuedeInstalar()
  const [pagando, setPagando] = useState(false)
  const [calificando, setCalificando] = useState(false)
  const [preguntando, setPreguntando] = useState<'cancelar' | null>(null)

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
      {activa && (
        <ol className="rounded-3xl border border-border bg-card p-5 shadow-suave">
          <Paso hecho titulo="Reservado">
            {queLleva(reserva.cantidad, bolsa.titulo)}
          </Paso>
          <Paso hecho={pagado} actual={!pagado} titulo={pagado ? 'Pagado con QR' : faltaPagar ? 'Falta pagar' : verificando ? 'Revisando tu pago' : 'Pagas al recoger'}>
            {pagado
              ? `Bs ${reserva.total}. No tienes que pagar nada en el negocio.`
              : faltaPagar
                ? `Bs ${reserva.total} con QR, hasta las ${horaCorta(reserva.pagarHasta!)}.`
                : verificando
                  ? 'Te avisamos aquí en cuanto lo confirmemos.'
                  : `Bs ${reserva.total} en efectivo. Lleva el monto justo si puedes.`}
          </Paso>
          <Paso hecho={false} actual={porRecoger && pagado} titulo={textoRecojo(bolsa)}>
            {vendedor.nombre}, {vendedor.direccion}. Cuando te lo entreguen, el negocio lo marca y aquí podrás calificarlo.
          </Paso>
        </ol>
      )}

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

      {enPie && (recien || entregada) && (
        <section className="space-y-3 rounded-3xl bg-brand-soft p-5">
          <p className="text-base font-bold text-brand-dark">¿Conoces a alguien a quien le sirva?</p>
          <p className="text-sm text-brand-dark">Mientras más vecinos reserven, más negocios publican lo que les sobra.</p>
          <GhostButton full onClick={() => compartir('Rescaté comida del día con descuento en Caserita. Mira qué hay hoy:', '/')}>
            <Share2 className="size-5" aria-hidden /> Compartir Caserita
          </GhostButton>
          {!yaInstalada && puedeInstalar && (
            <GhostButton full onClick={() => void instalar()}>
              <Download className="size-5" aria-hidden /> Poner Caserita en mi celular
            </GhostButton>
          )}
          {!yaInstalada && !puedeInstalar && esIphone && (
            <p className="text-sm text-brand-dark">Para tener tu código a un toque: en Safari toca Compartir y luego «Agregar a inicio».</p>
          )}
        </section>
      )}

     </div>

      {pagando && activa && <ModalPagoQr reserva={reserva} onCerrar={() => setPagando(false)} />}
      {calificando && <Calificar reserva={reserva} onCerrar={() => setCalificando(false)} />}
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
