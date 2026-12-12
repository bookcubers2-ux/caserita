import { useState } from 'react'
import type { MiCuenta, Publicacion } from '../../types'
import { useStore } from '../../store'
import { bs, plural } from '../../lib/texto'
import { useTitulo } from '../../lib/useTitulo'
import Confirmar from '../../components/Confirmar'
import Foto from '../../components/Foto'
import { EtiquetaSorpresa, LinkButton, Vacio } from '../../components/ui'

const ESTADO: Record<Publicacion['estado'], string> = {
  activa: 'A la venta',
  agotada: 'Agotado',
  cerrada: 'Ya cerró',
  quitada: 'Lo quitaste',
}

/** Cuánto le debe Caserita al negocio, o cuánto debe él. */
function Cuenta({ c }: { c: MiCuenta }) {
  if (c.ventasQr === 0 && c.ventasEfectivo === 0 && !c.ultimoPago) return null
  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-suave lg:max-w-md">
      <div>
        <p className="text-base text-muted-foreground">
          {c.netoCentavos > 0 ? 'Caserita te debe' : c.netoCentavos < 0 ? 'Le debes a Caserita' : 'Estás a mano con Caserita'}
        </p>
        <p className={`text-4xl font-extrabold ${c.netoCentavos < 0 ? 'text-ambar-ink' : 'text-brand'}`}>Bs {bs(c.netoCentavos)}</p>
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

export default function MiDia() {
  const { publicaciones: pubs, quitarPublicacion, miCuenta, mostrarToast } = useStore()
  const [quitando, setQuitando] = useState<string | null>(null)

  useTitulo('Mi día · Caserita para negocios', 'Lo que publicaste hoy, lo que te reservaron y cómo va tu cuenta.')

  const quitar = async (p: Publicacion) => {
    await quitarPublicacion(p.id)
    mostrarToast(`${p.titulo ?? p.categoria} ya no está a la venta`)
  }

  const totalBs = pubs.reduce((s, p) => s + p.vendidas * p.precio, 0)
  const totalVendidas = pubs.reduce((s, p) => s + p.vendidas, 0)

  return (
    <div className="pagina space-y-5 pb-10 pt-5">
      <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Mi día</h1>

      {miCuenta && <Cuenta c={miCuenta} />}

      <div className="grid grid-cols-2 gap-2 rounded-3xl bg-brand-soft p-5 text-center lg:max-w-md">
        <div>
          <p className="text-2xl font-extrabold text-brand-dark">{totalVendidas}</p>
          <p className="text-sm text-brand-dark">{totalVendidas === 1 ? 'reservado hoy' : 'reservados hoy'}</p>
        </div>
        <div>
          <p className="text-2xl font-extrabold text-brand-dark">Bs {totalBs}</p>
          <p className="text-sm text-brand-dark">en pedidos</p>
        </div>
      </div>

      {pubs.length === 0 && (
        <Vacio titulo="Todavía no publicaste nada hoy">
          <p className="mt-1 text-sm text-muted-foreground">Lo que publiques aparece aquí, con cuántos te reservaron.</p>
          <div className="mt-5">
            <LinkButton to="/vendedor" variant="brand">
              Publicar algo
            </LinkButton>
          </div>
        </Vacio>
      )}

      <ul className="grid grid-cols-1 gap-3 lg:max-w-4xl lg:grid-cols-2">
        {pubs.map((p) => (
          <li key={p.id} className="min-w-0 space-y-3 rounded-3xl border border-border bg-card p-4 shadow-suave">
            <div className="flex items-center gap-3">
              <Foto src={p.imagen ?? ''} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-bold text-ink">{p.titulo ?? p.categoria}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  Bs {p.precio} · recojo {p.horario.replace('-', '–')}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${p.estado === 'activa' ? 'bg-brand text-primary-foreground' : 'bg-surface text-muted-foreground'}`}>
                {ESTADO[p.estado]}
              </span>
            </div>
            {p.sorpresa && <EtiquetaSorpresa />}
            <div className="flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-border">
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((p.vendidas / p.cantidad) * 100)}%` }} />
              </div>
              <span className="shrink-0 text-sm font-bold text-ink">
                {p.vendidas} de {p.cantidad}
              </span>
            </div>
            {p.estado === 'cerrada' && p.vendidas < p.cantidad && (
              <p className="text-sm text-muted-foreground">
                {p.cantidad - p.vendidas === 1 ? 'Quedó' : 'Quedaron'} {plural(p.cantidad - p.vendidas, 'sin vender', 'sin vender')}. Esa comida no se vende otro día.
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
                <button type="button" onClick={() => setQuitando(p.id)} className="tap -ml-1 inline-flex min-h-11 items-center px-1 text-sm font-semibold text-muted-foreground underline underline-offset-4">
                  Quitar de la venta
                </button>
              ))}
          </li>
        ))}
      </ul>
    </div>
  )
}
