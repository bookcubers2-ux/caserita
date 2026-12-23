import { useEffect, useRef } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { ArrowLeft, ChevronDown, ChevronRight, Star } from 'lucide-react'
import { descuento } from '../data/precios'
import { useVolver } from '../lib/navegar'
import { confianza } from '../lib/producto'
import type { Vendedor } from '../types'
import { TARJETA } from './estilos'

/** Un enlace a otra pantalla de la app, con el paso animado. */
export function Enlace(props: LinkProps) {
  return <Link viewTransition {...props} />
}

const BTN_BASE =
  'tap inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-bold transition-transform active:scale-[0.98] disabled:opacity-60 disabled:active:scale-100'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { full?: boolean }

export function Button({ full, className = '', type = 'button', ...rest }: BtnProps) {
  return (
    <button
      type={type}
      className={`${BTN_BASE} bg-brand text-primary-foreground shadow-lift hover:bg-brand-dark ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  )
}

export function GhostButton({ full, className = '', type = 'button', ...rest }: BtnProps) {
  return (
    <button
      type={type}
      className={`${BTN_BASE} border border-border bg-card font-semibold text-ink hover:bg-brand-soft ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  )
}

const ESTILO_ENLACE = {
  brand: 'bg-brand text-primary-foreground shadow-lift hover:bg-brand-dark',
  ghost: 'border border-border bg-card font-semibold text-ink hover:bg-brand-soft',
}

type Variante = keyof typeof ESTILO_ENLACE

export function LinkButton({ to, children, variant = 'ghost', ...rest }: LinkProps & { variant?: Variante }) {
  return (
    <Enlace to={to} className={`${BTN_BASE} w-full ${ESTILO_ENLACE[variant]}`} {...rest}>
      {children}
    </Enlace>
  )
}

/** Como LinkButton, pero abre otra app: WhatsApp o Google Maps. */
export function EnlaceExterno({ href, children, variant = 'ghost' }: { href: string; children: ReactNode; variant?: Variante }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`${BTN_BASE} w-full ${ESTILO_ENLACE[variant]}`}>
      {children}
    </a>
  )
}

export function Chip({ activo, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { activo?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      className={`tap inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors ${
        activo ? 'border-brand bg-brand text-primary-foreground' : 'border-border bg-card text-ink hover:bg-brand-soft'
      }`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-border/70 ${className}`} />
}

/** Vuelve a la pantalla anterior. `to` es adónde ir si se llegó por un enlace y no hay anterior. */
export function BackButton({ to, sobreFoto = false }: { to: string; sobreFoto?: boolean }) {
  const volver = useVolver(to)
  return (
    <button
      type="button"
      onClick={volver}
      aria-label="Atrás"
      className={`tap grid size-11 shrink-0 place-items-center rounded-full text-ink ${
        sobreFoto ? 'bg-card/95 shadow-suave backdrop-blur' : '-ml-2 hover:bg-surface'
      }`}
    >
      <ArrowLeft className="size-6" aria-hidden />
    </button>
  )
}

/** Cabecera de las pantallas que no son pestañas: flecha para volver y título. */
export function Cabecera({ titulo, volverA, children }: { titulo: string; volverA: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-14 items-center gap-2">
      <BackButton to={volverA} />
      <h1 className="min-w-0 flex-1 truncate text-xl font-extrabold text-ink lg:text-2xl">{titulo}</h1>
      {children}
    </header>
  )
}

/**
 * Estrellas del negocio. Si todavía nadie lo calificó, lo dice en vez de inventar una nota;
 * en las tarjetas chicas no dice nada, para no repetir "Nuevo" en todas.
 */
export function Confianza({ vendedor, corto = false }: { vendedor: Pick<Vendedor, 'rating' | 'opiniones' | 'entregados'>; corto?: boolean }) {
  if (!vendedor.rating) {
    return corto ? null : <span className="whitespace-nowrap text-sm text-muted-foreground">{confianza(vendedor)}</span>
  }
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap font-bold text-ink ${corto ? 'text-xs' : 'text-sm'}`}>
      <Star className="size-3.5 fill-ambar text-ambar" aria-hidden />
      {vendedor.rating.toLocaleString('es-BO', { minimumFractionDigits: 1 })}
      <span className="sr-only"> de 5 estrellas</span>
      {!corto && <span className="font-normal text-muted-foreground">· {confianza(vendedor)}</span>}
    </span>
  )
}

/** Lo que cuesta normalmente, tachado. No sale si el negocio no lo dijo. */
export function PrecioAntes({ bolsa, className }: { bolsa: { precioViejo: number; precioNuevo: number }; className: string }) {
  if (!descuento(bolsa)) return null
  return (
    <span className={`whitespace-nowrap text-muted-foreground line-through ${className}`}>
      {/* El tachado no se escucha: sin esto un lector de pantalla diría dos precios seguidos. */}
      <span className="sr-only">Antes </span>Bs {bolsa.precioViejo}
    </span>
  )
}

/** Cuánto más barato está. Carbón sobre naranja: la crema sobre naranja no se lee. */
export function Descuento({ bolsa, className = '' }: { bolsa: { precioViejo: number; precioNuevo: number }; className?: string }) {
  const pct = descuento(bolsa)
  if (pct <= 0) return null
  return <span className={`rounded-full bg-naranja px-2.5 py-1 text-xs font-extrabold text-ink ${className}`}>-{pct}%</span>
}

/** Algo que conviene leer antes de seguir. */
export function Nota({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`rounded-2xl bg-ambar-soft p-4 text-sm font-semibold text-ambar-ink ${className}`}>{children}</p>
}

/** El contenido de una fila de lista. La raya empieza en el texto, no en el borde, y la última no lleva. */
export function Fila({ icono, valor, flecha = true, children }: { icono: ReactNode; valor?: ReactNode; flecha?: boolean; children: ReactNode }) {
  return (
    <>
      <span className="shrink-0 text-ink [&_svg]:size-[1.375rem] [&_svg]:stroke-[1.75]">{icono}</span>
      <span className="flex min-h-14 min-w-0 flex-1 items-center gap-2 border-b border-border py-2.5 pr-4 group-last:border-b-0">
        <span className="min-w-0 flex-1">{children}</span>
        {valor && <span className="max-w-[45%] shrink-0 truncate text-sm font-normal text-muted-foreground">{valor}</span>}
        {flecha && <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />}
      </span>
    </>
  )
}

/** Preguntas o reglas que se abren de a una: a la vista solo queda el título. */
export function Desplegables({ puntos }: { puntos: readonly (readonly string[])[] }) {
  return (
    <div className={`divide-y divide-border ${TARJETA}`}>
      {puntos.map(([que, ...textos]) => (
        <details key={que} className="group">
          <summary className="tap flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 text-base font-semibold text-ink hover:bg-surface [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">{que}</span>
            <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-2 px-5 pb-5 text-base text-muted-foreground">
            {textos.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </details>
      ))}
    </div>
  )
}

/** Un casillero para escribir, con su ícono. `etiqueta` es lo que oye quien usa lector de pantalla. */
export function Casillero({
  icono,
  etiqueta,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { icono: ReactNode; etiqueta: string }) {
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card px-4 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
      <span className="shrink-0 text-brand-dark">{icono}</span>
      <span className="sr-only">{etiqueta}</span>
      <input
        className="min-h-12 w-full min-w-0 bg-transparent text-base font-semibold text-ink placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
        {...rest}
      />
    </label>
  )
}

/** Lo que se ve cuando no hay nada que mostrar: sin tarjeta, al centro y con aire. */
export function Vacio({ icono, titulo, children }: { icono?: ReactNode; titulo: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-sm px-4 py-12 text-center">
      {icono && <span className="mx-auto mb-5 grid size-24 place-items-center rounded-full bg-brand-soft text-brand-dark [&_svg]:h-10 [&_svg]:w-auto [&_svg]:stroke-[1.75]">{icono}</span>}
      <p className="text-xl font-extrabold text-ink">{titulo}</p>
      {children}
    </div>
  )
}

/**
 * Aviso corto que sale abajo. Es un "popover" del navegador para quedar por encima de los
 * paneles; donde eso no existe, se ve igual con su posición fija.
 */
export function Toast({ mensaje }: { mensaje: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    try {
      ref.current?.showPopover?.()
    } catch {
      // Ya estaba abierto.
    }
  }, [])
  return (
    <div ref={ref} popover="manual" role="status" className="aviso animate-rise">
      {mensaje}
    </div>
  )
}
