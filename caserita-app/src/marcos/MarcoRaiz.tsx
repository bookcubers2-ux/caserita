import { useEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useNavigation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { cambiarDemo, enDemo } from '../lib/almacen'
import { horaCorta } from '../lib/horarios'
import { modoDemo } from '../services/api'
import { useStore } from '../store'
import ElegirLugar from '../components/ElegirLugar'
import { Toast } from '../components/ui'

/** Las pestañas guardan su lugar: al volver a "Inicio" se sigue donde uno estaba, como en una app. */
const PESTANAS = ['/', '/mapa', '/pedidos', '/perfil', '/vendedor', '/vendedor/pedidos', '/vendedor/hoy']

const BOTON = 'tap -my-1 shrink-0 rounded-full px-3 py-1 font-bold underline underline-offset-4'

/**
 * Franja de arriba para lo que el vecino tiene que saber siempre: que está viendo datos de
 * ejemplo, o que no hay señal y lo que ve puede no estar al día.
 */
function Franja() {
  const { errorRed, cargando, actualizadoEn, refrescar } = useStore()
  const sinSenal = Boolean(errorRed) && !cargando
  const visible = modoDemo || sinSenal

  useEffect(() => {
    document.documentElement.classList.toggle('con-franja', visible)
    return () => document.documentElement.classList.remove('con-franja')
  }, [visible])

  if (sinSenal) {
    return (
      <div role="alert" className="sticky top-0 z-[60] flex h-10 items-center justify-center gap-2 bg-ink px-4 text-sm font-semibold text-background">
        <WifiOff className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{actualizadoEn ? `Sin señal · datos de las ${horaCorta(actualizadoEn)}` : 'Sin señal'}</span>
        <button type="button" onClick={() => void refrescar()} className={BOTON}>
          Reintentar
        </button>
      </div>
    )
  }
  if (!visible) return null
  return (
    <div role="note" className="sticky top-0 z-[60] flex h-10 items-center justify-center gap-2 bg-ambar px-4 text-sm font-semibold text-ink">
      <span className="truncate">Demostración: negocios y pedidos de ejemplo</span>
      {enDemo && (
        <button type="button" onClick={() => cambiarDemo(false)} className={BOTON}>
          Salir
        </button>
      )}
    </div>
  )
}

/** Barrita de arriba si una pantalla tarda en descargarse (el mapa, la primera vez). */
function Progreso() {
  const ocupado = useNavigation().state !== 'idle'
  const [tarda, setTarda] = useState(false)

  useEffect(() => {
    if (!ocupado) return
    const t = window.setTimeout(() => setTarda(true), 200)
    return () => {
      window.clearTimeout(t)
      setTarda(false)
    }
  }, [ocupado])

  return ocupado && tarda ? <div className="cargando-pantalla animate-progreso" aria-hidden /> : null
}

/** Lo que rodea a todas las pantallas: avisos, el panel de la ubicación y el recuerdo del scroll. */
export default function MarcoRaiz() {
  const { toast } = useStore()
  return (
    <>
      <Progreso />
      <Franja />
      <Outlet />
      <ElegirLugar />
      {toast && <Toast key={toast} mensaje={toast} />}
      <ScrollRestoration getKey={(location) => (PESTANAS.includes(location.pathname) ? location.pathname : location.key)} />
    </>
  )
}
