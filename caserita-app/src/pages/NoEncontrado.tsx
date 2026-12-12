import { MapPinOff, RefreshCw } from 'lucide-react'
import { useTitulo } from '../lib/useTitulo'
import { Button, LinkButton } from '../components/ui'

export default function NoEncontrado() {
  useTitulo('Esta página no existe · Caserita')

  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-brand-soft text-brand-dark">
        <MapPinOff className="size-9" aria-hidden />
      </span>
      <h1 className="text-2xl font-extrabold text-ink">Esta página no existe</h1>
      <p className="text-base text-muted-foreground">El enlace que abriste no lleva a ninguna parte. Vuelve al inicio para ver qué hay hoy en Santa Cruz.</p>
      <div className="mt-2 w-full">
        <LinkButton to="/" variant="brand">
          Ir al inicio
        </LinkButton>
      </div>
    </div>
  )
}

/** Lo que se ve si la app se rompe: mejor una salida clara que una pantalla en blanco. */
export function AlgoFallo() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-ambar-soft text-ambar-ink">
        <RefreshCw className="size-9" aria-hidden />
      </span>
      <h1 className="text-2xl font-extrabold text-ink">Algo salió mal</h1>
      <p className="text-base text-muted-foreground">No es tu culpa. Vuelve a abrir Caserita: tus pedidos siguen guardados.</p>
      <Button full onClick={() => window.location.assign('/')}>
        Volver a abrir
      </Button>
    </div>
  )
}
