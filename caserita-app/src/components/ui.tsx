import { useEffect, useRef } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { ArrowLeft, Gift, Leaf, Star } from 'lucide-react'
import { descuento } from '../data/precios'
import { useVolver } from '../lib/navegar'
import { confianza } from '../lib/producto'
import type { Vendedor } from '../types'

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
    return corto ? null : <span className="whitespace-nowrap text-xs font-semibold text-muted-foreground">{confianza(vendedor)}</span>
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold text-ink ${corto ? 'whitespace-nowrap' : 'flex-wrap'}`}>
      <Star className="size-3.5 fill-ambar text-ambar" aria-hidden />
      {vendedor.rating.toLocaleString('es-BO', { minimumFractionDigits: 1 })}
      <span className="sr-only"> de 5 estrellas</span>
      {!corto && <span className="font-semibold text-muted-foreground">· {confianza(vendedor)}</span>}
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

/**
 * Marca la modalidad sorpresa. Va en gris y con borde, nunca en el verde de
 * marca: es la excepción del catálogo, no lo que hay que mirar primero.
 */
export function EtiquetaSorpresa() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted-foreground">
      <Gift className="size-3.5" aria-hidden /> Sorpresa
    </span>
  )
}

/** Algo que conviene leer antes de seguir. */
export function Nota({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`rounded-2xl bg-ambar-soft p-4 text-sm font-semibold text-ambar-ink ${className}`}>{children}</p>
}

export function EcoBadge({ texto }: { texto: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-brand-soft p-4">
      <Leaf className="size-5 shrink-0 text-brand-dark" aria-hidden />
      <p className="text-sm font-semibold text-brand-dark">{texto}</p>
    </div>
  )
}

export function CodigoBox({ codigo }: { codigo: string }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-brand/40 bg-brand-soft p-6 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-brand-dark">Tu código para recoger</p>
      <p className="mt-2 font-mono text-5xl font-extrabold tracking-[0.2em] text-brand-dark">{codigo}</p>
      <p className="mt-2 text-sm font-semibold text-brand-dark">Muéstralo o dilo en el negocio</p>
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

/** Lo que se ve cuando no hay nada que mostrar. */
export function Vacio({ icono, titulo, children }: { icono?: ReactNode; titulo: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-suave">
      {icono && <span className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-brand-soft text-brand-dark">{icono}</span>}
      <p className="text-lg font-extrabold text-ink">{titulo}</p>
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
