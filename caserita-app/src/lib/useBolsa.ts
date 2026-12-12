import { useEffect, useState } from 'react'
import type { BolsaConVendedor } from '../types'
import { ErrorApi, getBolsa } from '../services/api'
import { useStore } from '../store'

type Falla = 'no-existe' | 'sin-senal'

/**
 * Un producto por su enlace. Si sigue a la venta sale de lo que ya está cargado; si no, se pide
 * aparte, porque un enlace compartido puede ser de algo que ya cerró. Distingue "ya no existe"
 * de "no hay señal": decir que algo se acabó cuando solo falló la red es mentir.
 */
export function useBolsa(id: string | undefined) {
  const { bolsas, cargando } = useStore()
  const enVenta = bolsas.find((b) => b.id === id)
  const [suelta, setSuelta] = useState<{ id: string; bolsa?: BolsaConVendedor; falla?: Falla } | null>(null)
  const [intento, setIntento] = useState(0)
  const hayQuePedirla = Boolean(id) && !enVenta && !cargando

  useEffect(() => {
    if (!id || !hayQuePedirla) return
    let vivo = true
    getBolsa(id).then(
      (bolsa) => vivo && setSuelta({ id, bolsa }),
      (e) => vivo && setSuelta({ id, falla: e instanceof ErrorApi && e.status === 404 ? 'no-existe' : 'sin-senal' }),
    )
    return () => {
      vivo = false
    }
  }, [id, hayQuePedirla, intento])

  const pedida = suelta?.id === id ? suelta : null
  return {
    bolsa: enVenta ?? pedida?.bolsa,
    falla: enVenta ? undefined : pedida?.falla,
    reintentar: () => {
      setSuelta(null)
      setIntento((n) => n + 1)
    },
  }
}
