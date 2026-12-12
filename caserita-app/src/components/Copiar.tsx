import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'

const TEXTO = { listo: 'Copiar', copiado: 'Copiado', error: 'Escríbelo a mano' }

/** Forma antigua de copiar: no pide permiso, por eso sirve dentro de Instagram o Facebook. */
function copiarALaAntigua(texto: string): boolean {
  const caja = document.createElement('textarea')
  caja.value = texto
  caja.readOnly = true
  caja.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'
  document.body.appendChild(caja)
  caja.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    caja.remove()
  }
}

async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return copiarALaAntigua(texto)
  }
}

/**
 * Botón chico que copia un texto. `que` dice qué se copia, para lectores de pantalla.
 * El resultado se avisa en el mismo botón: un toast quedaría detrás del modal de pago.
 */
export default function Copiar({ texto, que }: { texto: string; que: string }) {
  const [estado, setEstado] = useState<keyof typeof TEXTO>('listo')

  useEffect(() => {
    if (estado === 'listo') return
    const t = setTimeout(() => setEstado('listo'), 2500)
    return () => clearTimeout(t)
  }, [estado])

  const copiar = async () => setEstado((await copiarTexto(texto)) ? 'copiado' : 'error')

  return (
    <button
      type="button"
      onClick={copiar}
      className="tap inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-bold text-brand-dark hover:bg-brand-soft"
    >
      {estado === 'copiado' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{TEXTO[estado]}</span>
      {estado === 'listo' && <span className="sr-only"> {que}</span>}
    </button>
  )
}
