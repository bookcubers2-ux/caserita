import { useCallback, useEffect, useState } from 'react'
import { ErrorApi } from '../services/errores'
import { useStore } from '../store'

const LLAVE = 'caserita:clave-admin'

function leerClave(): string {
  try {
    return sessionStorage.getItem(LLAVE) ?? ''
  } catch {
    return ''
  }
}

function guardarClave(clave: string) {
  try {
    if (clave) sessionStorage.setItem(LLAVE, clave)
    else sessionStorage.removeItem(LLAVE)
  } catch {
    // sin almacenamiento: se vuelve a pedir al recargar
  }
}

/** Datos de una pantalla del equipo. La clave de administrador se escribe una vez por pestaña. */
export function useEquipo<T>(leer: (clave: string) => Promise<T>) {
  const { mostrarToast } = useStore()
  const [clave, setClave] = useState(leerClave)
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      setDatos(await leer(clave))
      setError('')
      guardarClave(clave)
    } catch (e) {
      const mala = e instanceof ErrorApi && e.status === 401
      if (mala) {
        guardarClave('')
        setClave('')
        setDatos(null)
      }
      setError(mala ? 'Esa clave no es correcta' : e instanceof ErrorApi ? e.message : 'No pudimos cargar los datos')
    }
  }, [clave, leer])

  useEffect(() => {
    if (clave) void cargar()
  }, [clave, cargar])

  /** Hace un cambio, avisa cómo salió y trae los datos de nuevo. Devuelve si salió bien. */
  const hacer = async (cambio: (clave: string) => Promise<unknown>, listo: string): Promise<boolean> => {
    let bien = true
    try {
      await cambio(clave)
      mostrarToast(listo)
    } catch (e) {
      bien = false
      mostrarToast(e instanceof ErrorApi ? e.message : 'No se pudo anotar. Inténtalo de nuevo')
    }
    await cargar()
    return bien
  }

  return { clave, entrar: setClave, datos, error, cargar, hacer }
}
