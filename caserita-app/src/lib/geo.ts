/** Distancia en línea recta entre dos puntos, en kilómetros (haversine). */
export function distanciaKm([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]): number {
  const R = 6371
  const rad = (g: number) => (g * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLon = rad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

/**
 * Lo que se camina o se maneja de verdad: la línea recta siempre se queda corta.
 * En una ciudad como Santa Cruz el recorrido por calles ronda 1,25 veces esa línea.
 */
export const distanciaPorCalle = (a: [number, number], b: [number, number]) => distanciaKm(a, b) * 1.25

/** "a 650 m" o "a 1,2 km". Cuando solo se sabe la zona, "a unos 650 m". */
export function textoDistancia(km: number, aproximada = false): string {
  const metros = Math.max(50, Math.round(km * 20) * 50)
  const cuanto =
    metros < 1000 ? `${metros} m` : `${km.toLocaleString('es-BO', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`
  return `a ${aproximada ? 'unos ' : ''}${cuanto}`
}

/** Minutos a pie, o null si ya es para ir en auto o en micro. */
export function minutosAPie(km: number): number | null {
  const minutos = Math.max(1, Math.round((km * 1000) / 75))
  return minutos <= 30 ? minutos : null
}
