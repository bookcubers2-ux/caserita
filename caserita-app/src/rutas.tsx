import { createBrowserRouter, Navigate } from 'react-router-dom'
import { cambiarDemo, leer, leerTexto } from './lib/almacen'
import { tocarTarjeta } from './lib/navegar'
import Arranque from './components/Arranque'
import MarcoPanel, { MarcoNegocios } from './marcos/MarcoNegocio'
import MarcoRaiz from './marcos/MarcoRaiz'
import MarcoVecino from './marcos/MarcoVecino'
import ComoFunciona from './pages/ComoFunciona'
import BorrarCuenta from './pages/BorrarCuenta'
import Detalle from './pages/Detalle'
import Home from './pages/Home'
import Negocio from './pages/Negocio'
import Negocios from './pages/Negocios'
import NoEncontrado, { AlgoFallo } from './pages/NoEncontrado'
import Pago from './pages/Pago'
import Pedidos from './pages/Pedidos'
import Perfil from './pages/Perfil'
import Privacidad from './pages/Privacidad'
import Reglas from './pages/Reglas'
import Reserva from './pages/Reserva'
import Nuevo from './pages/panel/Nuevo'
import PedidosPanel from './pages/panel/PedidosPanel'
import Productos from './pages/panel/Productos'
import Ventas from './pages/panel/Ventas'

/** Solo rutas de esta misma app: nada de mandar a otro sitio con un enlace armado. */
const rutaSegura = (ruta: string | null) => (ruta && /^\/(?!\/)[\w\-/]*$/.test(ruta) ? ruta : '/')

/** Entra a la demostración y vuelve a abrir la app con los datos de ejemplo. */
function entrarDemo({ request }: { request: Request }) {
  cambiarDemo(true, rutaSegura(new URL(request.url).searchParams.get('ir')))
  return new Promise<never>(() => undefined) // la página se está recargando: no hay nada que mostrar
}

// Quien tiene un negocio abre la app en su panel, no en la tienda, salvo que haya elegido ir a comprar.
if (window.location.pathname === '/' && leer<unknown>('sesion-vendedor', null) && leerTexto('modo') !== 'comprar') {
  window.history.replaceState(null, '', '/vendedor')
}

// El iPhone ya anima solo cuando se vuelve deslizando el dedo. Hay que enterarse antes que el enrutador.
let animoElNavegador = false
window.addEventListener('popstate', (e) => {
  animoElNavegador = Boolean(e.hasUAVisualTransition)
})

export const rutas = createBrowserRouter([
  {
    element: <MarcoRaiz />,
    errorElement: <AlgoFallo />,
    hydrateFallbackElement: <Arranque />,
    children: [
      {
        element: <MarcoVecino />,
        children: [
          { index: true, element: <Home /> },
          { path: 'mapa', lazy: async () => ({ Component: (await import('./pages/Mapa')).default }) },
          { path: 'pedidos', element: <Pedidos /> },
          { path: 'perfil', element: <Perfil /> },
          { path: 'bolsa/:id', element: <Detalle /> },
          { path: 'negocio/:id', element: <Negocio /> },
          { path: 'reserva/:id', element: <Reserva /> },
          { path: 'pago/:id', element: <Pago /> },
          { path: 'reglas', element: <Reglas /> },
          { path: 'privacidad', element: <Privacidad /> },
          { path: 'borrar-cuenta', element: <BorrarCuenta /> },
          { path: 'nueva-clave', lazy: async () => ({ Component: (await import('./pages/NuevaClave')).default }) },
          { path: 'como-funciona', element: <ComoFunciona /> },
        ],
      },
      {
        path: 'negocios',
        element: <MarcoNegocios />,
        children: [
          { index: true, element: <Negocios /> },
          { path: 'reglas', element: <Reglas para="negocio" /> },
        ],
      },
      {
        path: 'vendedor',
        element: <MarcoPanel />,
        children: [
          { index: true, element: <Productos /> },
          { path: 'nuevo', element: <Nuevo /> },
          { path: 'pedidos', element: <PedidosPanel /> },
          { path: 'hoy', element: <Ventas /> },
        ],
      },
      { path: 'cuentas', lazy: async () => ({ Component: (await import('./pages/Cuentas')).default }) },
      { path: 'caseras', lazy: async () => ({ Component: (await import('./pages/Caseras')).default }) },
      { path: 'demo', loader: entrarDemo, element: <Arranque /> },
      { path: 'onboarding', element: <Navigate to="/como-funciona" replace /> },
      { path: 'delivery/:id', element: <Navigate to="/pedidos" replace /> },
      { path: '*', element: <NoEncontrado /> },
    ],
  },
])

/* ---------------------------------------------------------------- hacia dónde se anima */

const PESTANAS = new Set(['/', '/mapa', '/pedidos', '/perfil', '/vendedor', '/vendedor/pedidos', '/vendedor/hoy'])

/** Qué tan adentro está una pantalla: las pestañas, lo que se abre desde ellas y el pago. */
const nivel = (ruta: string) => (PESTANAS.has(ruta) ? 0 : ruta.startsWith('/pago/') ? 2 : 1)
const esFicha = (ruta: string) => ruta.startsWith('/bolsa/')
const posicion = () => (window.history.state as { idx?: number } | null)?.idx ?? 0

let antes = { ruta: rutas.state.location.pathname, llave: rutas.state.location.key, idx: posicion() }

// Se anota antes de que el enrutador empiece la animación: adelante entra por la derecha,
// atrás por la izquierda y entre pestañas solo se funde.
rutas.subscribe((estado) => {
  const { pathname: ruta, key: llave } = estado.location
  if (llave === antes.llave) return
  const idx = posicion()
  const [de, a] = [nivel(antes.ruta), nivel(ruta)]
  const atras = estado.historyAction === 'POP' ? idx < antes.idx : a < de
  document.documentElement.dataset.nav = animoElNavegador ? 'ninguno' : de === 0 && a === 0 ? 'fundido' : atras ? 'atras' : 'adelante'
  animoElNavegador = false
  // La foto que crece solo tiene sentido al entrar o salir de la ficha de un producto.
  if (!esFicha(ruta) && !esFicha(antes.ruta)) tocarTarjeta('', null)
  antes = { ruta, llave, idx }
})
