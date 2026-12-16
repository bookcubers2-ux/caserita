import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { modoDemo } from '../services/api'
import { NOMBRE_PROVEEDOR, preparar, PROVEEDORES } from '../lib/cuenta'
import type { Proveedor } from '../lib/cuenta'
import { useStore } from '../store'
import Hoja from './Hoja'
import { Enlace } from './ui'

/** Los logotipos van como los pide cada marca: sus colores y sus formas, sin retocar. */
const LOGO: Record<Proveedor, ReactNode> = {
  google: (
    <svg viewBox="0 0 18 18" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" />
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
      <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
    </svg>
  ),
  apple: (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  ),
}

const BOTON = 'tap relative flex h-[3.25rem] w-full items-center justify-center rounded-full px-14 text-base font-semibold transition-colors disabled:opacity-50'

const ESTILO: Record<Proveedor, string> = {
  google: 'border border-[#C9CCD1] bg-white text-[#1F1F1F] hover:bg-[#F7F8F8]',
  facebook: 'bg-[#1877F2] text-white hover:bg-[#166FE5]',
  apple: 'border border-[#1F1F1F] bg-white text-[#1F1F1F] hover:bg-[#F7F8F8]',
}

/**
 * Los botones para entrar con Google, Facebook o Apple. Solo salen los que están encendidos
 * en el servidor. `sinCuenta` agrega el camino de siempre: reservar con nombre y celular.
 */
export function Ingreso({ texto, onListo, sinCuenta }: { texto: string; onListo: () => void; sinCuenta?: () => void }) {
  const { entrada, entrar } = useStore()
  const [abriendo, setAbriendo] = useState<Proveedor | null>(null)
  const [error, setError] = useState('')
  const formas = PROVEEDORES.filter((p) => entrada[p])

  useEffect(() => {
    // Si alguno no descarga, se vuelve a intentar al tocar su botón.
    if (!modoDemo) for (const p of formas) preparar(p).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formas.join()])

  const elegir = async (p: Proveedor) => {
    setError('')
    setAbriendo(p)
    try {
      if (await entrar(p)) return onListo()
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No pudimos iniciar tu sesión. Inténtalo de nuevo.')
    }
    setAbriendo(null)
  }

  return (
    <div className="space-y-5 pb-2">
      <p className="text-base text-muted-foreground">{texto}</p>
      {error && (
        <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
          {error}
        </p>
      )}
      <div className="space-y-3">
        {formas.map((p) => (
          <button key={p} type="button" disabled={abriendo !== null} onClick={() => elegir(p)} className={`${BOTON} ${ESTILO[p]}`}>
            <span className="absolute left-5 grid size-6 place-items-center">{LOGO[p]}</span>
            {abriendo === p ? `Abriendo ${NOMBRE_PROVEEDOR[p]}…` : `Continuar con ${NOMBRE_PROVEEDOR[p]}`}
          </button>
        ))}
        {sinCuenta && (
          <button type="button" disabled={abriendo !== null} onClick={sinCuenta} className={`${BOTON} bg-surface text-ink hover:bg-border`}>
            Continuar sin cuenta
          </button>
        )}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        Al continuar aceptas las{' '}
        <Enlace to="/reglas" className="font-semibold text-brand-dark underline underline-offset-2">
          reglas de Caserita
        </Enlace>
        . Solo usamos tu nombre y tu correo para reconocerte.{' '}
        <Enlace to="/privacidad" className="font-semibold text-brand-dark underline underline-offset-2">
          Tus datos
        </Enlace>
      </p>
    </div>
  )
}

/** La misma pantalla, sola: para entrar desde el perfil o desde la barra de arriba. */
export default function HojaIngreso({ onCerrar }: { onCerrar: () => void }) {
  return (
    <Hoja titulo="Inicia sesión" onCerrar={onCerrar}>
      {(cerrar) => <Ingreso texto="Elige cómo quieres ingresar. Tus pedidos te siguen a cualquier celular o computadora." onListo={cerrar} />}
    </Hoja>
  )
}
