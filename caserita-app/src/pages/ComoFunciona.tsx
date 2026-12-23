import { HandCoins, Search, ShoppingBag, Smartphone } from 'lucide-react'
import { MAX_POR_PEDIDO } from '../data/precios'
import { useTitulo } from '../lib/useTitulo'
import { TARJETA } from '../components/estilos'
import { Cabecera, Desplegables, LinkButton } from '../components/ui'

const PASOS = [
  { Icono: Search, titulo: 'Elige', texto: 'Ves qué es, cuánto cuesta y hasta qué hora se recoge.' },
  { Icono: Smartphone, titulo: 'Reserva', texto: `Eliges cuántos y confirmas. Hasta ${MAX_POR_PEDIDO} de lo mismo.` },
  { Icono: HandCoins, titulo: 'Paga', texto: 'En efectivo al recoger, o con QR donde esté disponible.' },
  { Icono: ShoppingBag, titulo: 'Recoge', texto: 'Vas al negocio dentro del horario y dices tu código.' },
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

      <ol className={`divide-y divide-border ${TARJETA}`}>
        {PASOS.map(({ Icono, titulo, texto }, i) => (
          <li key={titulo} className="flex items-center gap-4 px-5 py-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
              <Icono className="size-6" strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                {i + 1}. {titulo}
              </h2>
              <p className="text-sm text-muted-foreground">{texto}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-ink">Preguntas</h2>
        <Desplegables puntos={PREGUNTAS} />
      </section>

      <div className="space-y-3">
        <LinkButton to="/" variant="brand">
          Ver qué hay hoy
        </LinkButton>
        <LinkButton to="/reglas">Reglas</LinkButton>
      </div>
    </div>
  )
}
