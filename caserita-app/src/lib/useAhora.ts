import { useEffect, useState } from 'react'

/** La hora actual, renovada cada tanto: así "quedan 12 min" no se queda congelado. */
export function useAhora(cadaMs = 30_000): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), cadaMs)
    return () => window.clearInterval(t)
  }, [cadaMs])
  return ahora
}
