import { MessageCircle } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import { useTitulo } from '../lib/useTitulo'
import { Cabecera, EnlaceExterno } from '../components/ui'

type Punto = [que: string, texto: string]

/**
 * Qué datos guarda Caserita y para qué. Cada frase tiene que ser cierta en el código:
 * si cambia lo que se guarda o a quién se le manda, esta página cambia con él.
 */
const PUNTOS: Punto[] = [
  [
    'Qué guardamos',
    'Tu nombre y apellido, tu celular y tu fecha de nacimiento si los dejas, y tus pedidos: qué reservaste, en qué negocio, tu código y cómo pagaste. Si entras con Google, también tu nombre, tu correo y el número con el que Google te reconoce; tu contraseña de Google nunca la vemos.',
  ],
  [
    'Tu correo y tu contraseña',
    'Al crear tu cuenta te mandamos un correo de bienvenida. Si le pones contraseña, guardamos tu correo y tu contraseña cifrada: con ella se puede comprobar que la escribiste bien, pero nadie puede leerla, ni el equipo de Caserita. Si la olvidas, te mandamos a tu correo un enlace para crear otra: sirve una hora y una sola vez.',
  ],
  ['Para qué', 'Para que el negocio sepa a quién entregarle, para avisarte si algo pasa con tu pedido, para devolverte el dinero si hace falta y para que veas tus pedidos en cualquier celular cuando entras con tu cuenta.'],
  ['Quién lo ve', 'El negocio que te entrega ve tu nombre, tu celular y tu pedido. Tu fecha de nacimiento no la ve. El equipo de Caserita ve lo mismo para ayudarte; los avisos de pedidos le llegan al equipo por Telegram.'],
  ['Si pagas con QR', 'Al servicio de cobro solo le mandamos el monto y el número del pedido. Tu nombre y tu celular no salen de Caserita.'],
  ['Tu ubicación', 'Se usa solo en tu celular, para ordenar lo que tienes cerca. No se envía ni se guarda en Caserita.'],
  ['Avisos', 'Si los activas, tu navegador nos da una dirección para enviártelos. Viajan cifrados por el servicio de tu navegador (Google, Apple, Mozilla o Microsoft) y solo tu celular puede leerlos. Los apagas en Perfil cuando quieras.'],
  ['En tu celular', 'Caserita guarda en tu navegador un número que reconoce a tu celular, tu nombre, tus favoritos y lo último que viste, para abrir rápido y funcionar con mala señal. No usamos publicidad ni programas que te sigan por internet.'],
  ['Dónde se guarda', 'En los servidores que Caserita usa para funcionar (Vercel y Neon). Los correos salen por Resend, que solo recibe tu correo y el mensaje. No vendemos tus datos ni se los damos a nadie para publicidad.'],
  ['Borrar tus datos', 'En Perfil, toca «Borrar mi cuenta»: se borran tu nombre, tu celular, tu fecha de nacimiento, tu correo y tu cuenta. Los pedidos quedan sin tus datos, solo para cuadrar las cuentas con los negocios. También puedes pedirlo por WhatsApp.'],
]

export default function Privacidad() {
  useTitulo('Privacidad · Caserita', 'Qué datos guarda Caserita, para qué, quién los ve y cómo borrarlos.')

  return (
    <div className="pagina max-w-2xl space-y-6 pb-10 pt-3">
      <Cabecera titulo="Tus datos en Caserita" volverA="/perfil" />
      <p className="text-base text-muted-foreground">Pedimos lo mínimo para que recibas tu comida. Aquí está todo, sin letra chica.</p>
      <dl className="divide-y divide-border rounded-3xl border border-border bg-card px-5 shadow-suave">
        {PUNTOS.map(([que, texto]) => (
          <div key={que} className="py-4">
            <dt className="text-base font-bold text-ink">{que}</dt>
            <dd className="mt-0.5 text-sm text-muted-foreground">{texto}</dd>
          </div>
        ))}
      </dl>
      {WHATSAPP_CASERITA && (
        <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, quiero que borren mis datos de Caserita.')}>
          <MessageCircle className="size-5" aria-hidden /> Pedir que borren mis datos
        </EnlaceExterno>
      )}
    </div>
  )
}
