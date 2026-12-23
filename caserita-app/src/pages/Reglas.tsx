import { MessageCircle, ShieldCheck } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { COMISION_PCT, MAX_POR_PEDIDO } from '../data/precios'
import { enlaceWhatsApp } from '../lib/celular'
import { MINUTOS_PARA_PAGAR } from '../lib/horarios'
import { useTitulo } from '../lib/useTitulo'
import { FILA, TARJETA } from '../components/estilos'
import { Cabecera, Desplegables, Enlace, EnlaceExterno, Fila } from '../components/ui'

type Regla = [que: string, texto: string]

const SI_COMPRAS: Regla[] = [
  ['La comida es del día', 'Cada negocio publica lo que le sobró hoy en buen estado. Se vende solo hasta su hora de recojo y no pasa a mañana.'],
  ['Recoges tú', `No hay envío: vas al negocio dentro del horario y dices tu código. Puedes llevar hasta ${MAX_POR_PEDIDO} de lo mismo en un pedido.`],
  ['Si eliges efectivo', 'No pagas nada al reservar. Pagas cuando recoges.'],
  ['Si eliges QR', `Tienes ${MINUTOS_PARA_PAGAR} minutos para pagar. Si no pagas, el pedido se cancela solo y la comida vuelve a la venta.`],
  ['Si no puedes ir', 'Cancela en la app lo antes posible, así otra persona aprovecha la comida. Puedes hacerlo hasta que termine el horario de recojo. Un pedido que ya pagaste no se puede cancelar.'],
  ['Si pagaste y no vas', 'El dinero no se devuelve: el negocio te guardó la comida y ya no pudo venderla.'],
  ['Si el negocio dice que no fuiste', 'Te preguntamos en la app. Si sí lo recogiste, tócalo ahí.'],
  ['Si el negocio no tiene tu pedido', 'Te devolvemos todo. Te escribimos por WhatsApp para pedirte tu QR.'],
  ['Tus opiniones', 'Cuenta cómo te fue, con respeto. Los insultos, las mentiras, los datos de otra persona y la publicidad se borran, y quien insiste ya no puede opinar. Si ves algo así, toca «Reportar».'],
]

const TUS_DATOS: Regla[] = [
  ['Tu nombre y tu celular', 'Los ven el negocio que te entrega y el equipo de Caserita. Sirven para entregarte el pedido y para devolverte el dinero si hace falta.'],
  ['Tu ubicación', 'Se usa solo en tu celular, para ordenar lo que tienes cerca. No se envía ni se guarda en Caserita.'],
]

const SI_VENDES: Regla[] = [
  ['Publica solo lo de hoy', 'Comida del día y en buen estado, con la hora en la que de verdad vas a estar atendiendo.'],
  ['Fotos y nombres', 'De la comida que de verdad vas a entregar. Nada ofensivo, ajeno ni que no sea comida: el equipo lo saca de la venta. Los clientes pueden reportarlo.'],
  ['Guarda lo reservado', 'Hasta que termine tu hora de recojo. Si el cliente ya pagó con QR y no viene, esa venta se te paga igual.'],
  ['Si ya no lo tienes', 'Toca «No lo tengo» en ese pedido. Al cliente se le devuelve todo y esa venta no se te paga.'],
  ['Efectivo: marca si vino', 'Al terminar tu hora, cada pedido en efectivo pregunta «¿Vino a recogerlo?». Tienes un día para tocar «No vino»; si no marcas nada, cuenta como vendido. Al cliente se le pregunta: si dice que sí lo recogió, cuenta como venta.'],
  ['Cuánto recibes', `De cada venta, el ${100 - COMISION_PCT} % es tuyo y el ${COMISION_PCT} % es de Caserita. Publicar no cuesta nada, y lo que no se vende no se cobra ni se paga.`],
  ['Cómo se te paga', 'Lo que los clientes pagaron con QR lo recibe Caserita y te lo transfiere, ya descontada la comisión. De lo que cobraste en efectivo, le pasas a Caserita su parte.'],
  ['Los datos del cliente', 'Ves su nombre y su celular solo para entregarle el pedido. No los uses para otra cosa.'],
]

function Lista({ titulo, reglas }: { titulo: string; reglas: Regla[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold text-ink">{titulo}</h2>
      <Desplegables puntos={reglas} />
    </section>
  )
}

/** Las reglas, cada quien con las suyas: el vecino ve las de comprar y el negocio las de vender. */
export default function Reglas({ para = 'vecino' }: { para?: 'vecino' | 'negocio' }) {
  const negocio = para === 'negocio'
  useTitulo(
    negocio ? 'Reglas para negocios · Caserita' : 'Reglas de Caserita',
    negocio ? 'Qué se publica, cuánto recibes y qué pasa si no tienes un pedido.' : 'Cómo se paga, qué pasa si no recoges y cuándo se devuelve el dinero.',
  )

  return (
    <div className="pagina max-w-2xl space-y-6 pb-10 pt-3">
      <Cabecera titulo={negocio ? 'Reglas para negocios' : 'Reglas de Caserita'} volverA={negocio ? '/negocios' : '/perfil'} />
      {negocio ? (
        <Lista titulo="Si vendes" reglas={SI_VENDES} />
      ) : (
        <>
          <Lista titulo="Si compras" reglas={SI_COMPRAS} />
          <Lista titulo="Tus datos" reglas={TUS_DATOS} />
          <section className={TARJETA}>
            <Enlace to="/privacidad" className={FILA}>
              <Fila icono={<ShieldCheck aria-hidden />}>Privacidad</Fila>
            </Enlace>
          </section>
        </>
      )}
      {WHATSAPP_CASERITA && (
        <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, negocio ? 'Hola, tengo una duda sobre vender en Caserita.' : 'Hola, tengo un problema con mi pedido de Caserita.')}>
          <MessageCircle className="size-5" aria-hidden /> Ayuda por WhatsApp
        </EnlaceExterno>
      )}
    </div>
  )
}
