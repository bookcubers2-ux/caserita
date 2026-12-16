import { useState } from 'react'
import { KeyRound, Store } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import { ErrorApi, modoDemo } from '../services/api'
import { useStore } from '../store'
import { useTitulo } from '../lib/useTitulo'
import { Button, GhostButton } from './ui'

const NUMEROS = 8
/** El negocio de muestra con el que se prueba el panel en la demostración. */
const CODIGO_DE_EJEMPLO = '10000009'

/**
 * Puerta del panel: el negocio entra con su código, que le manda el equipo por WhatsApp.
 * No hay usuarios ni contraseñas que recordar: un negocio, un código.
 */
export default function EntrarNegocio() {
  const { entrarVendedor } = useStore()
  useTitulo('Entra a tu negocio · Caserita', 'Panel de Caserita para negocios de comida en Santa Cruz.')
  const [pin, setPin] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const entrar = async (codigo: string) => {
    setEnviando(true)
    setError('')
    try {
      await entrarVendedor(codigo)
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No pudimos entrar. Inténtalo de nuevo.')
      setPin('')
      setEnviando(false)
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (pin.length === NUMEROS) void entrar(pin)
      }}
      className="mx-auto max-w-sm space-y-5 rounded-3xl border border-border bg-card p-6 shadow-suave"
    >
      <div className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand-dark">
          <Store className="size-7" aria-hidden />
        </span>
        <h1 className="mt-3 text-xl font-extrabold text-ink">Entra a tu negocio</h1>
        <p className="mt-1 text-base text-muted-foreground">Con el código que te dio Caserita</p>
      </div>

      <label className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 focus-within:border-brand">
        <span className="sr-only">Código del negocio</span>
        <KeyRound className="size-5 shrink-0 text-brand-dark" aria-hidden />
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, NUMEROS))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="••••••••"
          className="min-h-14 w-full bg-transparent text-center font-mono text-3xl font-extrabold tracking-[0.25em] text-ink placeholder:text-border focus:outline-none"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-center text-sm font-bold text-ambar-ink">
          {error}
        </p>
      )}

      <Button full type="submit" disabled={pin.length < NUMEROS || enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </Button>

      {modoDemo && (
        <GhostButton full disabled={enviando} onClick={() => void entrar(CODIGO_DE_EJEMPLO)}>
          Entrar como negocio de ejemplo
        </GhostButton>
      )}

      <p className="text-center text-sm text-muted-foreground">
        ¿No tienes código?{' '}
        {WHATSAPP_CASERITA ? (
          <a
            href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, tengo un negocio de comida y quiero vender en Caserita.')}
            target="_blank"
            rel="noreferrer"
            className="font-bold text-brand-dark underline underline-offset-2"
          >
            Escríbenos por WhatsApp
          </a>
        ) : (
          'Pídeselo al equipo de Caserita.'
        )}
      </p>
    </form>
  )
}
