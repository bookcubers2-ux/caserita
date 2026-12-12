import { useState } from 'react'
import type { MiCuenta, Publicacion } from '../types'
import { useStore } from '../store'
import { bs, plural } from '../lib/texto'
import { useTitulo } from '../lib/useTitulo'
import Confirmar from '../components/Confirmar'
import EntrarPuesto from '../components/EntrarPuesto'
import Foto from '../components/Foto'
import { BackButton, EtiquetaSorpresa, LinkButton } from '../components/ui'

const ESTADO: Record<Publicacion['estado'], string> = {
  activa: 'A la venta',
  agotada: 'Agotada',
  cerrada: 'Ya cerró',
  quitada: 'La quitaste',
}

/** Cuánto le debe Caserita a la casera, o cuánto debe ella. */
function Cuenta({ c }: { c: MiCuenta }) {
  if (c.ventasQr === 0 && c.ventasEfectivo === 0 && !c.ultimoPago) return null
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card lg:max-w-md">
      <div>
        <p className="text-sm text-muted-foreground">
          {c.netoCentavos > 0 ? 'Caserita te debe' : c.netoCentavos < 0 ? 'Le debes a Caserita' : 'Estás a mano con Caserita'}
        </p>
        <p className={`text-3xl font-extrabold ${c.netoCentavos < 0 ? 'text-ambar-ink' : 'text-brand'}`}>Bs {bs(c.netoCentavos)}</p>
      </div>
      <ul className="space-y-1 text-sm text-muted-foreground">
        {c.ventasQr > 0 && (
          <li>
            Vendiste Bs {c.ventasQr} con QR: te toca el {100 - c.comisionPct}&nbsp;%.
          </li>
        )}
        {c.ventasEfectivo > 0 && (
          <li>
            Cobraste Bs {c.ventasEfectivo} en efectivo: el {c.comisionPct}&nbsp;% es de Caserita.
          </li>
        )}
        {c.ultimoPago && (
          <li>
            Último pago: {c.ultimoPago.netoCentavos < 0 ? 'pagaste' : 'te pagamos'} Bs {bs(c.ultimoPago.netoCentavos)} ({c.ultimoPago.fecha}).
          </li>
        )}
      </ul>
    </section>
  )
}

export default function VendedorHoy() {
  const { sesion, publicaciones: pubs, quitarPublicacion, miCuenta, mostrarToast } = useStore()
  const [quitando, setQuitando] = useState<string | null>(null)

  useTitulo(
    'Lo publicado hoy · Caserita',
    'Lo que publicaste hoy, lo que te reservaron y cómo va tu cuenta.',
  )

  const quitar = async (p: Publicacion) => {
    await quitarPublicacion(p.id)
    mostrarToast(`${p.titulo ?? p.categoria} ya no está a la venta`)
  }

  if (!sesion) {
    return (
      <div className="animate-rise pagina space-y-5 px-4 pb-10 pt-5">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <BackButton to="/" />
          <h1 className="text-xl font-extrabold text-ink lg:text-3xl">Lo publicado hoy</h1>
        </div>
        <EntrarPuesto />
      </div>
    )
  }

  const totalBs = pubs.reduce((s, p) => s + p.vendidas * p.precio, 0)
  const totalVendidas = pubs.reduce((s, p) => s + p.vendidas, 0)

  return (
    <div className="animate-rise pagina space-y-5 px-4 pb-10 pt-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <BackButton to="/vendedor" />
        <h1 className="min-w-0 truncate text-xl font-extrabold text-ink lg:text-3xl">
          Lo publicado hoy
        </h1>
      </div>

      {miCuenta && <Cuenta c={miCuenta} />}

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-brand-soft p-4 text-center lg:max-w-md lg:gap-6 lg:p-6">
        <div>
          <p className="text-lg font-extrabold text-brand-dark">{totalVendidas}</p>
          <p className="text-xs text-brand-dark">reservadas</p>
        </div>
        <div>
          <p className="text-lg font-extrabold text-brand-dark">Bs {totalBs}</p>
          <p className="text-xs text-brand-dark">en pedidos</p>
        </div>
      </div>

      {pubs.length === 0 && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-card">
          <p className="text-sm font-bold text-ink">Todavía no publicaste nada hoy</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Publica tu excedente y aparecerá aquí con cuántas bolsas se vendieron.
          </p>
        </div>
      )}

      <div className="space-y-3 lg:grid lg:max-w-4xl lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        {pubs.map((p) => (
          <div
            key={p.id}
            className="space-y-2 rounded-2xl border border-border bg-card p-4 shadow-card"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {p.imagen && (
                  <Foto
                    src={p.imagen}
                    alt=""
                    className="size-9 shrink-0 rounded-lg object-cover"
                  />
                )}
                <h2 className="min-w-0 truncate text-sm font-bold text-ink">
                  {p.titulo ?? p.categoria}
                </h2>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                  p.estado === 'activa'
                    ? 'bg-brand text-primary-foreground'
                    : 'bg-surface text-muted-foreground'
                }`}
              >
                {ESTADO[p.estado]}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted-foreground">
                {p.categoria} · Bs {p.precio} · recojo {p.horario}
              </p>
              {p.sorpresa && <EtiquetaSorpresa />}
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${Math.round((p.vendidas / p.cantidad) * 100)}%` }}
                />
              </div>
              <span className="shrink-0 text-xs font-bold text-ink">
                {p.vendidas}/{p.cantidad}
              </span>
            </div>
            {p.estado === 'cerrada' && p.vendidas < p.cantidad && (
              <p className="text-xs text-muted-foreground">
                {p.cantidad - p.vendidas === 1 ? 'Quedó' : 'Quedaron'} {plural(p.cantidad - p.vendidas, 'bolsa', 'bolsas')} sin vender. Esa comida no se vende otro día.
              </p>
            )}
            {p.estado === 'activa' &&
              (quitando === p.id ? (
                <Confirmar
                  pregunta="¿Quitar de la venta? Los pedidos que ya te hicieron siguen en pie."
                  si="Sí, quitar"
                  onSi={() => quitar(p)}
                  onCerrar={() => setQuitando(null)}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setQuitando(p.id)}
                  className="tap -ml-1 inline-flex min-h-11 items-center px-1 text-sm font-semibold text-muted-foreground underline underline-offset-4"
                >
                  Quitar de la venta
                </button>
              ))}
          </div>
        ))}
      </div>

      <div className="space-y-3 lg:max-w-xs">
        <LinkButton to="/vendedor/pedidos" variant="brand">
          Ver los pedidos de mi puesto
        </LinkButton>
        <LinkButton to="/vendedor">Publicar otra cosa</LinkButton>
      </div>
    </div>
  )
}
