import { useState } from 'react'
import { reportar } from '../services/api'
import { useStore } from '../store'
import Hoja from './Hoja'
import { DISCRETO } from './estilos'
import { Button, GhostButton } from './ui'

type Tipo = 'opinion' | 'producto' | 'negocio'

const PREGUNTA: Record<Tipo, string> = {
  opinion: '¿Reportar esta opinión?',
  producto: '¿Reportar este producto?',
  negocio: '¿Reportar este negocio?',
}

/** Para avisar de algo ofensivo, falso o peligroso. Le llega al equipo, que puede sacarlo. */
export default function Reportar({ tipo, id, className = DISCRETO, onHecho }: { tipo: Tipo; id: string; className?: string; onHecho?: () => void }) {
  const { mostrarToast } = useStore()
  const [abierto, setAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (cerrar: () => void) => {
    setEnviando(true)
    try {
      await reportar(tipo, id)
      mostrarToast('Gracias. Lo vamos a revisar')
      cerrar()
      onHecho?.()
    } catch (e) {
      mostrarToast(e instanceof Error && e.message ? e.message : 'No se pudo enviar. Intenta de nuevo')
    }
    setEnviando(false)
  }

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={className}>
        Reportar
      </button>
      {abierto && (
        <Hoja titulo={PREGUNTA[tipo]} onCerrar={() => setAbierto(false)}>
          {(cerrar) => (
            <div className="space-y-4">
              <p className="text-base text-muted-foreground">
                {tipo === 'opinion' ? 'El equipo la revisa y no vuelves a ver nada de esa persona.' : 'El equipo lo revisa y lo saca si no corresponde.'}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <GhostButton onClick={cerrar} disabled={enviando}>
                  No
                </GhostButton>
                <Button onClick={() => void enviar(cerrar)} disabled={enviando}>
                  {enviando ? 'Enviando…' : 'Sí, reportar'}
                </Button>
              </div>
            </div>
          )}
        </Hoja>
      )}
    </>
  )
}
