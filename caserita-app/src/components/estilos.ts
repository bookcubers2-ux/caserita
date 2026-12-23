/** Las piezas que se repiten en toda la app: una tarjeta con filas y los atajos cuadrados. */
export const TARJETA = 'overflow-hidden rounded-3xl border border-border bg-card shadow-suave'

/** Una fila que se toca. Adentro va <Fila>. */
export const FILA = 'tap group flex w-full items-center gap-4 pl-5 text-left text-base font-medium text-ink hover:bg-surface'

/** Un atajo: ícono arriba y una o dos palabras abajo. */
export const ATAJO =
  'tap flex min-h-24 min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-3xl border border-border bg-card px-1 text-center text-sm font-semibold leading-tight text-ink shadow-suave hover:bg-surface [&_svg]:size-6 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]'

/** Lo que casi nunca se usa: un texto subrayado, al final. */
export const DISCRETO = 'tap mx-auto block min-h-11 px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4'
