import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CENTRO_SCZ } from './data/seed'
import { nombreDelLugar, type Zona } from './data/zonas'
import { guardar, leer } from './lib/almacen'
import { distanciaKm, distanciaPorCalle } from './lib/geo'

/**
 * Dónde está el vecino, para mostrarle primero lo que tiene cerca. Se guarda solo en su
 * celular: ni la ubicación ni la zona se mandan al servidor ni a ningún otro lado.
 */
export interface Lugar {
  lat: number
  lng: number
  nombre: string
  /** true = lo dijo el celular; false = eligió una zona de la lista. */
  exacto: boolean
}

interface LugarStore {
  lugar: Lugar | null
  buscando: boolean
  error: string | null
  /** Devuelve si lo encontró. */
  usarGps: () => Promise<boolean>
  /** Al abrir la tienda: pide el permiso una vez y, si se lo dan, ordena todo por cercanía. */
  ubicarAlAbrir: () => void
  elegirZona: (z: Zona) => void
  /** Kilómetros por calle hasta un punto. Null si no sabemos dónde está. */
  distanciaA: (punto: { lat: number; lng: number }) => number | null
  eligiendo: boolean
  abrirSelector: () => void
  cerrarSelector: () => void
}

const CLAVE = 'lugar'
/** Cuándo se le pidió la ubicación por última vez sin que tocara nada. */
const CLAVE_PEDIDO = 'lugar-pedido'
const VOLVER_A_PEDIR_MS = 7 * 86_400_000
/** Más lejos que esto de la plaza no hay ningún negocio de Caserita. */
const LEJOS_KM = 60

/** Fina = el GPS, que tarda más. Para ordenar por cercanía alcanza con la de las antenas, que llega al toque. */
const pedirPosicion = (fina = true) =>
  new Promise<GeolocationPosition>((encontrada, fallo) => {
    if (!navigator.geolocation) return fallo(new Error('sin GPS'))
    navigator.geolocation.getCurrentPosition(encontrada, fallo, { enableHighAccuracy: fina, timeout: 10_000, maximumAge: fina ? 60_000 : 300_000 })
  })

const Ctx = createContext<LugarStore | null>(null)

export function LugarProvider({ children }: { children: ReactNode }) {
  const [lugar, setLugar] = useState<Lugar | null>(() => leer<Lugar | null>(CLAVE, null))
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [eligiendo, setEligiendo] = useState(false)

  const fijar = useCallback((l: Lugar) => {
    guardar(CLAVE, l)
    setLugar(l)
    setError(null)
  }, [])

  const usarGps = useCallback(async () => {
    setBuscando(true)
    setError(null)
    try {
      const { latitude: lat, longitude: lng } = (await pedirPosicion()).coords
      if (distanciaKm([lat, lng], CENTRO_SCZ) > LEJOS_KM) {
        setError('Parece que no estás en Santa Cruz. Elige la zona donde quieres recoger.')
        return false
      }
      fijar({ lat, lng, nombre: nombreDelLugar(lat, lng), exacto: true })
      return true
    } catch (e) {
      const negado = (e as GeolocationPositionError).code === 1
      setError(negado ? 'Tu celular no nos deja ver tu ubicación. Elige tu zona en la lista.' : 'No pudimos encontrarte. Elige tu zona en la lista.')
      return false
    } finally {
      setBuscando(false)
    }
  }, [fijar])

  const yaAbrio = useRef(false)
  const ubicarAlAbrir = useCallback(() => {
    if (yaAbrio.current) return
    yaAbrio.current = true
    // Quien ya eligió su zona, o ya está ubicado, no necesita que le pregunten.
    if (leer<Lugar | null>(CLAVE, null) || !navigator.geolocation) return
    const permiso = navigator.permissions?.query({ name: 'geolocation' }).then((p) => p.state) ?? Promise.resolve('prompt')
    permiso
      .catch(() => 'prompt')
      .then((estado) => {
        if (estado === 'denied') return null
        // Si cerró la pregunta sin contestar, no se le insiste cada vez que abre.
        if (estado !== 'granted' && Date.now() - leer(CLAVE_PEDIDO, 0) < VOLVER_A_PEDIR_MS) return null
        guardar(CLAVE_PEDIDO, Date.now())
        return pedirPosicion(false)
      })
      .then((p) => {
        // Pudo elegir una zona a mano mientras el celular buscaba.
        if (!p || leer<Lugar | null>(CLAVE, null)) return
        const { latitude: lat, longitude: lng } = p.coords
        if (distanciaKm([lat, lng], CENTRO_SCZ) <= LEJOS_KM) fijar({ lat, lng, nombre: nombreDelLugar(lat, lng), exacto: true })
      })
      .catch(() => undefined) // sin permiso o sin señal, la tienda sigue igual
  }, [fijar])

  const elegirZona = useCallback((z: Zona) => fijar({ ...z, exacto: false }), [fijar])

  // Quien ya dio permiso puede estar hoy en otro barrio: se actualiza sin preguntarle nada.
  useEffect(() => {
    const guardado = leer<Lugar | null>(CLAVE, null)
    if (!guardado?.exacto || !navigator.permissions) return
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((p) => (p.state === 'granted' ? pedirPosicion(false) : null))
      .then((p) => {
        if (!p) return
        const { latitude: lat, longitude: lng } = p.coords
        const semovio = distanciaKm([lat, lng], [guardado.lat, guardado.lng]) > 0.2
        if (semovio && distanciaKm([lat, lng], CENTRO_SCZ) <= LEJOS_KM) fijar({ lat, lng, nombre: nombreDelLugar(lat, lng), exacto: true })
      })
      .catch(() => undefined) // sigue con la última que teníamos
  }, [fijar])

  const value = useMemo<LugarStore>(
    () => ({
      lugar, buscando, error, usarGps, ubicarAlAbrir, elegirZona, eligiendo,
      distanciaA: (p) => (lugar ? distanciaPorCalle([lugar.lat, lugar.lng], [p.lat, p.lng]) : null),
      abrirSelector: () => {
        setError(null)
        setEligiendo(true)
      },
      cerrarSelector: () => setEligiendo(false),
    }),
    [lugar, buscando, error, usarGps, ubicarAlAbrir, elegirZona, eligiendo],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLugar(): LugarStore {
  const c = useContext(Ctx)
  if (!c) throw new Error('useLugar debe usarse dentro de LugarProvider')
  return c
}
