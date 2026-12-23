import { MessageCircle, SearchX } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import { useLugar } from '../lugar'
import { useStore } from '../store'
import { usePuedeAvisar } from '../lib/avisos'
import { AvisameCuandoHaya } from './Avisos'
import NoCargo from './NoCargo'
import Simbolo from './Simbolo'
import { EnlaceExterno, GhostButton, LinkButton, Vacio } from './ui'

/** Lo que se ve cuando no hay comida que mostrar. Dice por qué: sin señal, por el filtro o porque todavía nadie publicó. */
export default function SinBolsas({ filtrando = false, onLimpiar }: { filtrando?: boolean; onLimpiar?: () => void }) {
  const { errorRed, refrescar } = useStore()
  const { lugar } = useLugar()
  const puedeAvisar = usePuedeAvisar()

  if (filtrando) {
    return (
      <Vacio icono={<SearchX className="size-8" aria-hidden />} titulo="No encontramos nada con eso">
        <p className="mt-1 text-sm text-muted-foreground">Prueba con otra palabra o quita los filtros.</p>
        {onLimpiar && (
          <GhostButton full className="mt-5" onClick={onLimpiar}>
            Ver todo lo de hoy
          </GhostButton>
        )}
      </Vacio>
    )
  }

  if (errorRed) return <NoCargo que="la comida" falla={errorRed} onReintentar={refrescar} />

  const aviso = `Hola, quiero que me avisen cuando haya comida en Caserita.${lugar ? ` Estoy por ${lugar.nombre.replace(/^Cerca de /, '')}.` : ''}`

  return (
    <Vacio icono={<Simbolo className="h-9 w-auto text-brand" />} titulo="Hoy todavía no hay comida">
      <p className="mt-1 text-sm text-muted-foreground">
        Vuelve más tarde o te avisamos cuando haya.
      </p>
      <div className="mt-5 space-y-3">
        {puedeAvisar && <AvisameCuandoHaya />}
        {puedeAvisar === false && WHATSAPP_CASERITA && (
          <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, aviso)} variant="brand">
            <MessageCircle className="size-5" aria-hidden /> Avísame por WhatsApp
          </EnlaceExterno>
        )}
        <LinkButton to="/como-funciona">Cómo funciona</LinkButton>
      </div>
    </Vacio>
  )
}
