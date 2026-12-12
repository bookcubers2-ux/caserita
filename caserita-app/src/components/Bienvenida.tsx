import { useRef } from 'react'
import { HandCoins, LocateFixed, Search, ShoppingBag } from 'lucide-react'
import { guardarTexto, leerTexto } from '../lib/almacen'
import { useLugar } from '../lugar'
import Hoja from './Hoja'
import { Button, GhostButton } from './ui'

const CLAVE = 'tour-visto'

/** ¿Es la primera vez que esta persona abre el inicio? */
// eslint-disable-next-line react-refresh/only-export-components
export const faltaBienvenida = () => leerTexto(CLAVE) !== 'si'

const PASOS = [
  { Icono: Search, titulo: 'Mira qué hay cerca', texto: 'Ves qué es, cuánto cuesta y hasta qué hora se recoge.' },
  { Icono: HandCoins, titulo: 'Reserva sin crear cuenta', texto: 'Solo tu nombre. Pagas con QR o en efectivo al recoger.' },
  { Icono: ShoppingBag, titulo: 'Recoge con tu código', texto: 'Vas al negocio en el horario y te llevas tu comida.' },
]

/** Saludo de la primera visita. Aparece sobre el inicio, nunca tapando un enlace que alguien compartió. */
export default function Bienvenida({ onCerrar }: { onCerrar: () => void }) {
  const { usarGps, abrirSelector, buscando } = useLugar()
  /** Lo que eligió antes de cerrar: la lista de zonas se abre cuando este panel ya se fue. */
  const quiereZona = useRef(false)

  return (
    <Hoja
      titulo="Bienvenido a Caserita"
      onCerrar={() => {
        guardarTexto(CLAVE, 'si')
        onCerrar()
        if (quiereZona.current) abrirSelector()
      }}
    >
      {(cerrar) => (
        <div className="space-y-5">
          <p className="text-base text-ink">Comida del día que hoy sobró en buen estado, con descuento y cerca de ti.</p>
          <ol className="space-y-4">
            {PASOS.map(({ Icono, titulo, texto }) => (
              <li key={titulo} className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-dark">
                  <Icono className="size-5" aria-hidden />
                </span>
                <span>
                  <b className="block text-base text-ink">{titulo}</b>
                  <span className="text-sm text-muted-foreground">{texto}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="space-y-3 border-t border-border pt-5">
            <p className="text-base font-bold text-ink">¿Dónde quieres recoger?</p>
            <Button full disabled={buscando} onClick={async () => (await usarGps()) && cerrar()}>
              <LocateFixed className={`size-5 ${buscando ? 'animate-spin' : ''}`} aria-hidden />
              {buscando ? 'Buscándote…' : 'Usar mi ubicación'}
            </Button>
            <GhostButton
              full
              onClick={() => {
                quiereZona.current = true
                cerrar()
              }}
            >
              Elegir mi zona
            </GhostButton>
            <button type="button" onClick={cerrar} className="tap mx-auto block min-h-11 px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4">
              Ahora no, solo quiero mirar
            </button>
          </div>
        </div>
      )}
    </Hoja>
  )
}
