import { useCallback, useEffect, useRef } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { X } from 'lucide-react'

/** Cuánto hay que bajarla con el dedo para que se cierre. */
const CIERRA_PX = 90
const CIERRE_MS = 200

/**
 * Panel que sube desde abajo, como en las apps de delivery; en la computadora sale al centro.
 * Se cierra con la X, tocando afuera, arrastrándolo, con Escape o con el botón atrás de Android.
 * Es un <dialog> del navegador: lo de atrás queda bloqueado y el lector de pantalla no se pierde.
 */
export default function Hoja({
  titulo,
  onCerrar,
  children,
  pie,
}: {
  titulo: string
  onCerrar: () => void
  children: ReactNode | ((cerrar: () => void) => ReactNode)
  /** Lo que queda siempre a la vista abajo, casi siempre el botón principal. */
  pie?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const cerrando = useRef(false)
  const toque = useRef<{ y: number; cuando: number } | null>(null)
  // Quien la abre suele pasar una función nueva en cada render: se usa siempre la última.
  const alCerrar = useRef(onCerrar)
  useEffect(() => {
    alCerrar.current = onCerrar
  })

  useEffect(() => {
    const hoja = ref.current!
    const antes = document.activeElement
    if (!hoja.open) hoja.showModal()
    const raiz = document.documentElement
    raiz.classList.add('sin-scroll')

    // El teclado del celular tapa lo que está pegado abajo: la hoja se apoya encima de él.
    const vista = window.visualViewport
    const acomodar = () => {
      const tapado = vista ? window.innerHeight - vista.height - vista.offsetTop : 0
      // Menos que esto no es un teclado, es la barra del navegador.
      const conTeclado = tapado > 120
      hoja.style.setProperty('--teclado', conTeclado ? `${Math.round(tapado)}px` : '0px')
      // En lo que queda de pantalla no entran el casillero y el botón de abajo: todo baja junto.
      hoja.classList.toggle('con-teclado', conTeclado)
    }
    const alCambiar = () => {
      acomodar()
      const casillero = document.activeElement
      if (hoja.classList.contains('con-teclado') && casillero && casillero !== hoja && hoja.contains(casillero)) casillero.scrollIntoView({ block: 'center' })
    }
    vista?.addEventListener('resize', alCambiar)
    vista?.addEventListener('scroll', acomodar)
    return () => {
      raiz.classList.remove('sin-scroll')
      vista?.removeEventListener('resize', alCambiar)
      vista?.removeEventListener('scroll', acomodar)
      // Quien usa teclado o lector de pantalla sigue donde estaba. A un casillero no: se abriría el teclado.
      if (antes instanceof HTMLElement && antes.isConnected && !antes.matches('input, textarea')) antes.focus({ preventScroll: true })
    }
  }, [])

  const cerrar = useCallback(() => {
    if (cerrando.current) return
    cerrando.current = true
    ref.current?.setAttribute('data-cerrando', '')
    window.setTimeout(() => alCerrar.current(), CIERRE_MS)
  }, [])

  const mover = (px: number) => {
    const hoja = ref.current!
    hoja.style.setProperty('--arrastre', `${px}px`)
    hoja.style.transform = px ? `translateY(${px}px)` : ''
  }

  const alTocar = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || (e.target as Element).closest('button')) return
    toque.current = { y: e.clientY, cuando: e.timeStamp }
    e.currentTarget.setPointerCapture(e.pointerId)
    // Mientras dura la animación de entrada manda ella: sin quitarla, el dedo no mueve nada.
    ref.current!.style.animation = 'none'
    ref.current!.style.transition = 'none'
  }
  const alArrastrar = (e: PointerEvent) => {
    if (toque.current) mover(Math.max(0, e.clientY - toque.current.y))
  }
  const alSoltar = (e: PointerEvent) => {
    if (!toque.current) return
    const bajo = e.clientY - toque.current.y
    const rapido = bajo / Math.max(1, e.timeStamp - toque.current.cuando) > 0.6
    toque.current = null
    const hoja = ref.current!
    if (bajo > CIERRA_PX || (rapido && bajo > 24)) {
      hoja.style.animation = ''
      cerrar()
      return
    }
    hoja.style.transition = 'transform 0.2s ease'
    mover(0)
  }

  return (
    <dialog
      ref={ref}
      className="hoja"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        cerrar()
      }}
      onClose={() => {
        if (!cerrando.current) alCerrar.current()
      }}
      onClick={(e) => {
        if (e.target === ref.current) cerrar()
      }}
    >
      <header
        className="relative shrink-0 touch-none px-5 pb-3 pt-6 sm:touch-auto"
        onPointerDown={alTocar}
        onPointerMove={alArrastrar}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        <span aria-hidden className="absolute left-1/2 top-2.5 h-1.5 w-11 -translate-x-1/2 rounded-full bg-ink/15 sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-ink">{titulo}</h2>
          <button
            type="button"
            onClick={cerrar}
            aria-label="Cerrar"
            className="tap -mr-2 grid size-12 shrink-0 place-items-center rounded-full text-ink hover:bg-surface"
          >
            <X className="size-6" aria-hidden />
          </button>
        </div>
      </header>
      <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 ${pie ? 'pb-5' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]'}`}>
        {typeof children === 'function' ? children(cerrar) : children}
      </div>
      {pie && <div className="shrink-0 bg-card px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 shadow-barra">{pie}</div>}
    </dialog>
  )
}
