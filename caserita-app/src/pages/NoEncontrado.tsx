import { MapPinOff } from 'lucide-react'
import { useTitulo } from '../lib/useTitulo'
import { LinkButton } from '../components/ui'

/** El enlace de un pedido, abierto en otro celular o en otro navegador. */
export const PedidoNoEncontrado = () => (
  <NoEncontrado titulo="No encontramos este pedido" texto="Cada pedido se ve solo en el celular y el navegador donde lo reservaste." />
)

export default function NoEncontrado({
  titulo = 'Esta página no existe',
  texto = 'El enlace que abriste no lleva a ninguna parte. Vuelve al inicio para ver qué hay hoy en Santa Cruz.',
}: {
  titulo?: string
  texto?: string
}) {
  useTitulo(`${titulo} · Caserita`)

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-brand-soft text-brand-dark">
        <MapPinOff className="size-9" aria-hidden />
      </span>
      <h1 className="text-2xl font-extrabold text-ink">{titulo}</h1>
      <p className="text-sm text-muted-foreground">{texto}</p>
      <div className="mt-2 w-full space-y-3">
        <LinkButton to="/" variant="brand">
          Ir al inicio
        </LinkButton>
        <LinkButton to="/mapa">Ver el mapa</LinkButton>
      </div>
    </div>
  )
}
