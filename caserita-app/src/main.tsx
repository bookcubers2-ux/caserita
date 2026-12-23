import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { vigilarFallas } from './lib/fallas'
import { LugarProvider } from './lugar'
import { rutas } from './rutas'
import { StoreProvider } from './store'
// La letra va con la app: pedirla a otro servidor demoraba lo primero que se ve.
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import '@fontsource/poppins/latin-800.css'
import './index.css'

// Si se publicó una versión nueva con la app abierta, los pedazos de la anterior ya no existen:
// se vuelve a abrir una vez, sin entrar en un círculo si lo que falla es la señal.
window.addEventListener('vite:preloadError', () => {
  const LLAVE = 'caserita:recarga'
  try {
    if (Date.now() - Number(sessionStorage.getItem(LLAVE) ?? 0) < 30_000) return
    sessionStorage.setItem(LLAVE, String(Date.now()))
  } catch {
    return
  }
  window.location.reload()
})

vigilarFallas()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StoreProvider>
      <LugarProvider>
        <RouterProvider router={rutas} />
      </LugarProvider>
    </StoreProvider>
  </React.StrictMode>,
)
