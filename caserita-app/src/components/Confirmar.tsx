import { useState } from 'react'
import { Button, GhostButton } from './ui'

/**
 * Pregunta antes de algo que no se puede deshacer. Ocupa el lugar del botón que la
 * abrió, sin ventana encima. Si la acción falla se cierra igual: el aviso ya salió.
 */
export default function Confirmar({
  pregunta,
  si,
  no = 'Volver',
  onSi,
  onCerrar,
}: {
  pregunta: string
  si: string
  no?: string
  onSi: () => Promise<unknown>
  onCerrar: () => void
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
      <div className="grid grid-cols-2 gap-3">
        <GhostButton onClick={onCerrar} disabled={enviando}>
          {no}
        </GhostButton>
        <Button onClick={confirmar} disabled={enviando}>
          {enviando ? 'Anotando…' : si}
        </Button>
      </div>
    </div>
  )
}
