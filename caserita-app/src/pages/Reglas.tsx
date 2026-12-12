import { WHATSAPP_CASERITA } from '../data/contacto'
import { COMISION_PCT } from '../data/precios'
import { enlaceWhatsApp } from '../lib/celular'
import { MINUTOS_PARA_PAGAR } from '../lib/horarios'
import { useTitulo } from '../lib/useTitulo'
import { BackButton, EnlaceExterno } from '../components/ui'

const REGLAS = [
  {
    titulo: 'Si compras',
    puntos: [
      ['La comida es del día', 'Cada casera publica lo que le sobró hoy en buen estado. Se vende solo hasta su hora de recojo y no pasa a mañana.'],
      ['Si eliges QR', `Tienes ${MINUTOS_PARA_PAGAR} minutos para pagar. Si no pagas, el pedido se cancela solo y la comida vuelve a la venta.`],
      ['Si eliges efectivo', 'Pagas cuando recoges.'],
      ['Si no puedes ir', 'Cancela antes de la hora de recojo, así otro vecino aprovecha la comida. Un pedido que ya pagaste no se puede cancelar.'],
      ['Si pagaste y no vas', 'El dinero no se devuelve: la casera te guardó la comida y ya no pudo venderla.'],
      ['Si la casera no tiene tu pedido', 'Te devolvemos todo. Te escribimos por WhatsApp para pedirte tu QR.'],
    ],
  },
  {
    titulo: 'Si vendes',
    puntos: [
      ['Publica solo lo de hoy', 'Comida del día y en buen estado, con la hora en la que de verdad vas a estar en tu puesto.'],
      ['Guarda lo reservado', 'Hasta que termine tu hora de recojo. Si el vecino ya pagó con QR y no viene, esa venta se te paga igual.'],
      ['Si ya no lo tienes', 'Toca “No lo tengo” en ese pedido. Al vecino se le devuelve todo y esa venta no se te paga.'],
      ['Cuánto recibes', `De cada venta, el ${100 - COMISION_PCT} % es tuyo y el ${COMISION_PCT} % es de Caserita. Publicar no cuesta nada, y lo que no se vende no se cobra ni se paga.`],
    ],
  },
  {
    titulo: 'Tus datos',
    puntos: [
      ['Quién los ve', 'Tu nombre y tu celular los ven la casera que te entrega y el equipo de Caserita. Sirven para entregarte el pedido y para devolverte el dinero si hace falta.'],
    ],
  },
]

export default function Reglas() {
  useTitulo('Reglas de Caserita', 'Cómo se paga, qué pasa si no recoges y cuándo se devuelve el dinero.')

  return (
    <div className="animate-rise pagina space-y-6 px-4 pb-10 pt-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <BackButton to="/" />
        <h1 className="text-xl font-extrabold text-ink lg:text-3xl">Reglas de Caserita</h1>
      </div>
      <div className="space-y-6 lg:max-w-2xl">
        {REGLAS.map(({ titulo, puntos }) => (
          <section key={titulo} className="space-y-3">
            <h2 className="text-base font-bold text-ink lg:text-lg">{titulo}</h2>
            <dl className="divide-y divide-border rounded-2xl border border-border bg-card px-4 shadow-card">
              {puntos.map(([que, texto]) => (
                <div key={que} className="py-3.5">
                  <dt className="text-sm font-bold text-ink">{que}</dt>
                  <dd className="mt-0.5 text-sm text-muted-foreground">{texto}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        {WHATSAPP_CASERITA && (
          <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, tengo un problema con mi pedido de Caserita.')} variant="brand">
            ¿Algo salió mal? Escríbenos por WhatsApp
          </EnlaceExterno>
        )}
      </div>
    </div>
  )
}
