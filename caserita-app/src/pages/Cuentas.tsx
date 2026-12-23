import { useState } from 'react'
import { Check, KeyRound, Mail, MessageCircle, TriangleAlert } from 'lucide-react'
import * as api from '../services/api'
import type { CuentaCasera, Devolucion } from '../types'
import { celularDe, enlaceWhatsApp } from '../lib/celular'
import { bs, plural } from '../lib/texto'
import { useEquipo } from '../lib/useEquipo'
import { useTitulo } from '../lib/useTitulo'
import Confirmar from '../components/Confirmar'
import Copiar from '../components/Copiar'
import PantallaEquipo from '../components/PantallaEquipo'
import { Button, Casillero, EnlaceExterno } from '../components/ui'

function PorDevolver({ d, onDevuelto }: { d: Devolucion; onDevuelto: () => Promise<unknown> }) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <li className="space-y-4 rounded-3xl border-2 border-ambar bg-card p-5 shadow-suave">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold text-ink">{d.nombre || 'Vecino sin nombre'}</h3>
          <p className="text-sm text-muted-foreground">
            {d.telefono || 'Sin celular'} · pedido {d.codigo} · {d.fecha}
          </p>
        </div>
        <p className="shrink-0 text-2xl font-extrabold text-ambar-ink">Bs {d.monto}</p>
      </div>
      <p className="text-sm text-ink">
        {d.motivo} ({d.puesto}).
      </p>
      {confirmando ? (
        <Confirmar
          pregunta={`¿Ya le transferiste Bs ${d.monto}? Esto solo lo anota, no mueve dinero.`}
          si="Sí"
          no="Todavía no"
          onSi={onDevuelto}
          onCerrar={() => setConfirmando(false)}
        />
      ) : (
        <div className="space-y-2">
          {d.whatsapp && <EnlaceExterno href={d.whatsapp}>Pedirle su QR por WhatsApp</EnlaceExterno>}
          <Button full onClick={() => setConfirmando(true)}>
            <Check className="size-5" aria-hidden /> Ya se lo devolví
          </Button>
        </div>
      )}
    </li>
  )
}

function Tarjeta({ c, pct, onSaldar }: { c: CuentaCasera; pct: number; onSaldar: () => Promise<unknown> }) {
  const [confirmando, setConfirmando] = useState(false)
  const hay = c.pedidos.length > 0
  const leDebemos = c.netoCentavos > 0
  const ellaDebe = c.netoCentavos < 0

  return (
    <li className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-suave">
      <h3 className="text-base font-extrabold text-ink">{c.nombre}</h3>

      {hay && (
        <>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">
                {leDebemos ? 'Le debes' : ellaDebe ? 'Te debe' : 'Están a mano'}
              </p>
              <p className={`text-3xl font-extrabold ${ellaDebe ? 'text-ambar-ink' : 'text-brand'}`}>
                Bs {bs(c.netoCentavos)}
              </p>
            </div>
            {leDebemos && <Copiar texto={bs(c.netoCentavos)} que="el monto" />}
          </div>

          <dl className="space-y-1.5 rounded-2xl bg-surface p-4 text-sm">
            {c.ventasQr > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">
                  Vendió con QR Bs {c.ventasQr}, le toca el {100 - pct}&nbsp;%
                </dt>
                <dd className="shrink-0 font-bold text-ink">Bs {bs(c.ventasQr * (100 - pct))}</dd>
              </div>
            )}
            {c.ventasEfectivo > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">
                  Cobró en efectivo Bs {c.ventasEfectivo}, tu {pct}&nbsp;%
                </dt>
                <dd className="shrink-0 font-bold text-ink">− Bs {bs(c.ventasEfectivo * pct)}</dd>
              </div>
            )}
          </dl>
        </>
      )}

      {(c.sinRecoger > 0 || c.porEntregar > 0 || c.porRevisar > 0 || c.noVino > 0 || c.noTenia > 0 || c.reclamos > 0) && (
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          {c.sinRecoger > 0 && (
            <li>Ya suma {plural(c.sinRecoger, 'pedido pagado que el vecino no vino', 'pedidos pagados que nadie vino')} a recoger.</li>
          )}
          {c.porEntregar > 0 && (
            <li>{plural(c.porEntregar, 'pedido pagado que falta', 'pedidos pagados que faltan')} entregar. Todavía no se suma.</li>
          )}
          {c.porRevisar > 0 && (
            <li className="flex gap-2 font-semibold text-ambar-ink">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {plural(c.porRevisar, 'pedido entregado', 'pedidos entregados')} sin pago confirmado. Mira tu banco y responde en Telegram.
            </li>
          )}
          {/* El efectivo marcado «No vino» no paga comisión: si se repite mucho, conviene preguntar. */}
          {c.noVino > 0 && <li>En 30 días marcó «No vino» en {plural(c.noVino, 'pedido en efectivo', 'pedidos en efectivo')}.</li>}
          {c.noTenia > 0 && <li>En 30 días dijo «No lo tengo» en {plural(c.noTenia, 'pedido', 'pedidos')}.</li>}
          {c.reclamos > 0 && (
            <li className="flex gap-2 font-semibold text-ambar-ink">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {plural(c.reclamos, 'cliente dice', 'clientes dicen')} que sí lo recogió en 30 días.
            </li>
          )}
        </ul>
      )}

      {hay &&
        (confirmando ? (
          <Confirmar
            pregunta={
              leDebemos
                ? `¿Ya le transferiste Bs ${bs(c.netoCentavos)}? Esto solo lo anota, no mueve dinero.`
                : ellaDebe
                  ? `¿Ya te pagó Bs ${bs(c.netoCentavos)}? Esto solo lo anota, no mueve dinero.`
                  : '¿Cerramos estos pedidos?'
            }
            si="Sí"
            no="Todavía no"
            onSi={onSaldar}
            onCerrar={() => setConfirmando(false)}
          />
        ) : (
          <Button full onClick={() => setConfirmando(true)}>
            <Check className="size-5" aria-hidden />
            {leDebemos ? 'Ya le pagué' : ellaDebe ? 'Ya me pagó' : 'Cerrar cuenta'}
          </Button>
        ))}
    </li>
  )
}

/**
 * Alguien escribió por WhatsApp que olvidó su contraseña: se le pone una provisoria y se le
 * manda al celular de su cuenta. Si escribe desde otro número, no se le manda: podría no ser él.
 */
function OlvidoClave({ hacer }: { hacer: (cambio: (clave: string) => Promise<unknown>, listo: string) => Promise<boolean> }) {
  const [correo, setCorreo] = useState('')
  const [lista, setLista] = useState<api.ClaveProvisoria | null>(null)
  const [enviando, setEnviando] = useState(false)
  const celular = lista ? celularDe(lista.telefono) : null

  const crear = async () => {
    setEnviando(true)
    setLista(null)
    await hacer(async (clave) => setLista(await api.claveProvisoria(clave, correo)), 'Contraseña provisoria lista')
    setEnviando(false)
  }

  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-ink">Alguien olvidó su contraseña</h2>
      <div className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-suave lg:max-w-xl">
        <Casillero
          icono={<Mail className="size-5" aria-hidden />}
          etiqueta="Correo de la cuenta"
          type="email"
          autoCapitalize="none"
          placeholder="Correo de la cuenta"
          value={correo}
          onChange={(e) => setCorreo(e.target.value.slice(0, 120))}
        />
        <Button full disabled={enviando || !correo.includes('@')} onClick={() => void crear()}>
          <KeyRound className="size-5" aria-hidden /> {enviando ? 'Un momento…' : 'Darle una contraseña provisoria'}
        </Button>
        {lista && (
          <div className="space-y-3 rounded-2xl bg-surface p-4">
            <p className="text-sm text-ink">
              <span className="font-bold">{lista.nombre || 'Sin nombre'}</span> · {lista.correo}
            </p>
            <p className="text-sm text-ink">
              Contraseña provisoria: <span className="font-mono text-lg font-bold tracking-wider">{lista.clave}</span>
            </p>
            <Copiar texto={lista.clave} que="la contraseña" />
            {celular ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Mándala solo si te escribió desde el <span className="font-bold text-ink">{celular}</span>, el celular de su cuenta.
                </p>
                <EnlaceExterno
                  href={enlaceWhatsApp(
                    celular,
                    `Hola${lista.nombre ? `, ${lista.nombre}` : ''}. Tu contraseña provisoria de Caserita es ${lista.clave}. Entra con tu correo y esta contraseña, y luego cámbiala en Perfil > Cambiar mi contraseña.`,
                  )}
                >
                  <MessageCircle className="size-5" aria-hidden /> Mandársela por WhatsApp
                </EnlaceExterno>
              </>
            ) : (
              <p className="text-sm font-semibold text-ambar-ink">
                Esta cuenta no tiene celular guardado. Antes de mandarla, confirma de otra forma que es la persona (por ejemplo, que te diga su último pedido).
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/** Los dos datos que pide Claude para poder preguntarle por las ventas. La clave no se muestra: solo se copia. */
function ConectarClaude({ enlace, clave }: { enlace: string; clave: string }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-ink">Conectar con Claude</h2>
      <div className="rounded-3xl border border-border bg-card p-5 shadow-suave lg:max-w-xl">
        <dl className="divide-y divide-border">
          {[
            { nombre: 'Enlace', visto: enlace, texto: enlace },
            { nombre: 'Clave', visto: '••••••••••••', texto: clave },
          ].map((d) => (
            <div key={d.nombre} className="flex items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{d.nombre}</dt>
                <dd className="truncate text-sm font-bold text-ink">{d.visto}</dd>
              </div>
              <Copiar texto={d.texto} que={d.nombre === 'Clave' ? 'la clave' : 'el enlace'} />
            </div>
          ))}
        </dl>
        <EnlaceExterno href="https://claude.ai/customize/connectors">Abrir Claude</EnlaceExterno>
      </div>
    </section>
  )
}

export default function Cuentas() {
  useTitulo('Cuentas · Caserita', 'Cuánto falta pagarle a cada negocio y qué hay que devolver.')
  const equipo = useEquipo(api.getCuentas)
  const { datos, hacer } = equipo

  return (
    <PantallaEquipo titulo="Cuentas" ruta="/cuentas" equipo={equipo}>
      {datos && (
        <>
          {datos.devoluciones.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-ink">Por devolver a vecinos</h2>
              <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                {datos.devoluciones.map((d) => (
                  <PorDevolver
                    key={d.id}
                    d={d}
                    onDevuelto={() => hacer((clave) => api.anotarDevolucion(clave, d.id), `Anotado: devolviste Bs ${d.monto}`)}
                  />
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-base font-bold text-ink">Con los negocios</h2>
            {datos.cuentas.length === 0 ? (
              <p className="rounded-3xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                No hay cuentas pendientes. Aparecen aquí cuando un negocio entrega un pedido pagado.
              </p>
            ) : (
              <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                {datos.cuentas.map((c) => (
                  <Tarjeta
                    key={c.vendedorId}
                    c={c}
                    pct={datos.comisionPct}
                    onSaldar={() =>
                      hacer((clave) => api.saldarCuenta(clave, c.vendedorId, c.pedidos), `Anotado: cuenta de ${c.nombre} al día`)
                    }
                  />
                ))}
              </ul>
            )}
          </section>

          {datos.historial.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-ink">Últimos pagos anotados</h2>
              <ul className="divide-y divide-border rounded-3xl border border-border bg-card px-5">
                {datos.historial.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-ink">{h.nombre}</span>
                      <span className="text-muted-foreground">
                        {h.fecha} · {plural(h.pedidos, 'pedido', 'pedidos')}
                      </span>
                    </span>
                    <span className="shrink-0 text-right font-bold text-ink">
                      {h.netoCentavos < 0 ? 'Te pagó' : 'Pagaste'} Bs {bs(h.netoCentavos)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <OlvidoClave hacer={hacer} />
          <ConectarClaude {...datos.claude} />
        </>
      )}
    </PantallaEquipo>
  )
}
