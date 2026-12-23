import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CasilleroClave } from '../components/CasilleroClave'
import { Button, LinkButton } from '../components/ui'
import { ErrorApi } from '../services/errores'
import { useStore } from '../store'
import { useTitulo } from '../lib/useTitulo'

/**
 * Llega desde el correo de «¿Olvidaste tu contraseña?». El enlace viene después de «#», así que
 * nunca pasó por ningún servidor; se lee una vez y se saca de la barra para que no quede en el historial.
 */
export default function NuevaClave() {
  const { entrarConEnlace, mostrarToast } = useStore()
  const navigate = useNavigate()
  const [token] = useState(() => window.location.hash.slice(1))
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [vencido, setVencido] = useState(!token)
  const [enviando, setEnviando] = useState(false)

  useTitulo('Nueva contraseña · Caserita', 'Crea una contraseña nueva para tu cuenta de Caserita.')

  useEffect(() => {
    if (window.location.hash) navigate('/nueva-clave', { replace: true })
  }, [navigate])

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (clave.length < 8) return setError('Tu contraseña necesita al menos 8 letras o números.')
    setError('')
    setEnviando(true)
    try {
      await entrarConEnlace(token, clave)
      mostrarToast('Listo: ya entraste')
      navigate('/perfil', { replace: true })
    } catch (err) {
      if (err instanceof ErrorApi && err.status === 410) setVencido(true)
      else setError(err instanceof Error && err.message ? err.message : 'No pudimos guardarla. Inténtalo de nuevo.')
      setEnviando(false)
    }
  }

  return (
    <div className="pagina pb-10 pt-5">
      <div className="mx-auto max-w-md space-y-5">
        <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Nueva contraseña</h1>
        {vencido ? (
          <>
            <p className="text-base text-muted-foreground">Este enlace ya no sirve. Pide otro en «¿Olvidaste tu contraseña?».</p>
            <LinkButton to="/perfil" variant="brand">
              Ir a entrar
            </LinkButton>
          </>
        ) : (
          <form onSubmit={guardar} noValidate className="space-y-4">
            {error && (
              <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
                {error}
              </p>
            )}
            <CasilleroClave
              etiqueta="Contraseña nueva, de 8 o más"
              placeholder="Contraseña nueva (8 o más)"
              autoComplete="new-password"
              value={clave}
              onChange={(e) => setClave(e.target.value.slice(0, 100))}
              autoFocus
            />
            <Button full type="submit" disabled={enviando}>
              {enviando ? 'Un momento…' : 'Guardar y entrar'}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
