import { useEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useNavigation } from 'react-router-dom'
import { Clock, WifiOff } from 'lucide-react'
import { horaCorta } from '../lib/horarios'
import { useStore } from '../store'
import ElegirLugar from '../components/ElegirLugar'
import { Toast } from '../components/ui'

/** Las pestañas guardan su lugar: al volver a "Inicio" se sigue donde uno estaba, como en una app. */
const PESTANAS = ['/', '/mapa', '/pedidos', '/perfil', '/vendedor', '/vendedor/pedidos', '/vendedor/hoy']

const BOTON = 'tap -my-1 shrink-0 rounded-full px-3 py-1 font-bold underline underline-offset-4'

/** Franja de arriba cuando no hay señal: lo que se ve puede no estar al día. */
function Franja() {
  const { errorRed, cargando, actualizadoEn, refrescar } = useStore()
  const [probando, setProbando] = useState(false)
  const visible = errorRed !== null && !cargando

  useEffect(() => {
    document.documentElement.classList.toggle('con-franja', visible)
    return () => document.documentElement.classList.remove('con-franja')
  }, [visible])

  const reintentar = async () => {
    setProbando(true)
    await Promise.all([refrescar(), new Promise((r) => window.setTimeout(r, 500))])
    setProbando(false)
  }

  if (!visible) return null
  const que = errorRed === 'servidor' ? 'Hay mucha gente' : 'Sin señal'
  return (
    <div role="alert" className="sticky top-0 z-[60] flex h-10 items-center justify-center gap-2 bg-ambar px-4 text-sm font-semibold text-ink">
      {errorRed === 'servidor' ? <Clock className="size-4 shrink-0" aria-hidden /> : <WifiOff className="size-4 shrink-0" aria-hidden />}
      <span className="truncate">{actualizadoEn ? `${que} · visto ${horaCorta(actualizadoEn)}` : que}</span>
      <button type="button" disabled={probando} onClick={() => void reintentar()} className={BOTON}>
        {probando ? 'Cargando…' : 'Reintentar'}
      </button>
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
