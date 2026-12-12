import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, RefreshCw } from 'lucide-react'
import { BackButton, Button, Nota, Skeleton } from './ui'

const PANTALLAS = [
  { to: '/cuentas', nombre: 'Cuentas' },
  { to: '/caseras', nombre: 'Caseras' },
]

function Entrada({ onEntrar, error }: { onEntrar: (clave: string) => void; error: string }) {
  const [clave, setClave] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (clave.trim()) onEntrar(clave.trim())
      }}
      className="mx-auto max-w-sm space-y-5 rounded-3xl border border-border bg-card p-6 shadow-card"
    >
      <div className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand-dark">
          <KeyRound className="size-7" aria-hidden />
        </span>
        <h2 className="mt-3 text-lg font-extrabold text-ink">Solo para el equipo</h2>
        <p className="mt-1 text-sm text-muted-foreground">Escribe la clave de administrador de Caserita.</p>
      </div>
      <label className="block">
        <span className="sr-only">Clave de administrador</span>
        <input
          type="password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          autoComplete="current-password"
          className="min-h-12 w-full rounded-2xl border border-border bg-surface px-4 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand"
        />
      </label>
      {error && (
        <p role="alert" className="text-center text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      <Button full type="submit" disabled={!clave.trim()}>
        Entrar
      </Button>
    </form>
  )
}

/** Marco de las pantallas del equipo: piden la clave y solo entonces muestran lo suyo. */
export default function PantallaEquipo({
  titulo,
  ruta,
  equipo,
  children,
}: {
  titulo: string
  ruta: string
  equipo: { clave: string; entrar: (clave: string) => void; datos: unknown; error: string; cargar: () => Promise<void> }
  children: ReactNode
}) {
  const { clave, entrar, datos, error, cargar } = equipo
  return (
    <div className="animate-rise pagina space-y-5 px-4 pb-10 pt-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <BackButton to="/" />
        <h1 className="text-xl font-extrabold text-ink lg:text-3xl">{titulo}</h1>
        {clave && datos !== null && (
          <button
            type="button"
            onClick={() => void cargar()}
            aria-label="Actualizar"
            className="tap grid size-11 place-items-center rounded-full text-brand-dark hover:bg-brand-soft"
          >
            <RefreshCw className="size-5" aria-hidden />
          </button>
        )}
      </div>

      {!clave ? (
        <Entrada onEntrar={entrar} error={error} />
      ) : (
        <>
          <nav aria-label="Pantallas del equipo" className="flex gap-2">
            {PANTALLAS.map((p) => (
              <Link
                key={p.to}
                to={p.to}
                aria-current={p.to === ruta ? 'page' : undefined}
                className={`tap rounded-full border px-4 py-2 text-sm font-semibold ${
                  p.to === ruta ? 'border-brand bg-brand text-primary-foreground' : 'border-border bg-card text-ink hover:bg-brand-soft'
                }`}
              >
                {p.nombre}
              </Link>
            ))}
          </nav>
          {error && <Nota>{error}</Nota>}
          {datos === null ? !error && <Skeleton className="h-48 w-full" /> : children}
        </>
      )}
    </div>
  )
}
