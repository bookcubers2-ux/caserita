import { ErrorApi } from '../services/errores'
import { contarFalla } from '../services/api'

/**
 * Si la app se rompe en el celular de alguien, el equipo se entera solo. Se manda en qué pantalla
 * fue y qué dijo el error; nunca quién era ni qué escribió.
 */
const MAX_POR_VISITA = 3
const vistas = new Set<string>()

/** Lo que no es una falla de Caserita: la señal, algo cancelado, o programas que la persona le puso a su navegador. */
const RUIDO = /failed to fetch|load failed|networkerror|network error|aborted|aborterror|timeout|resizeobserver|script error|extension:\/\/|dynamically imported module|importing a module|webkit\.messagehandlers|__gcrweb/i

export function anotarFalla(e: unknown) {
  if (e instanceof ErrorApi) return
  const detalle = (e instanceof Error ? `${e.name}: ${e.message} ${(e.stack ?? '').split('\n').slice(0, 3).join(' ')}` : String(e)).slice(0, 300)
  if (RUIDO.test(detalle) || vistas.has(detalle) || vistas.size >= MAX_POR_VISITA) return
  vistas.add(detalle)
  contarFalla(window.location.pathname, detalle)
}

export function vigilarFallas() {
  window.addEventListener('error', (e) => anotarFalla(e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => anotarFalla(e.reason))
}
