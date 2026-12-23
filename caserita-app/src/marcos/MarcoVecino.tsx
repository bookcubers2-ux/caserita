import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ChevronDown, House, Map, MapPin, Receipt, User } from 'lucide-react'
import { useLugar } from '../lugar'
import { useStore } from '../store'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { enlaceWhatsApp } from '../lib/celular'
import HojaIngreso from '../components/Ingreso'
import Logotipo from '../components/Logotipo'
import { Enlace } from '../components/ui'

const PESTANAS = [
  { to: '/', nombre: 'Inicio', Icono: House },
  { to: '/mapa', nombre: 'Mapa', Icono: Map },
  { to: '/pedidos', nombre: 'Pedidos', Icono: Receipt },
  { to: '/perfil', nombre: 'Perfil', Icono: User },
]

/** Tocar la pestaña en la que ya se está sube al comienzo, como en cualquier app. */
const subir = (activa: boolean) => (e: React.MouseEvent) => {
  if (!activa) return
  e.preventDefault()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function Globo({ cuantos }: { cuantos: number }) {
  if (!cuantos) return null
  return (
    <span className="absolute -right-2 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-naranja px-1 text-xs font-extrabold text-ink">
      {cuantos}
      <span className="sr-only"> por recoger</span>
    </span>
  )
}

/**
 * Lo que ve quien viene a comprar, y nada más: abajo las cuatro pestañas en el teléfono,
 * arriba una barra en la computadora. La parte de los negocios vive en otro marco.
 */
export default function MarcoVecino() {
  const { pathname } = useLocation()
  const { reservas, entrada, cuenta, sesion } = useStore()
  const [ingresando, setIngresando] = useState(false)
  const puedeEntrar = !cuenta && Object.keys(entrada).length > 0
  const { lugar, abrirSelector, ubicarAlAbrir } = useLugar()
  const enPestana = PESTANAS.some((p) => p.to === pathname)
  const porRecoger = reservas.filter((r) => r.estado === 'activa').length

  // En el inicio y en el mapa la cercanía es lo que ordena: ahí se pide la ubicación, no en un pedido ni en las reglas.
  const enTienda = pathname === '/' || pathname === '/mapa'
  useEffect(() => {
    if (enTienda) ubicarAlAbrir()
  }, [enTienda, ubicarAlAbrir])

  return (
    <>
      <header className="sticky top-[var(--franja,0px)] z-40 hidden h-16 border-b border-border bg-card/95 backdrop-blur lg:block">
        <div className="pagina flex h-full items-center gap-5">
          <Enlace to="/" aria-label="Caserita, inicio">
            <Logotipo conSimbolo className="text-2xl text-brand" />
          </Enlace>
          <button
            type="button"
            onClick={abrirSelector}
            className="tap flex h-11 min-w-0 max-w-xs items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-semibold text-ink hover:bg-surface"
          >
            <MapPin className="size-4 shrink-0 text-ubicacion" aria-hidden />
            <span className="truncate">{lugar ? lugar.nombre : 'Elige dónde recoger'}</span>
            <ChevronDown className="size-4 shrink-0" aria-hidden />
          </button>
          <nav aria-label="Secciones" className="ml-auto flex items-center gap-1">
            {PESTANAS.map(({ to, nombre, Icono }) => (
              <NavLink
                key={to}
                to={to}
                end
                viewTransition
                onClick={subir(pathname === to)}
                className={({ isActive }) =>
                  `tap flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold ${
                    isActive ? 'bg-brand-soft text-brand-dark' : 'text-muted-foreground hover:bg-surface hover:text-ink'
                  }`
                }
              >
                <span className="relative">
                  <Icono className="size-5" aria-hidden />
                  {to === '/pedidos' && <Globo cuantos={porRecoger} />}
                </span>
                {nombre}
              </NavLink>
            ))}
            {puedeEntrar && (
              <button
                type="button"
                onClick={() => setIngresando(true)}
                className="tap ml-2 flex h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-brand px-5 text-sm font-bold text-primary-foreground hover:bg-brand-dark"
              >
                Iniciar sesión
              </button>
            )}
          </nav>
        </div>
      </header>
      {ingresando && <HojaIngreso onCerrar={() => setIngresando(false)} />}

      <main className={`lg:min-h-[calc(100dvh-var(--barra)-var(--franja,0px))] ${enPestana ? 'pb-[calc(var(--nav)+env(safe-area-inset-bottom))]' : ''}`}>
        <Outlet />
      </main>

      {pathname !== '/mapa' && (
        <footer className="hidden border-t border-border bg-card lg:block">
          <div className="pagina grid grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] gap-10 py-10 text-sm">
            <div className="max-w-sm space-y-3">
              <Logotipo conSimbolo className="text-2xl text-brand" />
              <p className="text-muted-foreground">Comida del día con descuento en Santa Cruz de la Sierra. Reservas aquí y recoges en el negocio.</p>
            </div>
            <nav aria-label="Caserita" className="flex flex-col items-start gap-2.5 font-semibold text-muted-foreground">
              <b className="text-ink">Caserita</b>
              <Enlace to="/como-funciona" className="hover:text-ink">
                Cómo funciona
              </Enlace>
              <Enlace to="/reglas" className="hover:text-ink">
                Reglas: pagos, recojo y devoluciones
              </Enlace>
              <Enlace to="/privacidad" className="hover:text-ink">
                Privacidad
              </Enlace>
            </nav>
            <nav aria-label="Para negocios" className="flex flex-col items-start gap-2.5 font-semibold text-muted-foreground">
              <b className="text-ink">Para negocios</b>
              <Enlace to="/negocios" className="hover:text-ink">
                Vende en Caserita
              </Enlace>
              <Enlace to="/vendedor" className="hover:text-ink">
                {sesion ? 'Ir a mi negocio' : 'Ya tengo mi código: entrar'}
              </Enlace>
            </nav>
            <nav aria-label="Ayuda" className="flex flex-col items-start gap-2.5 font-semibold text-muted-foreground">
              <b className="text-ink">Ayuda</b>
              {WHATSAPP_CASERITA && (
                <a href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, necesito ayuda con Caserita.')} target="_blank" rel="noreferrer" className="hover:text-ink">
                  Escríbenos por WhatsApp
                </a>
              )}
              <Enlace to="/pedidos" className="hover:text-ink">
                Mis pedidos
              </Enlace>
            </nav>
          </div>
        </footer>
      )}

      {enPestana && (
        <nav
          aria-label="Secciones"
          style={{ viewTransitionName: 'barra' }}
          className="fixed inset-x-0 bottom-0 z-40 bg-card pb-[env(safe-area-inset-bottom)] shadow-barra lg:hidden"
        >
          <ul className="mx-auto grid h-[var(--nav)] max-w-lg grid-cols-4">
            {PESTANAS.map(({ to, nombre, Icono }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end
                  viewTransition
                  onClick={subir(pathname === to)}
                  className={({ isActive }) =>
                    `tap flex h-full flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'font-extrabold text-brand-dark' : 'font-semibold text-muted-foreground'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`relative grid h-8 w-14 place-items-center rounded-full transition-colors ${isActive ? 'bg-brand-soft' : ''}`}>
                        <Icono className="size-6" strokeWidth={isActive ? 2.5 : 2} aria-hidden />
                        {to === '/pedidos' && <Globo cuantos={porRecoger} />}
                      </span>
                      {nombre}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  )
}
