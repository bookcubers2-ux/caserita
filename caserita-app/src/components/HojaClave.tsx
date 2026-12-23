import { useState } from 'react'
import type { FormEvent } from 'react'
import { sincronizarAvisos } from '../lib/avisos'
import * as api from '../services/api'
import { useStore, useUsuario } from '../store'
import Hoja from './Hoja'
import { CasilleroClave } from './CasilleroClave'
import { PedirEnlace } from './Ingreso'
import { Button } from './ui'

/**
 * Cambiar la contraseña, o ponerle la primera a quien entró con Google. También sirve para dejar la
 * provisoria que dio el equipo.
 */
export default function HojaClave({ onCerrar }: { onCerrar: () => void }) {
  const { mostrarToast, cuenta, entrada, refrescar } = useStore()
  // Se decide al abrir: al guardarla ya tiene contraseña y el título no tiene que cambiar mientras se cierra.
  const [tiene] = useState(useUsuario().contrasena === 'tiene')
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  return (
    <Hoja titulo={tiene ? 'Cambiar mi contraseña' : 'Crear contraseña'} onCerrar={onCerrar}>
      {(cerrar) => {
        const enviar = async (e: FormEvent) => {
          e.preventDefault()
          e.stopPropagation()
          if (tiene && !actual) return setError('Escribe tu contraseña de ahora.')
          if (nueva.length < 8) return setError('Tu contraseña necesita al menos 8 letras o números.')
          setError('')
          setEnviando(true)
          try {
            await api.cambiarClave(actual, nueva)
            mostrarToast(tiene ? 'Cambiaste tu contraseña' : 'Contraseña creada')
            void sincronizarAvisos(['pedidos', 'novedades'])
            void refrescar()
            return cerrar()
          } catch (e) {
            setError(e instanceof Error && e.message ? e.message : 'No pudimos guardarla. Inténtalo de nuevo.')
          }
          setEnviando(false)
        }
        return (
          <form onSubmit={enviar} noValidate className="space-y-4 pb-2">
            <p className="text-base font-semibold text-ink">{cuenta?.correo}</p>
            {error && (
              <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
                {error}
              </p>
            )}
            <input type="email" name="email" autoComplete="username" value={cuenta?.correo ?? ''} readOnly hidden />
            {tiene && (
              <CasilleroClave
                etiqueta="Tu contraseña de ahora"
                placeholder="Contraseña de ahora"
                autoComplete="current-password"
                value={actual}
                onChange={(e) => setActual(e.target.value.slice(0, 100))}
                autoFocus
              />
            )}
            <CasilleroClave
              etiqueta="Tu contraseña nueva"
              placeholder={tiene ? 'Contraseña nueva (8 o más)' : 'Contraseña (8 o más)'}
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value.slice(0, 100))}
            />
            <Button full type="submit" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar'}
            </Button>
            {tiene && entrada.recuperar && cuenta?.correo && (
              <PedirEnlace correo={cuenta.correo} onError={setError}>
                ¿Olvidaste tu contraseña?
              </PedirEnlace>
            )}
          </form>
        )
      }}
    </Hoja>
  )
}
