import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Loader, PackageCheck, Phone, Star, X } from 'lucide-react'
import type { ReservaConBolsa } from '../../types'
import { ErrorApi } from '../../services/api'
import { useStore } from '../../store'
import { useAvisos } from '../../lib/avisos'
import { horaCorta, inicioDelDia } from '../../lib/horarios'
import { queLleva } from '../../lib/producto'
import { useTitulo } from '../../lib/useTitulo'
import Confirmar from '../../components/Confirmar'
import Foto from '../../components/Foto'
import NoCargo from '../../components/NoCargo'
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

type Entregar = (r: ReservaConBolsa, enEfectivo?: boolean) => void

/** "hoy a las 19:30" o "mañana a las 19:30", en hora de Bolivia. */
function cuando(ms: number): string {
  const dias = Math.round((inicioDelDia(ms) - inicioDelDia(Date.now())) / 86_400_000)
  return `${dias <= 0 ? 'hoy' : dias === 1 ? 'mañana' : 'pasado mañana'} a las ${horaCorta(ms)}`
}

/** Segundos para arrepentirse de un "Entregado" antes de que se anote. */
const DESHACER_S = 10

/** Un "Entregado" que todavía se puede deshacer. */
interface PorAnotar {
  segundos: number
  enEfectivo?: boolean
}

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
  porAnotar,
  onEntregar,
  onDeshacer,
  onNoTengo,
  onNoVino,
}: {
  r: ReservaConBolsa
  aviso?: string
  porAnotar?: PorAnotar
  onEntregar: Entregar
  onDeshacer: (r: ReservaConBolsa) => void
  onNoTengo: (r: ReservaConBolsa) => Promise<void>
  onNoVino: (r: ReservaConBolsa) => Promise<void>
}) {
  const [preguntando, setPreguntando] = useState<'pago' | 'no-tengo' | 'no-vino' | null>(null)
  const noVino = r.estado === 'sin_recoger'
  // En efectivo, pasada la hora, ella dice si vino o no. Si no dice nada, cuenta como vendido.
  const faltaMarcar = noVino && Boolean(r.marcarHasta)
  const abierto = (r.estado === 'activa' || noVino) && !porAnotar
  // El banco no confirmó este QR: solo ella sabe si al final le pagaron en efectivo.
  const sinConfirmar = r.metodoPago === 'qr' && r.estadoPago !== 'pagado'
  const pago = sinConfirmar && r.estadoPago === 'pendiente' ? FALTA_PAGAR : (PAGO[r.estadoPago] ?? PAGO.pendiente)
  const tel = r.cliente?.telefono?.replace(/\D/g, '')

  const entregar = (enEfectivo?: boolean) => {
    onEntregar(r, enEfectivo)
    setPreguntando(null)
  }
  const cobra = (r.metodoPago === 'efectivo' && r.estadoPago !== 'pagado') || porAnotar?.enEfectivo
  return (
    <div className={`rounded-3xl border bg-card p-4 shadow-suave ${abierto || porAnotar ? 'border-brand/40' : 'border-border opacity-80'}`}>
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
          <p className="line-clamp-2 text-base font-bold leading-snug text-ink">{queLleva(r.cantidad, r.bolsa?.titulo ?? '')}</p>
          <p className="text-sm text-muted-foreground">
            {r.fecha} · Bs {r.total}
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
      {noVino && !faltaMarcar && (
        <p className="mt-3 text-sm font-semibold text-ink">
          {r.estadoPago === 'pagado' ? 'No vino a recogerlo. Esta venta se te paga igual.' : 'No vino a recogerlo.'}
        </p>
      )}
      {faltaMarcar && !preguntando && (
        <p className="mt-3 text-base font-bold text-ink">
          ¿Vino a recogerlo?
          <span className="block text-sm font-normal text-muted-foreground">Si no marcas nada hasta {cuando(r.marcarHasta!)}, cuenta como vendido.</span>
        </p>
      )}
      {abierto && preguntando === 'no-vino' && (
        <div className="mt-3">
          <Confirmar
            pregunta="¿No vino a recogerlo? Le vamos a preguntar al cliente."
            si="Sí, no vino"
            onSi={() => onNoVino(r)}
            onCerrar={() => setPreguntando(null)}
          />
        </div>
      )}
      {abierto && preguntando === 'no-tengo' && (
        <div className="mt-3">
          <Confirmar
            pregunta={preguntaNoTengo(r)}
            si={noVino ? 'Sí, devolverle' : 'Sí, no lo tengo'}
            no="No, sí lo tengo"
            onSi={() => onNoTengo(r)}
            onCerrar={() => setPreguntando(null)}
            peligro
          />
        </div>
      )}
      {abierto && preguntando === 'pago' && sinConfirmar && (
        <div className="mt-3 space-y-3 rounded-2xl bg-ambar-soft p-4">
          <p className="text-sm font-bold text-ambar-ink">
            El banco todavía no confirma este pago. ¿Te pagó Bs {r.total} en efectivo?
          </p>
          <div className="grid grid-cols-2 gap-3">
            <GhostButton onClick={() => entregar(false)}>No, pagó con QR</GhostButton>
            <Button onClick={() => entregar(true)}>Sí, en efectivo</Button>
          </div>
          <button
            type="button"
            onClick={() => setPreguntando(null)}
            className="tap mx-auto block min-h-9 text-sm font-semibold text-ambar-ink underline underline-offset-4"
          >
            Todavía no lo entrego
          </button>
        </div>
      )}
      {abierto && faltaMarcar && !preguntando && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <GhostButton onClick={() => setPreguntando('no-vino')}>No vino</GhostButton>
          <Button onClick={() => entregar()}>
            <PackageCheck className="size-5" aria-hidden /> Sí vino
          </Button>
        </div>
      )}
      {abierto && !faltaMarcar && preguntando !== 'no-tengo' && !(preguntando === 'pago' && sinConfirmar) && (
        <div className="mt-3 space-y-1">
          <Button full onClick={() => (sinConfirmar ? setPreguntando('pago') : entregar())}>
            <PackageCheck className="size-5" aria-hidden /> {noVino ? 'Vino tarde y se lo entregué' : 'Entregado'}
          </Button>
          {(!noVino || r.estadoPago === 'pagado') && (
            <button
              type="button"
              onClick={() => setPreguntando('no-tengo')}
              className="tap mx-auto block min-h-11 px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4"
            >
              {noVino ? 'Sí vino, pero yo no lo tenía' : 'No lo tengo'}
            </button>
          )}
        </div>
      )}
      {porAnotar && (
        <div role="status" className="mt-3 flex items-center gap-3 rounded-2xl bg-brand-soft p-3">
          <Check className="size-6 shrink-0 text-brand-dark" strokeWidth={3} aria-hidden />
          <p className="min-w-0 flex-1 text-base font-bold leading-snug text-brand-dark">
            {porAnotar.segundos > 0 ? 'Entregado' : 'Anotando…'}
            {cobra && <span className="block text-sm font-semibold">Cobra Bs {r.total} en efectivo</span>}
          </p>
          {porAnotar.segundos > 0 && (
            <button
              type="button"
              onClick={() => onDeshacer(r)}
              className="tap min-h-11 shrink-0 rounded-full bg-card px-4 text-sm font-bold text-brand-dark ring-1 ring-border"
            >
              Deshacer ({porAnotar.segundos})
            </button>
          )}
        </div>
      )}
      {r.estado === 'entregada' && (
        <p className="mt-2 text-xs font-bold text-brand-dark">
          <Check className="inline size-3.5" aria-hidden />{' '}
          {r.sinMarcar ? 'Contó como vendido: no marcaste a tiempo' : r.clienteDijo === 'si' ? 'El cliente dice que lo recogió' : 'Entregado'}
        </p>
      )}
      {r.estado === 'no_vino' && (
        <p className="mt-2 text-xs font-bold text-muted-foreground">
          <X className="inline size-3.5" aria-hidden /> No vino{r.clienteDijo === 'no' ? ' · el cliente lo confirmó' : ''}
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

/**
 * "Entregado" se anota después de unos segundos, para poder deshacerlo si tocó el pedido que no
 * era. Si sale de la pantalla o guarda el celular antes, se anota en ese momento.
 */
function useEntregaConDeshacer(onError: (r: ReservaConBolsa, texto: string) => void) {
  const { entregarPedido } = useStore()
  const [porAnotar, setPorAnotar] = useState<Record<string, PorAnotar>>({})
  const pendientes = useRef(new Map<string, { r: ReservaConBolsa; enEfectivo?: boolean; reloj: number }>())

  const quitar = (id: string) => setPorAnotar(({ [id]: _, ...resto }) => resto)

  const anotar = useCallback(
    async (id: string) => {
      const p = pendientes.current.get(id)
      if (!p) return
      window.clearInterval(p.reloj)
      pendientes.current.delete(id)
      setPorAnotar((x) => ({ ...x, [id]: { ...x[id], segundos: 0 } }))
      try {
        await entregarPedido(id, p.enEfectivo)
      } catch (e) {
        // Se queda escrito en el pedido: puede decirle que devuelva plata y un aviso que se va no alcanza.
        onError(p.r, e instanceof ErrorApi ? e.message : 'No se pudo anotar. Intenta de nuevo')
      }
      quitar(id)
    },
    [entregarPedido, onError],
  )
  // Para anotar lo pendiente al salir, sin que cada cambio de la tienda lo dispare antes de tiempo.
  const anotarRef = useRef(anotar)
  useEffect(() => {
    anotarRef.current = anotar
  }, [anotar])

  useEffect(() => {
    for (const [id, { segundos }] of Object.entries(porAnotar)) if (segundos <= 0) void anotar(id)
  }, [porAnotar, anotar])

  useEffect(() => {
    const pendientesAhora = pendientes.current
    const anotarTodo = () => pendientesAhora.forEach((_, id) => void anotarRef.current(id))
    const alOcultar = () => document.visibilityState === 'hidden' && anotarTodo()
    document.addEventListener('visibilitychange', alOcultar)
    window.addEventListener('pagehide', anotarTodo)
    return () => {
      document.removeEventListener('visibilitychange', alOcultar)
      window.removeEventListener('pagehide', anotarTodo)
      anotarTodo()
    }
  }, [])

  const entregar: Entregar = (r, enEfectivo) => {
    if (pendientes.current.has(r.id)) return
    const reloj = window.setInterval(() => {
      setPorAnotar((x) => (x[r.id] && x[r.id].segundos > 0 ? { ...x, [r.id]: { ...x[r.id], segundos: x[r.id].segundos - 1 } } : x))
    }, 1000)
    pendientes.current.set(r.id, { r, enEfectivo, reloj })
    setPorAnotar((x) => ({ ...x, [r.id]: { segundos: DESHACER_S, enEfectivo } }))
  }

  const deshacer = (r: ReservaConBolsa) => {
    const p = pendientes.current.get(r.id)
    if (!p) return
    window.clearInterval(p.reloj)
    pendientes.current.delete(r.id)
    quitar(r.id)
  }

  return { porAnotar, entregar, deshacer }
}

export default function PedidosPanel() {
  const { pedidosVendedor, panelListo, rechazarPedido, noVinoPedido, mostrarToast, errorRed, refrescar } = useStore()
  const avisos = useAvisos('negocio').estado
  const [aviso, setAviso] = useState<{ id: string; texto: string } | null>(null)
  const [codigo, setCodigo] = useState('')
  const alFallar = useCallback((r: ReservaConBolsa, texto: string) => setAviso({ id: r.id, texto }), [])
  const { porAnotar, entregar, deshacer } = useEntregaConDeshacer(alFallar)

  useTitulo('Pedidos · Caserita para negocios', 'Lo que los clientes reservaron en tu negocio y qué falta entregar.')

  const con = (estado: ReservaConBolsa['estado']) => pedidosVendedor.filter((r) => r.estado === estado)
  const secciones = [
    { titulo: 'Por entregar', pedidos: con('activa') },
    { titulo: '¿Vinieron?', pedidos: con('sin_recoger').filter((r) => r.marcarHasta) },
    { titulo: 'No vinieron a recoger', pedidos: [...con('sin_recoger').filter((r) => !r.marcarHasta), ...con('no_vino')] },
    { titulo: 'Entregados', pedidos: con('entregada') },
    { titulo: 'Cancelados', pedidos: con('cancelada') },
  ].filter((s) => s.pedidos.length > 0)
  const hayAbiertos = pedidosVendedor.some((r) => r.estado === 'activa' || r.estado === 'sin_recoger')
  const buscando = codigo.length === 4
  const conEseCodigo = buscando ? pedidosVendedor.filter((r) => r.codigo === codigo && r.estado !== 'cancelada') : []

  const noTengo = async (r: ReservaConBolsa) => {
    await rechazarPedido(r.id)
    mostrarToast(`Pedido ${r.codigo} cancelado`)
  }
  const noVino = async (r: ReservaConBolsa) => {
    await noVinoPedido(r.id)
    mostrarToast(`Pedido ${r.codigo}: no vino`)
  }
  const tarjeta = (r: ReservaConBolsa) => (
    <Pedido
      key={r.id}
      r={r}
      aviso={aviso?.id === r.id ? aviso.texto : undefined}
      porAnotar={porAnotar[r.id]}
      onEntregar={(x, enEfectivo) => {
        setAviso(null)
        entregar(x, enEfectivo)
      }}
      onDeshacer={deshacer}
      onNoTengo={noTengo}
      onNoVino={noVino}
    />
  )

  return (
    <div className="pagina space-y-5 pb-10 pt-5">
      <h1 className="text-3xl font-extrabold text-ink">Pedidos</h1>

     {/* Computadora: los números del día y la casilla del código, lado a lado. */}
     <div className="space-y-5 lg:flex lg:items-start lg:gap-8 lg:space-y-0">
      <div className="grid grid-cols-2 gap-2 rounded-3xl bg-brand-soft p-5 text-center lg:w-[24rem] lg:shrink-0">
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

      {(hayAbiertos || codigo) && (
        <section className="space-y-3 lg:max-w-2xl lg:flex-1">
          <label className="block">
            <span className="text-base font-bold text-ink">Código del cliente</span>
            <span className="mt-2 flex items-center gap-2 rounded-2xl border-2 border-brand bg-card px-4 focus-within:ring-2 focus-within:ring-brand/25">
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 4))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0000"
                aria-label="Código del cliente"
                // El tamaño va en style: la regla de 16 px de los casilleros le gana a las clases.
                style={{ fontSize: '2.25rem', lineHeight: '2.75rem' }}
                className="min-h-16 w-full min-w-0 bg-transparent text-center font-mono font-extrabold tracking-[0.3em] text-brand-dark placeholder:text-border focus:outline-none"
              />
              {codigo && (
                <button type="button" onClick={() => setCodigo('')} aria-label="Borrar el código" className="tap -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground">
                  <X className="size-5" aria-hidden />
                </button>
              )}
            </span>
          </label>
          {buscando && conEseCodigo.length === 0 && (
            <p role="alert" className="rounded-2xl bg-ambar-soft p-4 text-sm font-bold text-ambar-ink">
              Ningún pedido tiene el código {codigo}.
            </p>
          )}
          {conEseCodigo.map(tarjeta)}
        </section>
      )}
     </div>

      {!panelListo && errorRed && <NoCargo que="tus pedidos" falla={errorRed} onReintentar={refrescar} />}
      {!panelListo && !errorRed && <Skeleton className="h-40 rounded-3xl lg:max-w-xl" />}

      {panelListo && pedidosVendedor.length === 0 && (
        <Vacio titulo="Todavía no hay pedidos">
          <p className="mt-1 text-sm text-muted-foreground">
            {avisos === 'activos' ? 'Cuando llegue uno, suena en tu celular.' : 'Deja esta pantalla abierta: suena cuando llega uno.'}
          </p>
          <div className="mt-5">
            <LinkButton to="/vendedor" variant="brand">
              Ver mis productos
            </LinkButton>
          </div>
        </Vacio>
      )}

      {!buscando &&
        secciones.map(({ titulo, pedidos }) => (
          <section key={titulo} className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">{titulo}</h2>
            <div className="rejilla !gap-3 [--tarjeta:24rem]">{pedidos.map(tarjeta)}</div>
          </section>
        ))}
    </div>
  )
}
