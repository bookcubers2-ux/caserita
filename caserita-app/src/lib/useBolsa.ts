import { useEffect, useState } from 'react'
import type { BolsaConVendedor } from '../types'
import { ErrorApi, fallaDe, getBolsa } from '../services/api'
import type { Falla as FallaDeRed } from '../services/api'
import { useStore } from '../store'

type Falla = 'no-existe' | FallaDeRed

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
  // Si se agota mientras alguien está reservando, la ficha no puede desaparecer de golpe: sigue la última que se vio.
  const [ultima, setUltima] = useState(enVenta)
  if (enVenta && enVenta !== ultima) setUltima(enVenta)
  const hayQuePedirla = Boolean(id) && !enVenta && !cargando

  useEffect(() => {
    if (!id || !hayQuePedirla) return
    let vivo = true
    getBolsa(id).then(
      (bolsa) => vivo && setSuelta({ id, bolsa }),
      (e) => vivo && setSuelta({ id, falla: e instanceof ErrorApi && e.status === 404 ? 'no-existe' : fallaDe(e) }),
    )
    return () => {
      vivo = false
    }
  }, [id, hayQuePedirla, intento])

  const pedida = suelta?.id === id ? suelta : null
  const vista = ultima?.id === id && pedida?.falla !== 'no-existe' ? ultima : undefined
  const bolsa = enVenta ?? pedida?.bolsa ?? vista
  return {
    bolsa,
    falla: bolsa ? undefined : pedida?.falla,
    reintentar: () => setIntento((n) => n + 1),
  }
}
