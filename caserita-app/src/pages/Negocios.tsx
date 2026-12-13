import { BellRing, Camera, HandCoins, MessageCircle, Play } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { COMISION_PCT } from '../data/precios'
import { enlaceWhatsApp } from '../lib/celular'
import { bs } from '../lib/texto'
import { useTitulo } from '../lib/useTitulo'
import { modoDemo } from '../services/api'
import { useStore } from '../store'
import { EnlaceExterno, LinkButton } from '../components/ui'

const PASOS = [
  { Icono: Camera, titulo: 'Publicas en un minuto', texto: 'Le sacas una foto, pones el precio de hoy, cuántos te quedan y hasta qué hora se recoge.' },
  { Icono: BellRing, titulo: 'Te llega el pedido', texto: 'Suena en tu celular con el nombre del vecino y un código de cuatro números.' },
  { Icono: HandCoins, titulo: 'Entregas y cobras', texto: 'El vecino pasa por tu local, te dice su código y se lleva su comida.' },
]

const PARA_QUIEN = ['Panaderías y pastelerías', 'Restaurantes y buffets', 'Cafeterías', 'Pollerías y rotiserías', 'Pensiones', 'Puestos y carritos']

const EJEMPLO = 30

/** La puerta de entrada para quien quiere vender. Los vecinos llegan aquí solo si la buscan. */
export default function Negocios() {
  const { sesion } = useStore()
  useTitulo(
    'Vende en Caserita · Para negocios de comida en Santa Cruz',
    'Lo que hoy no vendiste, véndelo antes de cerrar. Publicar es gratis y solo pagas comisión por lo que vendes.',
  )

  const escribir = WHATSAPP_CASERITA && (
    <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, tengo un negocio de comida y quiero vender en Caserita.')} variant="brand">
      <MessageCircle className="size-5" aria-hidden /> Quiero vender: escribir por WhatsApp
    </EnlaceExterno>
  )

  return (
    <div className="pagina max-w-3xl space-y-8 pb-12 pt-6">
      <section className="space-y-4">
        <h1 className="text-3xl font-extrabold leading-tight text-ink lg:text-4xl">Lo que hoy no vendiste, véndelo antes de cerrar</h1>
        <p className="text-lg text-muted-foreground">
          Publicas la comida del día que te sobró en buen estado. Los clientes de tu zona la reservan con descuento y la recogen en tu local.
        </p>
        <div className="space-y-3 sm:max-w-md">
          {escribir}
          <LinkButton to="/vendedor">{sesion ? `Ir a mi negocio: ${sesion.vendedor.nombre}` : 'Ya tengo mi código: entrar'}</LinkButton>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-ink">Cómo funciona</h2>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PASOS.map(({ Icono, titulo, texto }, i) => (
            <li key={titulo} className="rounded-3xl border border-border bg-card p-5 shadow-suave">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-dark">
                <Icono className="size-6" aria-hidden />
              </span>
              <h3 className="mt-3 text-base font-extrabold text-ink">
                {i + 1}. {titulo}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-4 rounded-3xl bg-brand p-6 text-primary-foreground">
        <h2 className="text-xl font-extrabold">Cuánto cuesta</h2>
        <p className="text-lg">
          Publicar es gratis. Caserita se queda con el {COMISION_PCT} % de lo que vendes. Si no se vende, no pagas nada.
        </p>
        <p className="rounded-2xl bg-primary-foreground/15 p-4 text-base font-semibold">
          Ejemplo: vendes una porción a Bs {EJEMPLO} y recibes Bs {bs(EJEMPLO * (100 - COMISION_PCT))}.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-ink">Sirve para</h2>
        <ul className="flex flex-wrap gap-2">
          {PARA_QUIEN.map((q) => (
            <li key={q} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-ink">
              {q}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">Tú decides qué publicas, a qué precio y cuántos. Lo publicas con su nombre y su foto: el cliente ve qué compra.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-ink">Tres reglas claras</h2>
        <ul className="divide-y divide-border rounded-3xl border border-border bg-card px-5 shadow-suave">
          {[
            ['Solo comida de hoy', 'Lo que publicas se vende hasta tu hora de recojo y no pasa a mañana.'],
            ['Guardas lo reservado', 'Si el vecino ya pagó con QR y no viene, esa venta se te paga igual.'],
            ['Si ya no lo tienes, avisas', 'Tocas «No lo tengo» y al vecino se le devuelve su dinero.'],
          ].map(([que, texto]) => (
            <li key={que} className="py-4">
              <b className="block text-base text-ink">{que}</b>
              <span className="text-sm text-muted-foreground">{texto}</span>
            </li>
          ))}
        </ul>
        <LinkButton to="/negocios/reglas">Leer todas las reglas para negocios</LinkButton>
      </section>

      <section className="space-y-3 rounded-3xl border border-border bg-card p-6 shadow-suave">
        <h2 className="text-xl font-extrabold text-ink">Pruébalo sin compromiso</h2>
        <p className="text-base text-muted-foreground">
          Mira cómo se ve tu panel con un negocio de ejemplo: publica algo, recibe un pedido y entrégalo. Nada de lo que hagas ahí es de verdad.
        </p>
        {modoDemo ? (
          <LinkButton to="/vendedor">
            <Play className="size-5" aria-hidden /> Abrir el panel de ejemplo
          </LinkButton>
        ) : (
          // Enlace normal: la demostración arranca la app de nuevo, con sus datos de ejemplo.
          <a href="/demo?ir=/vendedor" className="tap inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-3 text-base font-semibold text-ink hover:bg-brand-soft">
            <Play className="size-5" aria-hidden /> Ver la demostración
          </a>
        )}
      </section>

      <div className="sm:max-w-md">{escribir}</div>
    </div>
  )
}
