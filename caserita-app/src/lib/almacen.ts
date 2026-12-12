/**
 * Lo que la app guarda en este celular. La demostración (/demo) guarda aparte, para que nada
 * de lo que se prueba ahí se mezcle con los pedidos de verdad.
 */
const LLAVE_DEMO = 'caserita:demo'

function leerDemo(): boolean {
  try {
    return sessionStorage.getItem(LLAVE_DEMO) === 'si'
  } catch {
    return false
  }
}

/** ¿Se está viendo la demostración? Dura lo que dure abierta la pestaña. */
export const enDemo = leerDemo()

/** Entra o sale de la demostración. Vuelve a abrir la página, para empezar con los otros datos. */
export function cambiarDemo(entrar: boolean, destino = '/') {
  try {
    if (entrar) sessionStorage.setItem(LLAVE_DEMO, 'si')
    else sessionStorage.removeItem(LLAVE_DEMO)
  } catch {
    // Sin almacenamiento no hay demostración: se abre la app normal.
  }
  window.location.replace(destino)
}

const prefijo = enDemo ? 'caserita-demo:' : 'caserita:'

export function leerTexto(clave: string): string | null {
  try {
    return localStorage.getItem(prefijo + clave)
  } catch {
    return null
  }
}

/** Devuelve false si no se pudo: sin espacio o con el almacenamiento bloqueado. */
export function guardarTexto(clave: string, valor: string): boolean {
  try {
    localStorage.setItem(prefijo + clave, valor)
    return true
  } catch {
    return false
  }
}

export function leer<T>(clave: string, porDefecto: T): T {
  const crudo = leerTexto(clave)
  if (crudo === null) return porDefecto
  try {
    return JSON.parse(crudo) as T
  } catch {
    return porDefecto
  }
}

export const guardar = (clave: string, valor: unknown) => guardarTexto(clave, JSON.stringify(valor))

export function borrar(clave: string) {
  try {
    localStorage.removeItem(prefijo + clave)
  } catch {
    // No había nada que borrar.
  }
}
