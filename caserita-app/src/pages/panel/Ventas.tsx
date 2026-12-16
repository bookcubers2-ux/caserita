import type { MiCuenta, Publicacion } from '../../types'
import { COMISION_PCT } from '../../data/precios'
import { useStore } from '../../store'
import { bs } from '../../lib/texto'
import { useTitulo } from '../../lib/useTitulo'
import Foto from '../../components/Foto'
import { LinkButton, Vacio } from '../../components/ui'

/** Cuánto le debe Caserita al negocio, o cuánto debe él, y cómo se salda. */
function Cuenta({ c }: { c: MiCuenta }) {
  if (c.ventasQr === 0 && c.ventasEfectivo === 0 && !c.ultimoPago) {
    return (
      <section className="space-y-2 rounded-3xl border border-border bg-card p-5 shadow-suave lg:max-w-md">
        <p className="text-base font-bold text-ink">Tu cuenta con Caserita</p>
        <p className="text-sm text-muted-foreground">
          Cuando entregues tu primer pedido, aquí ves cuánto te debemos o cuánto nos debes. Lo que cobras en efectivo es tuyo: de eso, el {c.comisionPct}&nbsp;% es de
          Caserita. Lo que se paga con QR lo recibimos nosotros y te pasamos tu parte.
        </p>
      </section>
    )
  }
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
      {c.netoCentavos !== 0 && <p className="text-sm text-muted-foreground">Para saldar la cuenta te escribimos por WhatsApp.</p>}
    </section>
  )
}

/** Cuánto vendió hoy y cómo va su cuenta con Caserita. Lo que está a la venta se maneja en Productos. */
export default function Ventas() {
  const { publicaciones, miCuenta } = useStore()

  useTitulo('Mis ventas · Caserita para negocios', 'Cuánto vendiste hoy, de qué, y cómo va tu cuenta con Caserita.')

  const vendidas = publicaciones.filter((p) => p.vendidas > 0)
  const plata = (p: Publicacion) => p.vendidas * p.precio
  const total = vendidas.reduce((s, p) => s + plata(p), 0)
  const unidades = vendidas.reduce((s, p) => s + p.vendidas, 0)

  return (
    <div className="pagina space-y-6 pb-10 pt-5">
      <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Mis ventas</h1>

     {/* Computadora: la plata y la cuenta a la izquierda, lo que se vendió a la derecha. */}
     <div className="space-y-6 lg:grid lg:grid-cols-[26rem_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
      <div className="space-y-6">
      <section className="rounded-3xl bg-brand p-6 text-primary-foreground">
        <p className="text-base font-semibold">Hoy te reservaron</p>
        <p className="text-5xl font-extrabold">Bs {total}</p>
        <p className="mt-1 text-base">{unidades === 1 ? '1 producto' : `${unidades} productos`}</p>
        {total > 0 && (
          <p className="mt-4 rounded-2xl bg-primary-foreground/15 p-4 text-base">
            Para ti: <b className="text-xl">Bs {bs(total * (100 - COMISION_PCT))}</b>
            <span className="block text-sm">
              El {COMISION_PCT}&nbsp;% (Bs {bs(total * COMISION_PCT)}) es de Caserita. Si alguien que iba a pagar en efectivo no viene, eso no suma.
            </span>
          </p>
        )}
      </section>

      {miCuenta && <Cuenta c={miCuenta} />}
      </div>

      {vendidas.length === 0 ? (
        <Vacio titulo="Hoy todavía no vendiste">
          <p className="mt-1 text-sm text-muted-foreground">Cuando alguien reserve algo tuyo, aquí ves cuánto va sumando.</p>
          <div className="mt-5">
            <LinkButton to="/vendedor" variant="brand">
              Ver mis productos
            </LinkButton>
          </div>
        </Vacio>
      ) : (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-ink">Qué se vendió</h2>
          <ul className="divide-y divide-border rounded-3xl border border-border bg-card px-4 shadow-suave">
            {vendidas.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <Foto src={p.imagen ?? ''} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-base font-bold leading-snug text-ink">{p.titulo ?? p.categoria}</p>
                  <p className="text-sm text-muted-foreground">
                    {p.vendidas} de {p.vendidas + p.disponibles} · Bs {p.precio} cada uno
                  </p>
                </div>
                <p className="shrink-0 text-lg font-extrabold text-brand">Bs {plata(p)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
     </div>
    </div>
  )
}
