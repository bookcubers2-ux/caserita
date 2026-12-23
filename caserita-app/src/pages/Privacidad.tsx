import { MessageCircle } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import { useTitulo } from '../lib/useTitulo'
import { DISCRETO } from '../components/estilos'
import { Cabecera, Desplegables, Enlace, EnlaceExterno } from '../components/ui'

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
  ['Quién lo ve', 'El negocio que te entrega ve tu nombre, tu celular y tu pedido. Tu fecha de nacimiento no la ve. El equipo de Caserita ve lo mismo para ayudarte; los avisos de pedidos le llegan al equipo por Telegram. Para revisar las ventas, el equipo usa Claude, un asistente de Anthropic, que ve los pedidos con tu primer nombre, sin tu celular ni tu correo.'],
  ['Si pagas con QR', 'El QR lo crea PagosYa, el servicio de cobro. Solo le mandamos el monto y el número del pedido: tu nombre y tu celular no salen de Caserita. Los datos de tu banco no los vemos nunca.'],
  ['Tus opiniones', 'Son públicas: salen tus estrellas, lo que escribes y tu primer nombre. Si alguien las reporta, el equipo las revisa.'],
  ['Si tienes un negocio', 'Guardamos el nombre, la dirección, el punto en el mapa, el celular, lo que publicas y tus ventas. El nombre, la dirección, el mapa y lo que publicas son públicos; tu celular y tus ventas solo los ve el equipo.'],
  ['Tu ubicación', 'Se usa solo en tu celular, para ordenar lo que tienes cerca. No se envía ni se guarda en Caserita.'],
  ['Avisos', 'Si los activas, tu navegador nos da una dirección para enviártelos. Viajan cifrados por el servicio de tu navegador (Google, Apple, Mozilla o Microsoft) y solo tu celular puede leerlos. Los apagas en Perfil cuando quieras.'],
  ['En tu celular', 'Caserita guarda en tu navegador un número que reconoce a tu celular, tu nombre, tus favoritos y lo último que viste, para abrir rápido y funcionar con mala señal. No usamos publicidad ni programas que te sigan por internet.'],
  ['Si algo falla', 'Si la app se rompe en tu celular, nos llega en qué pantalla fue y el error, sin decir quién eres. Se borra a las dos semanas.'],
  ['Dónde se guarda', 'En los servidores que Caserita usa para funcionar (Vercel y Neon). Los correos salen por Resend, que solo recibe tu correo y el mensaje. No vendemos tus datos ni se los damos a nadie para publicidad.'],
  ['Por cuánto tiempo', 'Mientras tengas tu cuenta. Si reservas sin cuenta, hasta que nos pidas borrarlo.'],
  ['Borrar tus datos', 'En Perfil, toca tu nombre y luego «Borrar mi cuenta»: se borran tu nombre, tu celular, tu fecha de nacimiento, tu correo y tu cuenta. Los pedidos quedan sin tus datos, solo para cuadrar las cuentas con los negocios. También puedes pedirlo por WhatsApp.'],
]

export default function Privacidad() {
  useTitulo('Política de privacidad de Caserita', 'Qué datos guarda Caserita, para qué, quién los ve y cómo borrarlos.')

  return (
    <div className="pagina max-w-2xl space-y-6 pb-10 pt-3">
      <Cabecera titulo="Política de privacidad" volverA="/perfil" />
      <p className="text-base text-muted-foreground">Caserita es una app de comida de Santa Cruz de la Sierra, Bolivia. Esto es lo que hace con tus datos.</p>
      <Desplegables puntos={PUNTOS} />
      {WHATSAPP_CASERITA && (
        <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, tengo una pregunta sobre mis datos en Caserita.')}>
          <MessageCircle className="size-5" aria-hidden /> Preguntar por mis datos
        </EnlaceExterno>
      )}
      <Enlace to="/borrar-cuenta" className={DISCRETO}>
        Borrar mi cuenta
      </Enlace>
      <p className="text-center text-sm text-muted-foreground">Actualizada el 23 de diciembre de 2026.</p>
    </div>
  )
}
