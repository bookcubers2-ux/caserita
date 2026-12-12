import { useSyncExternalStore } from 'react'

/** El aviso con el que Chrome ofrece instalar la app. Se guarda para mostrarlo cuando el vecino lo pida. */
interface AvisoInstalar extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let aviso: AvisoInstalar | null = null
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((o) => o())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  aviso = e as AvisoInstalar
  avisar()
})
window.addEventListener('appinstalled', () => {
  aviso = null
  avisar()
})

const escuchar = (o: () => void) => {
  oyentes.add(o)
  return () => void oyentes.delete(o)
}

/** ¿Ya se abrió desde el ícono de la pantalla de inicio? */
export const yaInstalada =
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** En iPhone no hay botón: se instala desde el menú Compartir de Safari. */
export const esIphone =
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** true mientras el navegador deje instalar con un toque. */
export const usePuedeInstalar = () => useSyncExternalStore(escuchar, () => aviso !== null)

export async function instalar(): Promise<boolean> {
  if (!aviso) return false
  await aviso.prompt()
  const { outcome } = await aviso.userChoice
  aviso = null
  avisar()
  return outcome === 'accepted'
}
