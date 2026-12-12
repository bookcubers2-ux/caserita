import { useState } from 'react'
import { Phone } from 'lucide-react'
import { celularDe } from '../lib/celular'
import { useStore, useUsuario } from '../store'
import { Button } from './ui'

/** Quien reservó en efectivo pudo no dejar su celular. Sin él no hay cómo devolverle un pago. */
export default function PedirCelular() {
  const { guardarUsuario } = useStore()
  const { nombre, telefono } = useUsuario()
  const [celular, setCelular] = useState(telefono)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!celularDe(celular)) return setError('Escribe tu celular de 8 números')
    setError('')
    setGuardando(true)
    try {
      await guardarUsuario({ nombre, telefono: celular.trim() })
    } catch {
      // el aviso ya salió
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-suave">
      <div>
        <h3 className="text-sm font-bold text-ink">Antes de pagar, déjanos tu celular</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Es para devolverte el dinero si el negocio no tiene tu pedido.
        </p>
      </div>
      <label className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4">
        <Phone className="size-5 shrink-0 text-brand-dark" aria-hidden />
        <input
          value={celular}
          onChange={(e) => setCelular(e.target.value.slice(0, 30))}
          placeholder="Tu celular"
          inputMode="tel"
          autoComplete="tel"
          className="min-h-12 w-full bg-transparent text-base font-semibold text-ink placeholder:text-muted-foreground focus:outline-none"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-bold text-ambar-ink">
          {error}
        </p>
      )}
      <Button full type="submit" disabled={guardando}>
        {guardando ? 'Guardando…' : 'Ver el QR'}
      </Button>
    </form>
  )
}
