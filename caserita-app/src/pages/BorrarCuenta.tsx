import { MessageCircle } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import { useTitulo } from '../lib/useTitulo'
import { TARJETA } from '../components/estilos'
import { Cabecera, EnlaceExterno, LinkButton } from '../components/ui'

/**
 * Cómo borrar la cuenta, para quien ya no tiene la app. Es la página que pide Google Play: tiene que
 * abrirse sin entrar, decir los pasos, qué se borra, qué queda y por cuánto tiempo.
 */
export default function BorrarCuenta() {
  useTitulo('Borrar tu cuenta de Caserita', 'Cómo borrar tu cuenta de Caserita y tus datos, y qué queda después.')

  return (
    <div className="pagina max-w-2xl space-y-6 pb-10 pt-3">
      <Cabecera titulo="Borrar tu cuenta de Caserita" volverA="/perfil" />
      <ol className={`${TARJETA} list-decimal space-y-3 py-5 pl-10 pr-5 text-base text-ink`}>
        <li>Entra a tu cuenta y abre «Perfil».</li>
        <li>Toca tu nombre.</li>
        <li>Toca «Borrar mi cuenta» y confirma.</li>
      </ol>
      <LinkButton to="/perfil" variant="brand">
        Ir a mi perfil
      </LinkButton>
      <dl className="space-y-4 text-base">
        <div>
          <dt className="font-bold text-ink">Se borra en el acto</dt>
          <dd className="mt-1 text-muted-foreground">Tu nombre, tu celular, tu fecha de nacimiento, tu correo, tu contraseña y lo que escribiste en tus opiniones.</dd>
        </div>
        <div>
          <dt className="font-bold text-ink">Qué queda</dt>
          <dd className="mt-1 text-muted-foreground">Tus pedidos y tus estrellas, sin tu nombre ni forma de saber que eran tuyos. Sirven para cuadrar las cuentas con los negocios. Los avisos de tus pedidos que ya recibió el equipo los borramos si nos lo pides.</dd>
        </div>
      </dl>
      {WHATSAPP_CASERITA && (
        <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, quiero que borren mi cuenta y mis datos de Caserita.')}>
          <MessageCircle className="size-5" aria-hidden /> Pedirlo por WhatsApp
        </EnlaceExterno>
      )}
    </div>
  )
}
