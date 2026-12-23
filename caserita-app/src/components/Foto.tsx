import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ShoppingBasket } from 'lucide-react'
import { urlFoto } from '../services/api'

/**
 * Imagen con respaldo: si la foto no carga, en vez de un hueco blanco
 * muestra un marcador con la identidad de Caserita.
 */
export default function Foto({
  src,
  alt,
  className = '',
  eager = false,
  style,
  viva = false,
  mini = false,
}: {
  src: string
  alt: string
  className?: string
  eager?: boolean
  style?: CSSProperties
  /** true = es la foto que crece al pasar de la tarjeta a la ficha. */
  viva?: boolean
  /** true = se ve chiquita: de las fotos de la app se baja la versión de 7 KB y no la de 60. */
  mini?: boolean
}) {
  const [fallo, setFallo] = useState(false)
  const marca = viva ? { 'data-foto-viva': '' } : {}

  if (fallo || !src) {
    return (
      <div role="img" aria-label={alt} style={style} {...marca} className={`grid place-items-center bg-brand-soft text-brand-dark/50 ${className}`}>
        <ShoppingBasket className="size-1/4 max-h-12 min-h-6" aria-hidden />
      </div>
    )
  }

  return (
    <img
      src={urlFoto(mini ? src.replace(/^\/img\//, '/img/mini/') : src)}
      alt={alt}
      width={720}
      height={540}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFallo(true)}
      style={style}
      {...marca}
      className={`bg-surface ${className}`}
    />
  )
}
