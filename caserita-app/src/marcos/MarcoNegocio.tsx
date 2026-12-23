import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ChartNoAxesColumn, CircleHelp, LogOut, Menu, Receipt, ScrollText, ShoppingBasket, Store } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { borrar, guardarTexto } from '../lib/almacen'
import { prepararSonido, sonar } from '../lib/avisar'
import { enlaceWhatsApp } from '../lib/celular'
import { vibrar } from '../lib/compartir'
import { sincronizarAvisos, useAvisos } from '../lib/avisos'
import { useIr } from '../lib/navegar'
import { useSondeo, useStore } from '../store'
import Confirmar from '../components/Confirmar'
import { ActivarAvisos, PrimerosAvisos } from '../components/Avisos'
import EntrarNegocio from '../components/EntrarNegocio'
import Hoja from '../components/Hoja'
import Logotipo from '../components/Logotipo'
import { FILA, TARJETA } from '../components/estilos'
import { Enlace, Fila } from '../components/ui'

const PESTANAS = [
  { to: '/vendedor', nombre: 'Productos', Icono: Store },
  { to: '/vendedor/pedidos', nombre: 'Pedidos', Icono: Receipt },
  { to: '/vendedor/hoy', nombre: 'Ventas', Icono: ChartNoAxesColumn },
]

/** Con qué parte abre la app quien tiene un negocio: la suya, hasta que elija ir a comprar. */
const CLAVE_MODO = 'modo'

/** La misma barra verde de la tienda, con la etiqueta que dice que esta es la parte de los negocios. */
function Barra({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-[var(--franja,0px)] z-40 bg-brand text-primary-foreground">
      <div className="pagina flex h-14 items-center gap-3">
        <Logotipo conSimbolo className="text-xl" />
        <span className="rounded-full bg-primary-foreground px-2.5 py-0.5 text-xs font-bold text-brand-dark">Negocios</span>
        <div className="ml-auto flex min-w-0 items-center gap-1">{children}</div>
      </div>
    </header>
  )
}

/** Páginas abiertas para quien todavía no vende: de qué se trata y las reglas. */
export function MarcoNegocios() {
  return (
    <>
      <Barra>
        <Enlace to="/" className="tap flex h-11 items-center whitespace-nowrap rounded-full px-2 text-sm font-semibold underline underline-offset-4">
          Ir a comprar
        </Enlace>
      </Barra>
      <main>
        <Outlet />
      </main>
    </>
  )
}

function Globo({ cuantos }: { cuantos: number }) {
  if (!cuantos) return null
  return (
    <span className="absolute -right-2 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-naranja px-1 text-xs font-extrabold text-ink">
      {cuantos}
      <span className="sr-only"> por entregar</span>
    </span>
  )
}

/** El panel de un negocio: sus productos, sus pedidos y sus ventas. Sin código no se pasa de la puerta. */
export default function MarcoPanel() {
  const ir = useIr()
  /** Agregar un producto ocupa toda la pantalla, sin barras: una sola cosa a la vez. */
  const sinBarras = useLocation().pathname === '/vendedor/nuevo'
  const { sesion, pedidosVendedor, panelListo, cargarPedidosVendedor, salirVendedor, mostrarToast } = useStore()
  const [menu, setMenu] = useState(false)
  const [saliendo, setSaliendo] = useState(false)
  // Recién puso su código: lo primero es que le suenen los pedidos, no buscarlo después.
  const [recien, setRecien] = useState(!sesion)
  const conAvisos = useAvisos('negocio').estado === 'activos'
  const vistos = useRef<Set<string> | null>(null)
  const porEntregar = pedidosVendedor.filter((r) => r.estado === 'activa').length

  useEffect(() => {
    if (!sesion) return
    guardarTexto(CLAVE_MODO, 'negocio')
    void cargarPedidosVendedor()
    void sincronizarAvisos(['negocio'])
    // El navegador solo deja sonar después de un toque, y al volver de otra app hay que despertarlo otra vez.
    document.addEventListener('click', prepararSonido)
    return () => document.removeEventListener('click', prepararSonido)
  }, [sesion, cargarPedidosVendedor])

  // Con el panel abierto, los pedidos nuevos llegan solos. Con avisos, cada uno ya despierta al panel: esto es el respaldo.
  useSondeo(Boolean(sesion), conAvisos ? 30_000 : 10_000, cargarPedidosVendedor)

  // Un pedido que no estaba: suena, vibra y se avisa, esté en la pestaña que esté.
  useEffect(() => {
    if (!panelListo) {
      vistos.current = null
      return
    }
    const nuevos = vistos.current ? pedidosVendedor.filter((r) => r.estado === 'activa' && !vistos.current!.has(r.id)) : []
    vistos.current = new Set(pedidosVendedor.map((r) => r.id))
    if (nuevos.length === 0) return
    void sonar()
    vibrar([200, 100, 200])
    mostrarToast(nuevos.length === 1 ? `Pedido nuevo: ${nuevos[0].codigo}` : `${nuevos.length} pedidos nuevos`)
  }, [pedidosVendedor, panelListo, mostrarToast])

  if (!sesion) {
    return (
      <>
        <Barra>
          <Enlace to="/" className="tap flex h-11 items-center whitespace-nowrap rounded-full px-2 text-sm font-semibold underline underline-offset-4">
            Ir a comprar
          </Enlace>
        </Barra>
        <main className="pagina space-y-5 pb-10 pt-8">
          <EntrarNegocio />
        </main>
      </>
    )
  }

  if (sinBarras) return <Outlet />

  const pestana = (ancha: boolean) =>
    PESTANAS.map(({ to, nombre, Icono }) => (
      <NavLink
        key={to}
        to={to}
        end
        viewTransition
        className={({ isActive }) =>
          ancha
            ? `tap flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ${isActive ? 'bg-primary-foreground text-brand-dark' : 'hover:bg-primary-foreground/15'}`
            : `tap flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'font-extrabold text-brand-dark' : 'font-semibold text-muted-foreground'}`
        }
      >
        {({ isActive }) => (
          <>
            <span className={`relative grid place-items-center rounded-full ${ancha ? '' : `h-8 w-14 ${isActive ? 'bg-brand-soft' : ''}`}`}>
              <Icono className={ancha ? 'size-5' : 'size-6'} aria-hidden />
              {to === '/vendedor/pedidos' && <Globo cuantos={porEntregar} />}
            </span>
            {nombre}
          </>
        )}
      </NavLink>
    ))

  return (
    <>
      <Barra>
        <nav aria-label="Secciones del negocio" className="mr-2 hidden items-center gap-1 lg:flex">
          {pestana(true)}
        </nav>
        <span className="hidden min-w-0 truncate text-sm font-semibold opacity-90 sm:block">{sesion.vendedor.nombre}</span>
        <button type="button" onClick={() => setMenu(true)} aria-label="Menú del negocio" className="tap grid size-11 shrink-0 place-items-center rounded-full hover:bg-primary-foreground/15">
          <Menu className="size-6" aria-hidden />
        </button>
      </Barra>

      <main className="pb-[calc(var(--nav)+env(safe-area-inset-bottom))]">
        {/* Sin esto, el negocio solo se entera de un pedido con el panel abierto. */}
        <ActivarAvisos
          para="negocio"
          titulo="Avisos de pedidos nuevos"
          texto="Suenan aunque cierres la app."
          conInstalar
          despuesDeInstalar="Ábrela desde tu pantalla de inicio, entra con tu código y activa los avisos."
          className="pagina pt-4"
        />
        <Outlet />
      </main>

      <nav
        aria-label="Secciones del negocio"
        style={{ viewTransitionName: 'barra' }}
        className="fixed inset-x-0 bottom-0 z-40 bg-card pb-[env(safe-area-inset-bottom)] shadow-barra lg:hidden"
      >
        <div className="mx-auto flex h-[var(--nav)] max-w-lg">{pestana(false)}</div>
      </nav>

      {recien && <PrimerosAvisos onCerrar={() => setRecien(false)} />}

      {menu && (
        <Hoja
          titulo={sesion.vendedor.nombre}
          onCerrar={() => {
            setMenu(false)
            setSaliendo(false)
          }}
        >
          {(cerrar) => (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {sesion.vendedor.tipo} · {sesion.vendedor.direccion}
              </p>
              {saliendo ? (
                <Confirmar
                  pregunta="¿Salir de tu negocio en este celular? Para volver a entrar vas a necesitar tu código."
                  si="Sí, salir"
                  onSi={async () => {
                    borrar(CLAVE_MODO)
                    setRecien(true)
                    salirVendedor()
                  }}
                  onCerrar={() => setSaliendo(false)}
                />
              ) : (
                <div className={`${TARJETA} !shadow-none`}>
                  <Enlace to="/negocios/reglas" onClick={cerrar} className={FILA}>
                    <Fila icono={<ScrollText aria-hidden />}>Reglas</Fila>
                  </Enlace>
                  {WHATSAPP_CASERITA && (
                    <a
                      href={enlaceWhatsApp(WHATSAPP_CASERITA, `Hola, soy de ${sesion.vendedor.nombre} y necesito ayuda con Caserita.`)}
                      target="_blank"
                      rel="noreferrer"
                      className={FILA}
                    >
                      <Fila icono={<CircleHelp aria-hidden />}>Ayuda</Fila>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      guardarTexto(CLAVE_MODO, 'comprar')
                      cerrar()
                      ir('/')
                    }}
                    className={FILA}
                  >
                    <Fila icono={<ShoppingBasket aria-hidden />}>Ir a comprar</Fila>
                  </button>
                  <button type="button" onClick={() => setSaliendo(true)} className={FILA}>
                    <Fila icono={<LogOut aria-hidden />} flecha={false}>
                      Cerrar sesión
                    </Fila>
                  </button>
                </div>
              )}
            </div>
          )}
        </Hoja>
      )}
    </>
  )
}
