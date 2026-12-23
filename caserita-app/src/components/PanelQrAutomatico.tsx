import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Download, Loader, RefreshCw } from 'lucide-react'
import type { Cobro, ReservaConBolsa } from '../types'
import * as api from '../services/api'
import { INTERVALO_COBRO_MS, TITULAR_QR } from '../services/pago'
import { horaCorta } from '../lib/horarios'
import { guardarImagen } from '../lib/imagen'
import { queLleva } from '../lib/producto'
import { useStore } from '../store'
import { Button } from './ui'

/** Después de vencer el QR se sigue mirando un rato, por si el pago entró en el último segundo. */
const GRACIA_MS = 120_000

/** Si después de estas vueltas el banco no mandó la imagen, se dice: esperar más no la trae. */
const VUELTAS_SIN_QR = 3

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Pago con un QR creado para este pedido, con su monto exacto. El banco confirma
 * solo: no hay captura que subir. Si el QR no se puede crear, `onFallo` deja al
 * vecino con el QR de siempre; donde no hay uno, queda el efectivo.
 */
export default function PanelQrAutomatico({
  reserva,
  onFallo,
  onEfectivo,
}: {
  reserva: ReservaConBolsa
  onFallo?: () => void
  onEfectivo: () => void
}) {
  const { refrescar, refrescarReservas, mostrarToast } = useStore()
  // Si el QR ya vino con la reserva, se ve desde el primer instante.
  const [listoYa] = useState(() => api.cobroListo(reserva.id))
  const [cobro, setCobro] = useState<Cobro | null>(listoYa)
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())
  // Hasta cuándo sirve el QR, con el reloj de este celular: el del servidor puede no coincidir.
  const [limite, setLimite] = useState(() => Date.now() + (listoYa?.segundos ?? 0) * 1000)
  const pidiendo = useRef(false)
  const vueltas = useRef(0)

  const recibir = useCallback(
    (c: Cobro) => {
      setCobro(c)
      if (c.segundos !== undefined) {
        setAhora(Date.now())
        setLimite(Date.now() + c.segundos * 1000)
      }
      if (c.estado === 'pagado') void refrescarReservas()
      if (c.estado !== 'creando') vueltas.current = 0
      else if (++vueltas.current >= VUELTAS_SIN_QR) {
        vueltas.current = 0
        setCobro(null)
        setError('El banco está tardando en darnos tu QR')
      }
    },
    [refrescarReservas],
  )

  const crear = useCallback(async () => {
    if (pidiendo.current) return
    pidiendo.current = true
    setCreando(true)
    setError(null)
    try {
      recibir(await api.crearCobro(reserva.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos crear tu QR')
      // 409 = el pedido cambió, por ejemplo se acabó el tiempo para pagarlo.
      if (e instanceof api.ErrorApi && e.status === 409) refrescar()
    } finally {
      pidiendo.current = false
      setCreando(false)
    }
  }, [reserva.id, recibir, refrescar])

  useEffect(() => {
    if (!listoYa) crear()
  }, [listoYa, crear])

  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const estado = cobro?.estado
  const pagado = estado === 'pagado'
  const restantes = Math.max(0, Math.ceil((limite - ahora) / 1000))
  const vencido = cobro?.estado === 'vencido' || (cobro?.estado === 'pendiente' && restantes === 0)
  const mirando = cobro !== null && cobro.estado !== 'pagado' && !(vencido && ahora > limite + GRACIA_MS)

  // Pregunta si ya se pagó, y apenas el vecino vuelve de la app de su banco pregunta de nuevo.
  useEffect(() => {
    if (!mirando) return
    const mirar = (volvio = false) => {
      if (document.visibilityState !== 'visible' || pidiendo.current) return
      // La imagen del QR puede tardar unos segundos: se recupera repitiendo el mismo pedido.
      if (estado === 'creando') {
        crear()
        return
      }
      api.getCobro(reserva.id, volvio).then(
        (c) => {
          if (!pidiendo.current) recibir(c)
        },
        () => undefined, // sin señal: se vuelve a preguntar en la siguiente vuelta
      )
    }
    const t = window.setInterval(mirar, INTERVALO_COBRO_MS)
    const alVolver = () => mirar(true)
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [mirando, estado, reserva.id, recibir, crear])

  const guardar = async (qr: string) => {
    const r = await guardarImagen(qr, `caserita-${reserva.codigo}`)
    if (r === 'guardada') mostrarToast('Listo. Ahora abre la imagen desde la app de tu banco')
    if (r === 'error') mostrarToast('No se pudo guardar: haz una captura de pantalla')
  }

  const listo = cobro?.estado === 'pendiente' && cobro.qr && !vencido
  const procesando = cobro?.estado === 'procesando'

  return (
    <div className="mx-auto max-w-md space-y-3">
      <div className="rounded-3xl border border-border bg-card p-5 text-center shadow-suave">
        {reserva.bolsa && (
          <p className="truncate text-sm text-muted-foreground">
            {queLleva(reserva.cantidad, reserva.bolsa.titulo)} · {reserva.bolsa.vendedor.nombre}
          </p>
        )}
        <p className="text-4xl font-extrabold text-brand">Bs {reserva.total}</p>

        <div className={`mt-3 grid place-items-center ${error || (vencido && !creando) ? '' : 'min-h-72'}`} aria-live="polite">
          {pagado ? (
            <div className="flex flex-col items-center gap-3">
              <span className="grid size-20 animate-pop place-items-center rounded-full bg-brand text-primary-foreground">
                <Check className="size-10" strokeWidth={3} aria-hidden />
              </span>
              <p className="text-xl font-extrabold text-ink">¡Pago recibido!</p>
            </div>
          ) : error ? (
            <p className="p-4 text-base font-bold text-ink">{error}</p>
          ) : listo ? (
            <img src={cobro.qr} alt={`QR para pagar Bs ${reserva.total} a Caserita`} className="h-auto w-full max-w-[280px]" />
          ) : vencido && !creando ? (
            <div className="p-4">
              <p className="text-base font-bold text-ink">Este QR ya venció</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Si ya pagaste, espera aquí.{reserva.pagarHasta ? ` Si no, tienes hasta las ${horaCorta(reserva.pagarHasta)}.` : ''}
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Loader className="size-9 animate-spin text-brand" aria-hidden />
              <p className="text-base font-bold text-ink">{procesando ? 'Tu banco está confirmando el pago' : 'Creando tu QR'}</p>
            </div>
          )}
        </div>

        {cobro?.prueba && (
          <p className="mt-3 rounded-xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
            {api.modoDemo ? 'Demostración: este QR no cobra nada. En unos segundos se marca solo como pagado.' : 'Modo de prueba: este QR no se puede pagar.'}
          </p>
        )}

        {listo && (
          <>
            <p className={`mt-3 text-base font-bold tabular-nums ${restantes > 60 ? 'text-ink' : 'text-ambar-ink'}`}>Vence en {reloj(restantes)}</p>
            {/* El banco muestra este nombre y no el de Caserita: sin decirlo parece una estafa. */}
            <p className="mt-1 text-sm text-muted-foreground">A nombre de {TITULAR_QR}</p>
            <Button full className="mt-4" onClick={() => guardar(cobro.qr!)}>
              <Download className="size-5" aria-hidden /> Guardar QR
            </Button>
          </>
        )}
        {(vencido || error) && !procesando && !pagado && (
          <Button full className="mt-4" onClick={crear} disabled={creando}>
            <RefreshCw className={`size-5 ${creando ? 'animate-spin' : ''}`} aria-hidden />
            {error ? 'Intentar de nuevo' : 'Crear otro QR'}
          </Button>
        )}
      </div>

      {!procesando && !pagado && (
        <button
          type="button"
          onClick={error && onFallo ? onFallo : onEfectivo}
          className="tap min-h-11 w-full text-sm font-semibold text-muted-foreground underline underline-offset-4"
        >
          {error && onFallo ? 'Ver otras formas de pagar' : 'Pagar en efectivo al recoger'}
        </button>
      )}
    </div>
  )
}
