import { useState } from 'react'
import { Star } from 'lucide-react'
import type { ReservaConBolsa } from '../types'
import { useStore } from '../store'
import Hoja from './Hoja'
import { Button } from './ui'

/** Estrellas para elegir (1 a 5). */
function Estrellas({ valor, onChange }: { valor: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Estrellas" className="flex justify-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={valor === n}
          aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
          onClick={() => onChange(n)}
          className="tap grid size-14 place-items-center rounded-full transition-transform active:scale-90"
        >
          <Star className={`size-10 ${n <= valor ? 'fill-ambar text-ambar' : 'text-muted-foreground/60'}`} aria-hidden />
        </button>
      ))}
    </div>
  )
}

const TEXTO: Record<number, string> = {
  1: 'Mal, no volvería',
  2: 'Regular',
  3: 'Bien',
  4: 'Muy bien',
  5: '¡Excelente!',
}

/** Panel para calificar al negocio después de recoger el pedido. */
export default function Calificar({ reserva, onCerrar }: { reserva: ReservaConBolsa; onCerrar: () => void }) {
  const { calificar, mostrarToast } = useStore()
  const [estrellas, setEstrellas] = useState(reserva.calificacion?.estrellas ?? 0)
  const [comentario, setComentario] = useState(reserva.calificacion?.comentario ?? '')
  const [enviando, setEnviando] = useState(false)
  const [falta, setFalta] = useState(false)

  const enviar = async (cerrar: () => void) => {
    if (!estrellas) return setFalta(true)
    setEnviando(true)
    try {
      await calificar(reserva.id, estrellas, comentario.trim())
      mostrarToast('¡Gracias! Tu opinión ayuda a otros vecinos')
      cerrar()
    } catch {
      setEnviando(false) // el aviso ya salió
    }
  }

  return (
    <Hoja titulo="¿Cómo te fue?" onCerrar={onCerrar}>
      {(cerrar) => (
        <div className="space-y-4">
          <p className="text-base text-muted-foreground">
            {reserva.bolsa?.titulo} · <b className="text-ink">{reserva.bolsa?.vendedor.nombre}</b>
          </p>
          <div>
            <Estrellas
              valor={estrellas}
              onChange={(n) => {
                setEstrellas(n)
                setFalta(false)
              }}
            />
            <p role={falta ? 'alert' : undefined} className={`mt-1 min-h-6 text-center text-base font-bold ${falta ? 'text-ambar-ink' : 'text-brand-dark'}`}>
              {falta ? 'Toca cuántas estrellas le das' : estrellas ? TEXTO[estrellas] : ' '}
            </p>
          </div>
          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value.slice(0, 300))}
            rows={3}
            placeholder="Cuéntales algo a otros vecinos (opcional)"
            aria-label="Tu comentario"
            className="w-full resize-none rounded-2xl border border-border bg-card p-4 text-base text-ink placeholder:text-muted-foreground focus:border-brand focus:outline-none"
          />
          <Button full onClick={() => enviar(cerrar)} disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar calificación'}
          </Button>
        </div>
      )}
    </Hoja>
  )
}
