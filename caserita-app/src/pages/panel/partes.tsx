import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { COMISION_PCT, PRECIO_MAX, PRECIO_MIN, precioValido } from '../../data/precios'
import { finesSugeridos } from '../../lib/horarios'
import { bs } from '../../lib/texto'
import { Chip } from '../../components/ui'

/** Unidades de una sola publicación. Es el mismo tope que tiene el servidor. */
const CANTIDAD_MAX = 200

/** Con la coma o el punto adentro: si se borrara, «9.50» quedaría en 950. Que no lleve centavos se dice abajo. */
const soloPrecio = (texto: string) => (/^\d*[.,]?\d*/.exec(texto.replace(/[^\d.,]/g, ''))?.[0] ?? '').replace(',', '.').slice(0, 5)

const REDONDO =
  'tap grid shrink-0 place-items-center rounded-full border-2 border-brand bg-card text-brand-dark transition-transform active:scale-95 disabled:border-border disabled:text-muted-foreground/50 disabled:active:scale-100'

/** Menos y más, para no tener que escribir. `grande` es el del paso a paso. */
export function Contador({
  valor,
  onSumar,
  minimo = 1,
  etiqueta,
  grande = false,
}: {
  valor: number
  onSumar: (cuanto: number) => void
  minimo?: number
  etiqueta: string
  grande?: boolean
}) {
  const boton = `${REDONDO} ${grande ? 'size-16' : 'size-11'}`
  const icono = grande ? 'size-7' : 'size-5'
  return (
    <div role="group" aria-label={etiqueta} className={`flex items-center ${grande ? 'justify-center gap-6' : 'gap-2'}`}>
      <button type="button" className={boton} onClick={() => onSumar(-1)} disabled={valor <= minimo} aria-label="Uno menos">
        <Minus className={icono} strokeWidth={3} aria-hidden />
      </button>
      <span aria-live="polite" className={`text-center font-extrabold tabular-nums text-ink ${grande ? 'min-w-24 text-6xl' : 'min-w-8 text-xl'}`}>
        {valor}
      </span>
      <button type="button" className={boton} onClick={() => onSumar(1)} disabled={valor >= CANTIDAD_MAX} aria-label="Uno más">
        <Plus className={icono} strokeWidth={3} aria-hidden />
      </button>
    </div>
  )
}

/** Un precio en grande, con su "Bs" adelante. */
export function CasilleroPrecio({
  etiqueta,
  valor,
  onCambiar,
  ejemplo,
  destacado = false,
}: {
  etiqueta: string
  valor: string
  onCambiar: (valor: string) => void
  ejemplo: string
  destacado?: boolean
}) {
  return (
    <label
      className={`flex items-baseline gap-2 rounded-2xl border-2 bg-card px-5 py-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25 ${destacado ? 'border-brand' : 'border-border'}`}
    >
      <span className="sr-only">{etiqueta}</span>
      <span className={`text-2xl font-bold ${destacado ? 'text-brand' : 'text-muted-foreground'}`}>Bs</span>
      <input
        inputMode="numeric"
        autoComplete="off"
        value={valor}
        onChange={(e) => onCambiar(soloPrecio(e.target.value))}
        placeholder={ejemplo}
        // El tamaño va en style: la regla de 16 px de los casilleros le gana a las clases.
        style={{ fontSize: '2.25rem', lineHeight: '2.75rem' }}
        className={`w-full min-w-0 bg-transparent font-extrabold placeholder:font-bold placeholder:text-border focus:outline-none ${destacado ? 'text-brand' : 'text-ink'}`}
      />
    </label>
  )
}

/** Para lo que cuesta menos del mínimo, o más del tope: cómo venderlo igual. */
export function AvisoPaquete({ precio }: { precio: number }) {
  if (!(precio > 0) || precioValido(precio)) return null
  if (!Number.isInteger(precio)) {
    return <p className="rounded-2xl bg-ambar-soft p-4 text-sm font-semibold text-ambar-ink">Sin centavos: pon Bs {Math.max(PRECIO_MIN, Math.floor(precio))} o Bs {Math.max(PRECIO_MIN, Math.ceil(precio))}.</p>
  }
  return (
    <p className="rounded-2xl bg-ambar-soft p-4 text-sm font-semibold text-ambar-ink">
      {precio < PRECIO_MIN
        ? `El precio mínimo es Bs ${PRECIO_MIN}. Si cada uno cuesta menos, véndelos en paquete: por ejemplo, 4 cuñapés por Bs 10.`
        : `El precio máximo es Bs ${PRECIO_MAX}. Si es algo grande, como una torta entera, véndelo por porciones.`}
    </p>
  )
}

/** Cuánto le queda al negocio de cada venta, dicho antes de publicar. */
export function LoQueRecibes({ precio, cantidad = 1 }: { precio: number; cantidad?: number }) {
  if (!precioValido(precio) || cantidad < 1) return null
  return (
    <p className="rounded-2xl bg-brand-soft p-4 text-base text-brand-dark">
      {cantidad > 1 ? `Si vendes los ${cantidad}, recibes ` : 'Por cada uno recibes '}
      <b className="whitespace-nowrap">Bs {bs(cantidad * precio * (100 - COMISION_PCT))}</b>
      <span className="block text-sm">Caserita se queda con el {COMISION_PCT} %, solo si se vende.</span>
    </p>
  )
}

export interface Horas {
  inicio: string
  fin: string
}

/** Hasta qué hora se recoge: tres botones, y los relojes solo si ninguno le sirve. */
export function ElegirHora({ horas, onCambiar }: { horas: Horas; onCambiar: (h: Horas) => void }) {
  const [fines] = useState(() => finesSugeridos())
  const [otra, setOtra] = useState(() => !fines.includes(horas.fin))
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {fines.map((fin) => (
          <Chip
            key={fin}
            activo={!otra && horas.fin === fin}
            onClick={() => {
              setOtra(false)
              onCambiar({ ...horas, fin })
            }}
          >
            Hasta las {fin}
          </Chip>
        ))}
        <Chip activo={otra} onClick={() => setOtra(true)}>
          Otra hora
        </Chip>
      </div>
      {otra && (
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['Desde', 'inicio'],
              ['Hasta', 'fin'],
            ] as const
          ).map(([nombre, cual]) => (
            <label key={cual} className="block rounded-2xl border border-border bg-card px-4 py-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
              <span className="text-sm font-semibold text-muted-foreground">{nombre}</span>
              <input
                type="time"
                value={horas[cual]}
                onChange={(e) => onCambiar({ ...horas, [cual]: e.target.value })}
                className="mt-1 w-full min-w-0 appearance-none bg-transparent font-bold text-ink focus:outline-none"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
