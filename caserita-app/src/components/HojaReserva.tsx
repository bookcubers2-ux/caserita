import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Banknote, Minus, Phone, Plus, QrCode, UserRound } from 'lucide-react'
import type { BolsaConVendedor, MetodoPago } from '../types'
import { MAX_POR_PEDIDO } from '../data/precios'
import { celularDe } from '../lib/celular'
import { pedirAlReservar } from '../lib/avisos'
import { datosCliente } from '../lib/cliente'
import { vibrar } from '../lib/compartir'
import { alcanzaParaQr } from '../lib/horarios'
import { cuandoRecoge } from '../lib/producto'
import { ErrorApi, prepararQr } from '../services/api'
import type { CuentaAbierta } from '../services/api'
import { esDePrueba } from '../lib/negocioDePrueba'
import { hayQrPara } from '../services/pago'
import { useStore } from '../store'
import Foto from './Foto'
import Hoja from './Hoja'
import { CompletarDatos, Ingreso } from './Ingreso'
import { FILA, TARJETA } from './estilos'
import { Button, Casillero, Fila } from './ui'

const OPCION = 'tap flex min-h-14 items-center rounded-2xl border-2 px-4 py-3 text-left transition-colors'

const datosCompletos = (d: { nombre: string; telefono: string }) => Boolean(d.nombre.trim() && celularDe(d.telefono))

/** Quien eligió seguir sin cuenta no vuelve a ver la pregunta hasta que abra la app otra vez. */
let sigueSinCuenta = false

/**
 * Lo que pasa al tocar "Reservar". Mirar no pide nada; recién aquí se pregunta cómo quiere ingresar.
 * Después: cuántos, cómo paga y a nombre de quién. Los errores salen aquí mismo.
 */
export default function HojaReserva({ bolsa, onCerrar }: { bolsa: BolsaConVendedor; onCerrar: () => void }) {
  const navigate = useNavigate()
  const { reservar, qrAutomatico, entrada, cuenta } = useStore()
  const hayFormas = Object.keys(entrada).length > 0
  const [ingresando, setIngresando] = useState(() => !cuenta && hayFormas && !sigueSinCuenta)
  const [porCompletar, setPorCompletar] = useState<CuentaAbierta | null>(null)
  const [guardados] = useState(datosCliente)
  const [nombre, setNombre] = useState(guardados.nombre)
  const [telefono, setTelefono] = useState(guardados.telefono)
  const [pedidas, setPedidas] = useState(1)
  const [elegido, setElegido] = useState<MetodoPago>('qr')
  // Con su nombre y su celular guardados no se le vuelve a preguntar: se ven en una fila y se cambian si quiere.
  const [editando, setEditando] = useState(() => !datosCompletos(guardados))
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Mientras el panel está abierto otro vecino puede llevarse algunas.
  const maximo = Math.min(MAX_POR_PEDIDO, bolsa.disponibles)
  const cantidad = Math.max(1, Math.min(pedidas, maximo))
  const total = bolsa.precioNuevo * cantidad
  const alcanza = alcanzaParaQr(bolsa.cierraEn)
  // Sin QR automático ni un QR fijo para este monto solo queda el efectivo.
  const hayQr = alcanza && !esDePrueba(bolsa.vendedor.tipo) && hayQrPara(total, qrAutomatico)
  const metodo: MetodoPago = hayQr ? elegido : 'efectivo'

  // Mientras mira el pedido, el QR ya se está creando: al tocar «Reservar» aparece al toque.
  const conQr = qrAutomatico && metodo === 'qr' && !ingresando && !porCompletar && !enviando
  useEffect(() => {
    if (!conQr) return
    let vueltas = 0
    const pedir = () => {
      if (document.visibilityState === 'visible' && vueltas++ < 3) prepararQr(bolsa.id, cantidad)
    }
    // Un respiro, para no pedir uno por cada toque en «+». El QR dura 5 minutos: si se queda mirando, se renueva.
    const t = window.setTimeout(pedir, cantidad === 1 ? 0 : 500)
    const otra = window.setInterval(pedir, 115_000)
    return () => {
      window.clearTimeout(t)
      window.clearInterval(otra)
    }
  }, [conQr, bolsa.id, cantidad])

  const falta = (aviso: string, casillero: string) => {
    flushSync(() => {
      setError(aviso)
      setEditando(true)
    })
    document.getElementById(casillero)?.focus()
  }

  const confirmar = async () => {
    if (!nombre.trim()) return falta('Escribe tu nombre: así el negocio sabe a quién entregar.', 'reserva-nombre')
    if (metodo === 'qr' && !celularDe(telefono)) return falta('Para pagar con QR escribe tu celular de 8 números.', 'reserva-celular')
    setError('')
    setEnviando(true)
    pedirAlReservar()
    try {
      const reserva = await reservar(bolsa.id, metodo, { nombre: nombre.trim(), telefono: telefono.trim(), cantidad, total })
      vibrar([12, 60, 24])
      // Reemplaza a la ficha: al volver atrás no se cae de nuevo en "Reservar".
      navigate(metodo === 'qr' ? `/pago/${reserva.id}` : `/reserva/${reserva.id}`, { replace: true, state: { recien: true } })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No pudimos reservar. Inténtalo de nuevo.')
      setEnviando(false)
    }
  }

  /** La cuenta trae el nombre, y el celular si ya lo había dejado antes. */
  const seguir = () => {
    const d = datosCliente()
    setNombre(d.nombre)
    setTelefono(d.telefono)
    setEditando(!datosCompletos(d))
    setPorCompletar(null)
    setIngresando(false)
  }

  if (porCompletar) {
    return (
      <Hoja titulo="Crea tu perfil" onCerrar={onCerrar}>
        <CompletarDatos abierta={porCompletar} onListo={seguir} />
      </Hoja>
    )
  }

  if (ingresando) {
    return (
      <Hoja titulo="Inicia sesión para reservar" onCerrar={onCerrar}>
        <Ingreso
          onListo={(a) => (a.completo ? seguir() : setPorCompletar(a))}
          sinCuenta={() => {
            sigueSinCuenta = true
            setIngresando(false)
          }}
        />
      </Hoja>
    )
  }

  return (
    <Hoja
      titulo="Tu reserva"
      onCerrar={onCerrar}
      pie={
        <div className="space-y-3">
          {error && (
            <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
              {error}
            </p>
          )}
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-base font-semibold text-ink">Total</span>
            <span className="text-2xl font-extrabold text-brand">Bs {total}</span>
          </div>
          <Button full onClick={confirmar} disabled={enviando || maximo < 1}>
            {enviando ? 'Reservando…' : maximo < 1 ? 'Se agotó' : metodo === 'qr' ? 'Reservar y pagar con QR' : 'Confirmar reserva'}
          </Button>
          {/* Lo único que se dice antes de pagar: es la regla que más sorprende. */}
          {metodo === 'qr' && <p className="text-center text-sm text-muted-foreground">Si pagas y no recoges, no se devuelve.</p>}
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Foto src={bolsa.imagen} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-base font-bold leading-snug text-ink">{bolsa.titulo}</p>
            <p className="truncate text-sm text-muted-foreground">{bolsa.vendedor.nombre}</p>
            <p className="text-sm font-medium text-ink">{cuandoRecoge(bolsa)}</p>
          </div>
        </div>

        <section className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 pl-4">
          <div>
            <p className="text-base font-bold text-ink">Cantidad</p>
            {cantidad >= maximo && (maximo > 1 || pedidas > 1) && (
              <p className="text-xs font-semibold text-ambar-ink">
                {maximo < 1 ? 'Se agotó' : maximo === 1 ? 'Solo queda 1' : maximo < MAX_POR_PEDIDO ? `Solo quedan ${maximo}` : `Máximo ${maximo} por pedido`}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Quitar uno"
              disabled={cantidad <= 1}
              onClick={() => setPedidas(cantidad - 1)}
              className="tap grid size-12 place-items-center rounded-full border border-border bg-surface text-ink disabled:opacity-40"
            >
              <Minus className="size-5" aria-hidden />
            </button>
            <output aria-live="polite" className="w-10 text-center text-2xl font-extrabold text-ink">
              {cantidad}
            </output>
            <button
              type="button"
              aria-label="Agregar uno"
              disabled={cantidad >= maximo}
              onClick={() => setPedidas(cantidad + 1)}
              className="tap grid size-12 place-items-center rounded-full bg-brand text-primary-foreground disabled:opacity-40"
            >
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        </section>

        {hayQr && (
          <section className="space-y-2">
            <h3 className="text-base font-bold text-ink">Pago</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={metodo === 'qr'}
                onClick={() => setElegido('qr')}
                className={`${OPCION} ${metodo === 'qr' ? 'border-brand bg-brand-soft' : 'border-border bg-card'}`}
              >
                <span className="flex items-center gap-2 text-base font-bold text-ink">
                  <QrCode className="size-5 text-brand-dark" aria-hidden /> QR
                </span>
              </button>
              <button
                type="button"
                aria-pressed={metodo === 'efectivo'}
                onClick={() => setElegido('efectivo')}
                className={`${OPCION} ${metodo === 'efectivo' ? 'border-brand bg-brand-soft' : 'border-border bg-card'}`}
              >
                <span className="flex items-center gap-2 text-base font-bold text-ink">
                  <Banknote className="size-5 text-brand-dark" aria-hidden /> Efectivo
                </span>
              </button>
            </div>
          </section>
        )}
        {!hayQr && <p className="text-sm text-muted-foreground">Se paga en efectivo al recoger.</p>}

        {!editando && (
          <button type="button" onClick={() => setEditando(true)} className={`${FILA} ${TARJETA} !shadow-none`}>
            <Fila icono={<UserRound aria-hidden />} valor={<b className="font-bold text-brand-dark">Cambiar</b>} flecha={false}>
              {nombre}
              <span className="block text-sm font-normal text-muted-foreground">{telefono}</span>
            </Fila>
          </button>
        )}
        {editando && (
        <section className="space-y-2">
          <h3 className="text-base font-bold text-ink">Tus datos</h3>
          <Casillero
            id="reserva-nombre"
            icono={<UserRound className="size-5" aria-hidden />}
            etiqueta="Tu nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value.slice(0, 60))}
            placeholder="Tu nombre"
            autoComplete="name"
            enterKeyHint="next"
          />
          <Casillero
            id="reserva-celular"
            icono={<Phone className="size-5" aria-hidden />}
            etiqueta="Tu celular"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value.slice(0, 30))}
            placeholder={metodo === 'qr' ? 'Tu celular' : 'Tu celular (opcional)'}
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="done"
          />
        </section>
        )}
      </div>
    </Hoja>
  )
}
