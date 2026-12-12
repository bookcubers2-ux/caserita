import { MessageCircle, SearchX, WifiOff } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import { useLugar } from '../lugar'
import { modoDemo } from '../services/api'
import { useStore } from '../store'
import Simbolo from './Simbolo'
import { Button, EnlaceExterno, GhostButton, LinkButton, Vacio } from './ui'

/** Lo que se ve cuando no hay comida que mostrar. Dice por qué: sin señal, por el filtro o porque todavía nadie publicó. */
export default function SinBolsas({ filtrando = false, onLimpiar }: { filtrando?: boolean; onLimpiar?: () => void }) {
  const { errorRed, refrescar } = useStore()
  const { lugar } = useLugar()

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

  if (errorRed) {
    return (
      <Vacio icono={<WifiOff className="size-8" aria-hidden />} titulo="No pudimos cargar la comida">
        <p className="mt-1 text-sm text-muted-foreground">Parece que no hay señal. Revisa tu conexión y vuelve a intentar.</p>
        <Button full className="mt-5" onClick={() => void refrescar()}>
          Reintentar
        </Button>
      </Vacio>
    )
  }

  const aviso = `Hola, quiero que me avisen cuando haya comida en Caserita.${lugar ? ` Estoy por ${lugar.nombre.replace(/^Cerca de /, '')}.` : ''}`

  return (
    <Vacio icono={<Simbolo className="h-9 w-auto text-brand" />} titulo="Todavía no hay comida publicada">
      <p className="mt-1 text-sm text-muted-foreground">
        Cada negocio publica lo que le sobró ese mismo día. Estamos empezando en Santa Cruz: date una vuelta más tarde o deja que te avisemos.
      </p>
      <div className="mt-5 space-y-3">
        {WHATSAPP_CASERITA && (
          <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, aviso)} variant="brand">
            <MessageCircle className="size-5" aria-hidden /> Avísame por WhatsApp
          </EnlaceExterno>
        )}
        {!modoDemo && <LinkButton to="/demo">Ver una demostración</LinkButton>}
        <LinkButton to="/como-funciona">Cómo funciona</LinkButton>
      </div>
    </Vacio>
  )
}
