import { useStore } from '../store'

/** Lo que se ve cuando no hay nada para mostrar: cada publicación dura solo el día. */
export default function SinBolsas({ filtrando = false }: { filtrando?: boolean }) {
  const { errorRed } = useStore()
  const [titulo, texto] = errorRed
    ? ['No pudimos cargar la comida', 'Revisa tu conexión y toca Reintentar.']
    : filtrando
      ? ['No hay nada con ese filtro', 'Prueba otra categoría o borra la búsqueda.']
      : ['Ahora no hay comida publicada', 'Cada casera publica lo que le sobró ese mismo día. Vuelve más tarde.']

  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-card">
      <p className="text-sm font-bold text-ink">{titulo}</p>
      <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
    </div>
  )
}
