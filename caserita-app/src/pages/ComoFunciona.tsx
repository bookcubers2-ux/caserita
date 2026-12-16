import { HandCoins, Search, ShoppingBag, Smartphone } from 'lucide-react'
import { MAX_POR_PEDIDO } from '../data/precios'
import { useTitulo } from '../lib/useTitulo'
import { Cabecera, LinkButton } from '../components/ui'

const PASOS = [
  { Icono: Search, titulo: 'Elige', texto: 'Ves qué es, cuánto cuesta, de qué negocio y hasta qué hora se recoge. Sabes lo que compras antes de reservar.' },
  { Icono: Smartphone, titulo: 'Reserva', texto: `Sin crear cuenta: pones tu nombre y listo. Puedes llevar hasta ${MAX_POR_PEDIDO} de lo mismo.` },
  { Icono: HandCoins, titulo: 'Paga', texto: 'En efectivo cuando recoges o, donde esté disponible, con QR desde tu banco.' },
  { Icono: ShoppingBag, titulo: 'Recoge', texto: 'Vas al negocio dentro del horario, dices tu código y te llevas tu comida.' },
]

const PREGUNTAS = [
  ['¿Por qué es más barato?', 'Porque es comida del día que el negocio no alcanzó a vender. Prefiere venderla con descuento antes que botarla.'],
  ['¿La comida está buena?', 'Es comida de hoy. Solo se publica lo que está en buen estado, y cada negocio responde por lo suyo. Si algo no está bien, escríbenos.'],
  ['¿Me la traen a mi casa?', 'No. La recoges tú en el negocio: por eso te mostramos primero lo que tienes cerca.'],
  ['¿Y si no puedo ir?', 'Cancela tu pedido en la app lo antes posible, así la comida vuelve a la venta. Puedes hacerlo hasta que termine el horario de recojo. Si ya pagaste con QR, ya no se puede cancelar y el dinero no se devuelve.'],
  ['¿Y si llego y no tienen mi pedido?', 'Te devolvemos todo lo que pagaste.'],
]

export default function ComoFunciona() {
  useTitulo('Cómo funciona · Caserita', 'Eliges, reservas, pagas y recoges. Comida del día con descuento en Santa Cruz.')

  return (
    <div className="pagina max-w-2xl space-y-6 pb-10 pt-3">
      <Cabecera titulo="Cómo funciona" volverA="/" />

      <ol className="space-y-3">
        {PASOS.map(({ Icono, titulo, texto }, i) => (
          <li key={titulo} className="flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-suave">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-dark">
              <Icono className="size-6" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-ink">
                {i + 1}. {titulo}
              </h2>
              <p className="mt-0.5 text-base text-muted-foreground">{texto}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-ink">Preguntas de siempre</h2>
        <dl className="divide-y divide-border rounded-3xl border border-border bg-card px-5 shadow-suave">
          {PREGUNTAS.map(([pregunta, respuesta]) => (
            <div key={pregunta} className="py-4">
              <dt className="text-base font-bold text-ink">{pregunta}</dt>
              <dd className="mt-0.5 text-sm text-muted-foreground">{respuesta}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="space-y-3">
        <LinkButton to="/" variant="brand">
          Ver qué hay hoy
        </LinkButton>
        <LinkButton to="/reglas">Leer las reglas completas</LinkButton>
      </div>
    </div>
  )
}
