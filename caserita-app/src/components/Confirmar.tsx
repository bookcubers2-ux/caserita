import { useState } from 'react'
import { Button, GhostButton } from './ui'

/**
 * Pregunta antes de algo que no se puede deshacer. Ocupa el lugar del botón que la
 * abrió, sin ventana encima. Si la acción falla se cierra igual: el aviso ya salió.
 * Con `peligro`, el botón verde es el de volver atrás: lo fácil de tocar es no perder nada.
 */
export default function Confirmar({
  pregunta,
  si,
  no = 'Volver',
  onSi,
  onCerrar,
  peligro = false,
}: {
  pregunta: string
  si: string
  no?: string
  onSi: () => Promise<unknown>
  onCerrar: () => void
  peligro?: boolean
}) {
  const [enviando, setEnviando] = useState(false)

  const confirmar = async () => {
    setEnviando(true)
    await onSi().catch(() => undefined)
    setEnviando(false)
    onCerrar()
  }

  return (
    <div className="space-y-3 rounded-2xl bg-ambar-soft p-4">
      <p className="text-sm font-semibold text-ambar-ink">{pregunta}</p>
      {peligro ? (
        <div className="grid grid-cols-2 gap-3">
          <GhostButton onClick={confirmar} disabled={enviando} className="!text-destructive">
            {enviando ? 'Anotando…' : si}
          </GhostButton>
          <Button onClick={onCerrar} disabled={enviando}>
            {no}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <GhostButton onClick={onCerrar} disabled={enviando}>
            {no}
          </GhostButton>
          <Button onClick={confirmar} disabled={enviando}>
            {enviando ? 'Anotando…' : si}
          </Button>
        </div>
      )}
    </div>
  )
}
