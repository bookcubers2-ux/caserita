import { useState } from 'react'
import type { FormEvent } from 'react'
import * as api from '../services/api'
import { useStore } from '../store'
import Hoja from './Hoja'
import { CasilleroClave } from './Ingreso'
import { Button } from './ui'

/** Cambiar la contraseña de una cuenta de correo. También sirve para dejar la provisoria que dio el equipo. */
export default function HojaClave({ onCerrar }: { onCerrar: () => void }) {
  const { mostrarToast, cuenta } = useStore()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  return (
    <Hoja titulo="Cambiar mi contraseña" onCerrar={onCerrar}>
      {(cerrar) => {
        const enviar = async (e: FormEvent) => {
          e.preventDefault()
          e.stopPropagation()
          if (!actual) return setError('Escribe tu contraseña de ahora.')
          if (nueva.length < 8) return setError('Tu contraseña nueva necesita al menos 8 letras o números.')
          setError('')
          setEnviando(true)
          try {
            await api.cambiarClave(actual, nueva)
            mostrarToast('Cambiaste tu contraseña')
            return cerrar()
          } catch (e) {
            setError(e instanceof Error && e.message ? e.message : 'No pudimos cambiarla. Inténtalo de nuevo.')
          }
          setEnviando(false)
        }
        return (
          <form onSubmit={enviar} noValidate className="space-y-4 pb-2">
            <p className="text-base text-muted-foreground">
              Para <span className="font-semibold text-ink">{cuenta?.correo}</span>. Si te dimos una contraseña provisoria, escríbela como la de ahora.
            </p>
            {error && (
              <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
                {error}
              </p>
            )}
            <input type="email" name="email" autoComplete="username" value={cuenta?.correo ?? ''} readOnly hidden />
            <CasilleroClave
              etiqueta="Tu contraseña de ahora"
              placeholder="Tu contraseña de ahora"
              autoComplete="current-password"
              value={actual}
              onChange={(e) => setActual(e.target.value.slice(0, 100))}
              autoFocus
            />
            <CasilleroClave
              etiqueta="Tu contraseña nueva"
              placeholder="Contraseña nueva (8 o más)"
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value.slice(0, 100))}
            />
            <Button full type="submit" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar contraseña nueva'}
            </Button>
          </form>
        )
      }}
    </Hoja>
  )
}
