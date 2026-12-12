import { useState } from 'react'
import { Heart } from 'lucide-react'
import { vibrar } from '../lib/compartir'
import { alternarFavorito, esFavorito, useFavoritos, type Favorito } from '../lib/favoritos'
import { useStore } from '../store'

/** Guarda el negocio en favoritos, para encontrar rápido lo que publique. */
export default function Corazon({ vendedor, className = '' }: { vendedor: Favorito; className?: string }) {
  const { mostrarToast } = useStore()
  const guardado = esFavorito(useFavoritos(), vendedor.id)
  const [late, setLate] = useState(false)

  return (
    <button
      type="button"
      aria-pressed={guardado}
      aria-label={guardado ? `Quitar ${vendedor.nombre} de tus favoritos` : `Guardar ${vendedor.nombre} en tus favoritos`}
      onClick={() => {
        const quedo = alternarFavorito(vendedor)
        setLate(quedo)
        vibrar()
        if (quedo) mostrarToast(`Guardaste ${vendedor.nombre} en tus favoritos`)
      }}
      className={`tap grid size-11 place-items-center rounded-full bg-card/95 shadow-suave backdrop-blur ${className}`}
    >
      <Heart
        className={`size-5 ${guardado ? 'fill-rosa text-rosa' : 'text-ink'} ${late ? 'animate-latido' : ''}`}
        onAnimationEnd={() => setLate(false)}
        aria-hidden
      />
    </button>
  )
}
