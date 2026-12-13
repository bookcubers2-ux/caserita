import { useState } from 'react'
import { Banknote, Check, Loader, PackageCheck, Phone, QrCode, Star, X } from 'lucide-react'
import type { ReservaConBolsa } from '../../types'
import { ErrorApi } from '../../services/api'
import { useStore } from '../../store'
import { horaCorta } from '../../lib/horarios'
import { queLleva } from '../../lib/producto'
import { useTitulo } from '../../lib/useTitulo'
import Confirmar from '../../components/Confirmar'
import Foto from '../../components/Foto'
import { Button, GhostButton, LinkButton, Skeleton, Vacio } from '../../components/ui'

const PAGO: Record<string, { texto: string; clase: string }> = {
  pendiente: { texto: 'Cobra en efectivo', clase: 'bg-ambar-soft text-ambar-ink' },
  verificando: { texto: 'Pago en revisión', clase: 'bg-ambar-soft text-ambar-ink' },
  pagado: { texto: 'Ya pagó', clase: 'bg-brand-soft text-brand-dark' },
  rechazado: { texto: 'Cobra en efectivo', clase: 'bg-card text-destructive ring-1 ring-border' },
}
/** Eligió QR y todavía no pagó: puede estar pagando en este momento, así que no se le dice que cobre. */
const FALTA_PAGAR = { texto: 'Falta pagar', clase: PAGO.pendiente.clase }

const QUIEN_CANCELO = {
  vecino: 'Lo canceló el cliente',
  casera: 'Lo cancelaste: no lo tenías',
  caserita: 'Lo canceló el equipo de Caserita',
}

type Entregar = (r: ReservaConBolsa, enEfectivo?: boolean) => Promise<void>

/**
 * Qué pasa si dice que no lo tiene. Cerrado el recojo se pregunta distinto: si el vecino no vino
 * y ella ya botó la comida, también es cierto que "no lo tiene", pero esa venta sí se le paga.
 */
function preguntaNoTengo(r: ReservaConBolsa): string {
  const devolver = `Al cliente se le devuelven Bs ${r.total} y esta venta no se te paga.`
  if (r.estado === 'sin_recoger') return `¿El cliente vino a su hora y tú no tenías su pedido? ${devolver}`
  return `¿Seguro que no tienes este pedido? ${
    r.estadoPago === 'pagado' ? devolver : 'Se cancela y no le cobres nada al cliente.'
  } El producto sale de la venta.`
}

function Pedido({
  r,
  aviso,
  onEntregar,
  onNoTengo,
}: {
  r: ReservaConBolsa
  aviso?: string
  onEntregar: Entregar
  onNoTengo: (r: ReservaConBolsa) => Promise<void>
}) {
  const [preguntando, setPreguntando] = useState<'pago' | 'no-tengo' | null>(null)
  const [enviando, setEnviando] = useState(false)
  const noVino = r.estado === 'sin_recoger'
  const abierto = r.estado === 'activa' || noVino
  // El banco no confirmó este QR: solo ella sabe si al final le pagaron en efectivo.
  const sinConfirmar = r.metodoPago === 'qr' && r.estadoPago !== 'pagado'
  const pago = sinConfirmar && r.estadoPago === 'pendiente' ? FALTA_PAGAR : (PAGO[r.estadoPago] ?? PAGO.pendiente)
  const tel = r.cliente?.telefono?.replace(/\D/g, '')

  const entregar = async (enEfectivo?: boolean) => {
    setEnviando(true)
    await onEntregar(r, enEfectivo)
    setEnviando(false)
    setPreguntando(null)
  }
  return (
    <div className={`rounded-2xl border bg-card p-4 shadow-suave ${abierto ? 'border-brand/40' : 'border-border opacity-80'}`}>
      <div className="flex items-start gap-3">
        {r.bolsa && <Foto src={r.bolsa.imagen} alt="" className="size-14 shrink-0 rounded-xl object-cover" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-mono text-2xl font-extrabold tracking-widest text-brand-dark">{r.codigo}</p>
            {r.estado !== 'cancelada' && (
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${pago.clase}`}>
                {r.estadoPago === 'verificando' && <Loader className="mr-1 inline size-3 animate-spin" aria-hidden />}
                {r.estadoPago === 'pagado' && <Check className="mr-1 inline size-3" aria-hidden />}
                {pago.texto}
              </span>
            )}
          </div>
          <p className="truncate text-base font-bold text-ink">{queLleva(r.cantidad, r.bolsa?.titulo ?? '')}</p>
          <p className="text-sm text-muted-foreground">
            {r.fecha} · Bs {r.total} · {r.metodoPago === 'qr' ? <QrCode className="inline size-3.5" aria-hidden /> : <Banknote className="inline size-3.5" aria-hidden />}{' '}
            {r.metodoPago === 'qr' ? 'QR' : 'efectivo'}
          </p>
          <p className="mt-1 text-base text-ink">
            <b>{r.cliente?.nombre || 'Cliente sin nombre'}</b>
            {tel && (
              <a href={`tel:${tel}`} className="ml-2 inline-flex min-h-11 items-center gap-1 text-brand-dark underline underline-offset-2">
                <Phone className="size-3.5" aria-hidden /> {r.cliente?.telefono}
              </a>
            )}
          </p>
          {r.nota && <p className="mt-1 text-xs italic text-muted-foreground">“{r.nota}”</p>}
          {r.calificacion && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-ambar-ink">
              <Star className="size-3.5 fill-ambar text-ambar" aria-hidden /> {r.calificacion.estrellas}/5
              {r.calificacion.comentario && <span className="font-normal text-muted-foreground"> · {r.calificacion.comentario}</span>}
            </p>
          )}
        </div>
      </div>
      {aviso && (
        <p role="alert" className="mt-3 rounded-2xl bg-ambar-soft p-4 text-sm font-bold text-ambar-ink">
          {aviso}
        </p>
      )}
      {r.pagarHasta && !preguntando && (
        <p className="mt-3 text-sm font-semibold text-ambar-ink">
          Todavía no lo entregues. Si no paga hasta las {horaCorta(r.pagarHasta)}, se cancela solo.
        </p>
      )}
      {noVino && (
        <p className="mt-3 text-sm font-semibold text-ink">
          {r.estadoPago === 'pagado' ? 'No vino a recogerlo. Esta venta se te paga igual.' : 'No vino a recogerlo. No cobraste nada, así que no suma en tu cuenta.'}
        </p>
      )}
      {abierto && preguntando === 'no-tengo' && (
        <div className="mt-3">
          <Confirmar
            pregunta={preguntaNoTengo(r)}
            si={noVino ? 'Sí, devolverle' : 'Sí, no lo tengo'}
            onSi={() => onNoTengo(r)}
            onCerrar={() => setPreguntando(null)}
          />
        </div>
      )}
      {abierto && preguntando === 'pago' && sinConfirmar && (
        <div className="mt-3 space-y-3 rounded-2xl bg-ambar-soft p-4">
          <p className="text-sm font-bold text-ambar-ink">
            El banco todavía no confirma este pago. ¿Te pagó Bs {r.total} en efectivo?
          </p>
          <div className="grid grid-cols-2 gap-3">
            <GhostButton onClick={() => entregar(false)} disabled={enviando}>
              No, pagó con QR
            </GhostButton>
            <Button onClick={() => entregar(true)} disabled={enviando}>
              Sí, en efectivo
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setPreguntando(null)}
            disabled={enviando}
            className="tap mx-auto block min-h-9 text-sm font-semibold text-ambar-ink underline underline-offset-4"
          >
            Todavía no lo entrego
          </button>
        </div>
      )}
      {abierto && preguntando !== 'no-tengo' && !(preguntando === 'pago' && sinConfirmar) && (
        <div className="mt-3 space-y-1">
          <Button full onClick={() => (sinConfirmar ? setPreguntando('pago') : entregar())} disabled={enviando}>
            <PackageCheck className="size-5" aria-hidden /> {enviando ? 'Anotando…' : noVino ? 'Vino tarde y se lo entregué' : 'Entregado'}
          </Button>
          {(!noVino || r.estadoPago === 'pagado') && (
            <button
              type="button"
              onClick={() => setPreguntando('no-tengo')}
              disabled={enviando}
              className="tap mx-auto block min-h-11 px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4"
            >
              {noVino ? 'Sí vino, pero yo no lo tenía' : 'No lo tengo'}
            </button>
          )}
        </div>
      )}
      {r.estado === 'entregada' && (
        <p className="mt-2 text-xs font-bold text-brand-dark">
          <Check className="inline size-3.5" aria-hidden /> Entregado
        </p>
      )}
      {r.estado === 'cancelada' && (
        <p className="mt-2 text-xs font-bold text-muted-foreground">
          <X className="inline size-3.5" aria-hidden /> {QUIEN_CANCELO[r.canceladaPor ?? 'vecino']}
        </p>
      )}
    </div>
  )
}

export default function PedidosPanel() {
  const { pedidosVendedor, panelListo, entregarPedido, rechazarPedido, mostrarToast } = useStore()
  const [aviso, setAviso] = useState<{ id: string; texto: string } | null>(null)

  useTitulo('Pedidos · Caserita para negocios', 'Lo que los clientes reservaron en tu negocio y qué falta entregar.')

  const con = (estado: ReservaConBolsa['estado']) => pedidosVendedor.filter((r) => r.estado === estado)
  const secciones = [
    { titulo: 'Por entregar', pedidos: con('activa') },
    { titulo: 'No vinieron a recoger', pedidos: con('sin_recoger') },
    { titulo: 'Entregados', pedidos: con('entregada') },
    { titulo: 'Cancelados', pedidos: con('cancelada') },
  ].filter((s) => s.pedidos.length > 0)

  const entregar: Entregar = async (r, enEfectivo) => {
    setAviso(null)
    try {
      await entregarPedido(r.id, enEfectivo)
      mostrarToast(`Entregado · ${r.codigo}${r.metodoPago === 'efectivo' || enEfectivo ? ' · cobraste Bs ' + r.total : ''}`)
    } catch (e) {
      // Se queda escrito en el pedido: puede decirle que devuelva plata y el aviso de abajo dura poco.
      setAviso({ id: r.id, texto: e instanceof ErrorApi ? e.message : 'No se pudo anotar. Intenta de nuevo' })
    }
  }
  const noTengo = async (r: ReservaConBolsa) => {
    await rechazarPedido(r.id)
    mostrarToast(`Pedido ${r.codigo} cancelado`)
  }

  return (
    <div className="pagina space-y-5 pb-10 pt-5">
      <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Pedidos</h1>

      <div className="grid grid-cols-2 gap-2 rounded-3xl bg-brand-soft p-5 text-center lg:max-w-md">
        <div>
          <p className="text-2xl font-extrabold text-brand-dark">{con('activa').length}</p>
          <p className="text-sm text-brand-dark">por entregar</p>
        </div>
        <div>
          <p className="text-2xl font-extrabold text-brand-dark">
            Bs {con('entregada').filter((r) => r.fecha === 'Hoy').reduce((s, r) => s + r.total, 0)}
          </p>
          <p className="text-sm text-brand-dark">entregado hoy</p>
        </div>
      </div>

      {!panelListo && <Skeleton className="h-40 rounded-3xl lg:max-w-xl" />}

      {panelListo && pedidosVendedor.length === 0 && (
        <Vacio titulo="Todavía no hay pedidos">
          <p className="mt-1 text-sm text-muted-foreground">
            Cuando un cliente reserve algo tuyo, aparece aquí con su código y tu celular suena. Esta pantalla se actualiza sola.
          </p>
          <div className="mt-5">
            <LinkButton to="/vendedor" variant="brand">
              Ver mis productos
            </LinkButton>
          </div>
        </Vacio>
      )}

      {secciones.map(({ titulo, pedidos }) => (
        <section key={titulo} className="space-y-3">
          <h2 className="text-lg font-extrabold text-ink">{titulo}</h2>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {pedidos.map((r) => (
              <Pedido key={r.id} r={r} aviso={aviso?.id === r.id ? aviso.texto : undefined} onEntregar={entregar} onNoTengo={noTengo} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
