import { enlaceWhatsApp } from './celular'

/** Abre el menú de compartir del celular. Donde no existe (casi siempre en computadora), va por WhatsApp. */
export async function compartir(texto: string, ruta: string): Promise<void> {
  const url = window.location.origin + ruta
  if (navigator.share) {
    // Rechaza también cuando la persona cierra el menú: no hay nada que avisar.
    await navigator.share({ text: texto, url }).catch(() => undefined)
    return
  }
  window.open(enlaceWhatsApp(null, `${texto}\n${url}`), '_blank', 'noreferrer')
}

/** Un golpecito en el celular al confirmar algo. El iPhone no lo permite desde una página. */
export const vibrar = (patron: number | number[] = 12) => void navigator.vibrate?.(patron)
