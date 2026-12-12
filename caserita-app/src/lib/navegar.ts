import { useCallback } from 'react'
import { useNavigate, type NavigateOptions, type To } from 'react-router-dom'

/** Como navigate, pero con el paso animado entre pantallas. */
export function useIr() {
  const navigate = useNavigate()
  return useCallback((a: To, opciones?: NavigateOptions) => navigate(a, { viewTransition: true, ...opciones }), [navigate])
}

/** Vuelve a la pantalla de antes. Si se llegó por un enlace y no hay "antes", va a `respaldo`. */
export function useVolver(respaldo: string) {
  const navigate = useNavigate()
  return useCallback(() => {
    const hayAntes = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0
    if (hayAntes) navigate(-1)
    else navigate(respaldo, { replace: true, viewTransition: true })
  }, [navigate, respaldo])
}

/** La tarjeta que se tocó: su foto es la que crece hasta la ficha, y a la que vuelve al regresar. */
let tarjetaTocada = ''

export const esTarjetaTocada = (clave: string) => clave === tarjetaTocada

/** Solo una foto puede llevar el nombre a la vez: con dos, el navegador cancela la animación entera. */
export function tocarTarjeta(clave: string, foto: HTMLElement | null) {
  tarjetaTocada = clave
  document.querySelectorAll<HTMLElement>('[data-foto-viva]').forEach((otra) => {
    otra.style.removeProperty('view-transition-name')
    otra.removeAttribute('data-foto-viva')
  })
  if (!foto) return
  foto.style.setProperty('view-transition-name', 'foto')
  foto.setAttribute('data-foto-viva', '')
}
