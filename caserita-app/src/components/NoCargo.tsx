import { useState } from 'react'
import { Clock, WifiOff } from 'lucide-react'
import type { Falla } from '../services/api'
import { Button, Vacio } from './ui'

/** Cuando algo no se pudo traer. Dice de quién es el problema: la señal del celular, o Caserita con mucha gente. */
export default function NoCargo({ que, falla, onReintentar }: { que: string; falla: Falla; onReintentar: () => unknown }) {
  const [probando, setProbando] = useState(false)
  const reintentar = async () => {
    setProbando(true)
    // Aunque conteste en el acto se nota que lo intentó.
    await Promise.all([onReintentar(), new Promise((r) => window.setTimeout(r, 500))]).catch(() => undefined)
    setProbando(false)
  }
  const nuestra = falla === 'servidor'
  return (
    <Vacio icono={nuestra ? <Clock className="size-8" aria-hidden /> : <WifiOff className="size-8" aria-hidden />} titulo={`No pudimos cargar ${que}`}>
      <p className="mt-1 text-sm text-muted-foreground">{nuestra ? 'Hay mucha gente. Intenta en un momento.' : 'Revisa tu conexión.'}</p>
      <Button full className="mt-5" disabled={probando} onClick={() => void reintentar()}>
        {probando ? 'Cargando…' : 'Reintentar'}
      </Button>
    </Vacio>
  )
}
