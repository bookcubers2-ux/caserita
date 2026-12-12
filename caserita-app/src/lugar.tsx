import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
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
  elegirZona: (z: Zona) => void
  /** Kilómetros por calle hasta un punto. Null si no sabemos dónde está. */
  distanciaA: (punto: { lat: number; lng: number }) => number | null
  eligiendo: boolean
  abrirSelector: () => void
  cerrarSelector: () => void
}

const CLAVE = 'lugar'
/** Más lejos que esto de la plaza no hay ningún negocio de Caserita. */
const LEJOS_KM = 60

const pedirPosicion = () =>
  new Promise<GeolocationPosition>((encontrada, fallo) => {
    if (!navigator.geolocation) return fallo(new Error('sin GPS'))
    navigator.geolocation.getCurrentPosition(encontrada, fallo, { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 })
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

  const elegirZona = useCallback((z: Zona) => fijar({ ...z, exacto: false }), [fijar])

  // Quien ya dio permiso puede estar hoy en otro barrio: se actualiza sin preguntarle nada.
  useEffect(() => {
    const guardado = leer<Lugar | null>(CLAVE, null)
    if (!guardado?.exacto || !navigator.permissions) return
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((p) => (p.state === 'granted' ? pedirPosicion() : null))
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
      lugar, buscando, error, usarGps, elegirZona, eligiendo,
      distanciaA: (p) => (lugar ? distanciaPorCalle([lugar.lat, lugar.lng], [p.lat, p.lng]) : null),
      abrirSelector: () => {
        setError(null)
        setEligiendo(true)
      },
      cerrarSelector: () => setEligiendo(false),
    }),
    [lugar, buscando, error, usarGps, elegirZona, eligiendo],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLugar(): LugarStore {
  const c = useContext(Ctx)
  if (!c) throw new Error('useLugar debe usarse dentro de LugarProvider')
  return c
}
