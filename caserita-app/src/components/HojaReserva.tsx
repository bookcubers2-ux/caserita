import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Banknote, Minus, Phone, Plus, QrCode, UserRound } from 'lucide-react'
import type { BolsaConVendedor, MetodoPago } from '../types'
import { MAX_POR_PEDIDO } from '../data/precios'
import { celularDe } from '../lib/celular'
import { datosCliente } from '../lib/cliente'
import { NOMBRE_PROVEEDOR } from '../lib/cuenta'
import { vibrar } from '../lib/compartir'
import { alcanzaParaQr, MINUTOS_PARA_PAGAR } from '../lib/horarios'
import { textoRecojo } from '../lib/producto'
import { ErrorApi } from '../services/api'
import { hayQrPara } from '../services/pago'
import { useStore } from '../store'
import Foto from './Foto'
import Hoja from './Hoja'
import { Ingreso } from './Ingreso'
import { Button, Casillero, Enlace } from './ui'

const OPCION = 'tap flex min-h-[4.5rem] flex-col items-start justify-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-left transition-colors'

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
  const [guardados] = useState(datosCliente)
  const [nombre, setNombre] = useState(guardados.nombre)
  const [telefono, setTelefono] = useState(guardados.telefono)
  const [pedidas, setPedidas] = useState(1)
  const [elegido, setElegido] = useState<MetodoPago>('qr')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Mientras el panel está abierto otro vecino puede llevarse algunas.
  const maximo = Math.min(MAX_POR_PEDIDO, bolsa.disponibles)
  const cantidad = Math.max(1, Math.min(pedidas, maximo))
  const total = bolsa.precioNuevo * cantidad
  const alcanza = alcanzaParaQr(bolsa.cierraEn)
  // Sin QR automático ni un QR fijo para este monto solo queda el efectivo.
  const hayQr = alcanza && hayQrPara(total, qrAutomatico)
  const metodo: MetodoPago = hayQr ? elegido : 'efectivo'

  const falta = (aviso: string, casillero: string) => {
    setError(aviso)
    document.getElementById(casillero)?.focus()
  }

  const confirmar = async () => {
    if (!nombre.trim()) return falta('Escribe tu nombre: así el negocio sabe a quién entregar.', 'reserva-nombre')
    if (metodo === 'qr' && !celularDe(telefono)) return falta('Para pagar con QR escribe tu celular de 8 números.', 'reserva-celular')
    setError('')
    setEnviando(true)
    try {
      const reserva = await reservar(bolsa.id, metodo, { nombre: nombre.trim(), telefono: telefono.trim(), cantidad })
      vibrar([12, 60, 24])
      // Reemplaza a la ficha: al volver atrás no se cae de nuevo en "Reservar".
      navigate(metodo === 'qr' ? `/pago/${reserva.id}` : `/reserva/${reserva.id}`, { replace: true, state: { recien: true } })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No pudimos reservar. Inténtalo de nuevo.')
      setEnviando(false)
    }
  }

  if (ingresando) {
    return (
      <Hoja titulo="Inicia sesión" onCerrar={onCerrar}>
        <Ingreso
          texto="Elige cómo quieres ingresar para reservar."
          onListo={() => {
            // La cuenta trae el nombre, y el celular si ya lo había dejado antes.
            const d = datosCliente()
            setNombre(d.nombre)
            setTelefono(d.telefono)
            setIngresando(false)
          }}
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
            {enviando ? 'Reservando…' : metodo === 'qr' ? 'Reservar y pagar con QR' : 'Confirmar reserva'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {metodo === 'qr'
              ? `Tienes ${MINUTOS_PARA_PAGAR} minutos para pagar. Si pagas y no vas a recoger, no se devuelve.`
              : `No pagas nada ahora: pagas Bs ${total} en efectivo al recoger.`}
          </p>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Foto src={bolsa.imagen} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-base font-bold leading-snug text-ink">{bolsa.titulo}</p>
            <p className="truncate text-sm text-muted-foreground">{bolsa.vendedor.nombre}</p>
            <p className="text-sm font-semibold text-ink">{textoRecojo(bolsa)}</p>
          </div>
        </div>

        <section className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 pl-4">
          <div>
            <p className="text-base font-bold text-ink">¿Cuántos quieres?</p>
            <p className="text-sm text-muted-foreground">Bs {bolsa.precioNuevo} cada uno</p>
            {cantidad >= maximo && maximo > 1 && (
              <p className="text-xs font-semibold text-ambar-ink">{maximo < MAX_POR_PEDIDO ? `Solo quedan ${maximo}` : `Máximo ${maximo} por pedido`}</p>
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
            <h3 className="text-base font-bold text-ink">¿Cómo pagas?</h3>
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
                <span className="text-sm text-muted-foreground">Ahora, desde tu banco</span>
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
                <span className="text-sm text-muted-foreground">Al recoger</span>
              </button>
            </div>
          </section>
        )}
        {!hayQr && !alcanza && <p className="text-sm text-muted-foreground">Falta poco para que termine el recojo: se paga en efectivo al llegar.</p>}

        <section className="space-y-2">
          <h3 className="text-base font-bold text-ink">¿A nombre de quién?</h3>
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
          <p className="text-sm text-muted-foreground">
            Lo ven el negocio que te entrega y el equipo de Caserita.{' '}
            <Enlace to="/reglas" className="font-semibold text-brand-dark underline underline-offset-2">
              Ver las reglas
            </Enlace>
          </p>
          {cuenta ? (
            <p className="text-sm font-semibold text-brand-dark">Entraste con {NOMBRE_PROVEEDOR[cuenta.proveedor]}: este pedido queda en tu cuenta.</p>
          ) : (
            hayFormas && (
              <button type="button" onClick={() => setIngresando(true)} className="tap text-sm font-semibold text-brand-dark underline underline-offset-2">
                Iniciar sesión para ver mis pedidos en cualquier celular
              </button>
            )
          )}
        </section>
      </div>
    </Hoja>
  )
}
