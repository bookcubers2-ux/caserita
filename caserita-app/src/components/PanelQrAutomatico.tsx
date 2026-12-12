import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Loader, RefreshCw, ShieldCheck } from 'lucide-react'
import type { Cobro, ReservaConBolsa } from '../types'
import * as api from '../services/api'
import { INTERVALO_COBRO_MS, TITULAR_QR } from '../services/pago'
import { guardarImagen } from '../lib/imagen'
import { useStore } from '../store'
import { Button, GhostButton } from './ui'

/** Después de vencer el QR se sigue mirando un rato, por si el pago entró en el último segundo. */
const GRACIA_MS = 120_000

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Pago con un QR creado para este pedido, con su monto exacto. El banco confirma
 * solo: no hay captura que subir. Si el QR no se puede crear, `onFallo` deja al
 * vecino con las otras formas de pago.
 */
export default function PanelQrAutomatico({
  reserva,
  onFallo,
  onEfectivo,
}: {
  reserva: ReservaConBolsa
  onFallo: () => void
  onEfectivo: () => void
}) {
  const { refrescar, mostrarToast } = useStore()
  const [cobro, setCobro] = useState<Cobro | null>(null)
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())
  // Hasta cuándo sirve el QR, con el reloj de este celular: el del servidor puede no coincidir.
  const [limite, setLimite] = useState(0)
  const pidiendo = useRef(false)

  const recibir = useCallback(
    (c: Cobro) => {
      setCobro(c)
      if (c.segundos !== undefined) setLimite(Date.now() + c.segundos * 1000)
      if (c.estado === 'pagado') refrescar()
    },
    [refrescar],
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
    crear()
  }, [crear])

  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const estado = cobro?.estado
  const restantes = Math.max(0, Math.ceil((limite - ahora) / 1000))
  const vencido = cobro?.estado === 'vencido' || (cobro?.estado === 'pendiente' && restantes === 0)
  const mirando = cobro !== null && cobro.estado !== 'pagado' && !(vencido && ahora > limite + GRACIA_MS)

  // Pregunta si ya se pagó, y apenas el vecino vuelve de la app de su banco pregunta de nuevo.
  useEffect(() => {
    if (!mirando) return
    const mirar = () => {
      if (document.visibilityState !== 'visible' || pidiendo.current) return
      // La imagen del QR puede tardar unos segundos: se recupera repitiendo el mismo pedido.
      if (estado === 'creando') {
        crear()
        return
      }
      api.getCobro(reserva.id).then(
        (c) => {
          if (!pidiendo.current) recibir(c)
        },
        () => undefined, // sin señal: se vuelve a preguntar en la siguiente vuelta
      )
    }
    const t = window.setInterval(mirar, INTERVALO_COBRO_MS)
    document.addEventListener('visibilitychange', mirar)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', mirar)
    }
  }, [mirando, estado, reserva.id, recibir, crear])

  const guardar = async (qr: string) => {
    const r = await guardarImagen(qr, `caserita-${reserva.codigo}`)
    if (r === 'guardada') mostrarToast('Listo. Ahora abre la imagen desde la app de tu banco')
    if (r === 'error') mostrarToast('No se pudo guardar: haz una captura de pantalla')
  }

  const listo = cobro?.estado === 'pendiente' && cobro.qr && !vencido
  const chip = error
    ? 'Sin QR'
    : vencido
      ? 'QR vencido'
      : cobro?.estado === 'procesando'
        ? 'Tu banco está confirmando'
        : listo
          ? `Vence en ${reloj(restantes)}`
          : 'Creando tu QR'

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-border bg-card p-5 shadow-suave">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-brand">Paga con QR</p>
            <p className="mt-0.5 truncate text-sm font-bold text-ink">{reserva.bolsa?.vendedor.nombre}</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
              listo && restantes > 60 ? 'bg-brand-soft text-brand-dark' : 'bg-ambar-soft text-ambar-ink'
            }`}
          >
            {chip}
          </span>
        </div>

        <div
          className={`mt-4 grid place-items-center rounded-2xl bg-brand-soft p-4 ${error || vencido ? '' : 'min-h-72'}`}
          aria-live="polite"
        >
          {error ? (
            <p className="p-6 text-center text-sm font-semibold text-brand-dark">{error}</p>
          ) : listo ? (
            <img
              src={cobro.qr}
              alt={`QR para pagar Bs ${reserva.total} a Caserita`}
              className="h-auto w-full max-w-[260px] rounded-xl bg-white p-2"
            />
          ) : vencido && !creando ? (
            <div className="p-6 text-center">
              <p className="text-sm font-bold text-ink">Este QR ya venció</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Crea otro para pagar. Si ya pagaste, espera aquí: lo confirmamos solos.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <Loader className="size-8 animate-spin text-brand-dark" aria-hidden />
              <p className="text-sm font-bold text-ink">
                {cobro?.estado === 'procesando' ? 'Tu banco está confirmando el pago' : `Creando tu QR de Bs ${reserva.total}`}
              </p>
            </div>
          )}
        </div>

        {cobro?.prueba && (
          <p className="mt-4 rounded-xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
            {api.modoDemo ? 'Demostración: este QR no cobra nada. En unos segundos se marca solo como pagado.' : 'Modo de prueba: este QR no se puede pagar.'}
          </p>
        )}

        <div className="mt-4 flex items-baseline justify-between gap-3">
          <p className="text-sm text-muted-foreground">{listo ? 'Monto, ya puesto en el QR' : 'Monto'}</p>
          <p className="text-2xl font-extrabold text-brand">Bs {reserva.total}</p>
        </div>

        {listo && (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              ¿Pagas desde este celular? Guarda el QR, o hazle una captura, y súbelo en la app de tu banco. Tu banco mostrará el nombre de{' '}
              <b className="text-ink">{TITULAR_QR}</b>, cofundador de Caserita. Si ves otro nombre, no pagues.
            </p>
            <Button full className="mt-4" onClick={() => guardar(cobro.qr!)}>
              <Download className="size-5" aria-hidden /> Guardar QR
            </Button>
          </>
        )}
        {(vencido || error) && cobro?.estado !== 'procesando' && (
          <Button full className="mt-4" onClick={crear} disabled={creando}>
            <RefreshCw className={`size-5 ${creando ? 'animate-spin' : ''}`} aria-hidden />
            {error ? 'Intentar de nuevo' : 'Crear otro QR'}
          </Button>
        )}
      </div>

      {error && (
        <GhostButton full onClick={onFallo}>
          Ver otras formas de pagar
        </GhostButton>
      )}
      {!error && cobro?.estado !== 'procesando' && (
        <GhostButton full onClick={onEfectivo}>
          Prefiero pagar en efectivo al recoger
        </GhostButton>
      )}

      {!error && (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-soft p-4">
          <ShieldCheck className="size-5 shrink-0 text-brand-dark" aria-hidden />
          <p className="text-sm font-semibold text-brand-dark">No tienes que mandar captura: el banco nos avisa solo.</p>
        </div>
      )}
    </div>
  )
}
