import { useEffect, useState } from 'react'
import type { FormEvent, InputHTMLAttributes, ReactNode } from 'react'
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import * as api from '../services/api'
import { modoDemo } from '../services/api'
import { ErrorApi } from '../services/errores'
import { enlaceWhatsApp } from '../lib/celular'
import { datosCliente } from '../lib/cliente'
import { appQueEncierra, NOMBRE_PROVEEDOR, preparar, PROVEEDORES } from '../lib/cuenta'
import type { Proveedor } from '../lib/cuenta'
import { useStore } from '../store'
import Hoja from './Hoja'
import { Button, Casillero, Enlace } from './ui'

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

const AVISO = 'rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink'
const ENLACE = 'tap font-semibold text-brand-dark underline underline-offset-2'

const mensajeDe = (e: unknown, si: string) => (e instanceof Error && e.message ? e.message : si)

/** La contraseña, con un ojito para verla: en el celular es fácil equivocarse con una letra. */
export function CasilleroClave(props: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string }) {
  const { etiqueta, ...rest } = props
  const [ver, setVer] = useState(false)
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card pl-4 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
      <LockKeyhole className="size-5 shrink-0 text-brand-dark" aria-hidden />
      <span className="sr-only">{etiqueta}</span>
      <input
        type={ver ? 'text' : 'password'}
        className="min-h-12 w-full min-w-0 bg-transparent text-base font-semibold text-ink placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        aria-label={ver ? 'Ocultar la contraseña' : 'Ver la contraseña'}
        className="tap grid size-12 shrink-0 place-items-center rounded-2xl text-muted-foreground hover:text-ink"
      >
        {ver ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </label>
  )
}

type Paso = 'correo' | 'entrar' | 'crear'

/**
 * Entrar con correo y contraseña, en pasos cortos como las apps grandes: primero el correo, y
 * según tenga cuenta o no, se pide la contraseña o se crea la cuenta con nombre y contraseña.
 */
function ConCorreo({ onListo, onVolver }: { onListo: () => void; onVolver: (aviso?: string) => void }) {
  const { entrarConCorreo, entrada } = useStore()
  const [paso, setPaso] = useState<Paso>('correo')
  const [enlace, setEnlace] = useState<'mandando' | 'listo' | null>(null)
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [nombre, setNombre] = useState(() => datosCliente().nombre)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const ir = (p: Paso, aviso = '') => {
    setPaso(p)
    setClave('')
    setError(aviso)
    setEnlace(null)
  }

  /** Le llega un enlace a su correo para crear otra contraseña, sin depender de nadie. */
  const pedirEnlace = async () => {
    setError('')
    setEnlace('mandando')
    try {
      await api.pedirEnlaceClave(correo)
      setEnlace('listo')
    } catch (e) {
      setEnlace(null)
      setError(mensajeDe(e, 'No pudimos mandar el correo. Inténtalo de nuevo.'))
    }
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    // Esta hoja puede abrirse encima de otro formulario: el Enter de aquí no tiene que llegar allá.
    e.stopPropagation()
    setError('')
    if (paso === 'correo' && !/^\S+@\S+\.\S+$/.test(correo.trim())) return setError('Revisa tu correo: parece que le falta algo.')
    if (paso === 'crear' && nombre.trim().length < 2) return setError('Escribe tu nombre: así el negocio sabe a quién entregar.')
    if (paso === 'crear' && clave.length < 8) return setError('Tu contraseña necesita al menos 8 letras o números.')
    if (paso === 'entrar' && !clave) return setError('Escribe tu contraseña.')
    setEnviando(true)
    try {
      if (paso === 'correo') {
        const { existe, entraCon } = await api.buscarCorreo(correo)
        // Ya entra con Google: de vuelta a los botones, con el aviso, para no crear una segunda cuenta.
        if (!existe && entraCon) return onVolver(`Ese correo entra con ${NOMBRE_PROVEEDOR[entraCon as Proveedor] ?? entraCon}.`)
        ir(existe ? 'entrar' : 'crear')
      } else {
        await entrarConCorreo(paso, { correo, clave, nombre })
        return onListo()
      }
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 409 && /entra con/.test(e.message)) return onVolver(e.message)
      if (e instanceof ErrorApi && e.status === 409) ir('entrar', 'Ese correo ya tiene cuenta. Escribe tu contraseña.')
      else setError(mensajeDe(e, 'No pudimos entrar. Revisa tu señal e inténtalo de nuevo.'))
    }
    setEnviando(false)
  }

  const olvido = enlaceWhatsApp(WHATSAPP_CASERITA, `Hola, olvidé mi contraseña de Caserita. Mi correo es ${correo.trim()}`)

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <button type="button" onClick={paso === 'correo' ? () => onVolver() : () => ir('correo')} className={`${ENLACE} flex items-center gap-1.5 text-sm no-underline`}>
        <ArrowLeft className="size-4" aria-hidden /> {paso === 'correo' ? 'Otras formas de entrar' : 'Usar otro correo'}
      </button>

      {paso !== 'correo' && (
        <p className="text-base text-muted-foreground">
          {paso === 'crear' && 'Cuenta nueva para '}
          <span className="font-semibold text-ink">{correo.trim().toLowerCase()}</span>
        </p>
      )}

      {error && (
        <p role="alert" className={AVISO}>
          {error}
        </p>
      )}

      {paso === 'correo' && (
        <Casillero
          icono={<Mail className="size-5" aria-hidden />}
          etiqueta="Tu correo"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Tu correo"
          value={correo}
          onChange={(e) => setCorreo(e.target.value.slice(0, 120))}
          autoFocus
        />
      )}
      {paso === 'crear' && (
        <Casillero
          icono={<UserRound className="size-5" aria-hidden />}
          etiqueta="Tu nombre"
          autoComplete="name"
          placeholder="Tu nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value.slice(0, 60))}
          autoFocus={!nombre}
        />
      )}
      {paso !== 'correo' && (
        <>
          {/* Para que el celular guarde la contraseña junto al correo correcto. */}
          <input type="email" name="email" autoComplete="username" value={correo.trim()} readOnly hidden />
          <CasilleroClave
            etiqueta={paso === 'crear' ? 'Elige una contraseña, de 8 o más' : 'Tu contraseña'}
            placeholder={paso === 'crear' ? 'Contraseña (8 o más)' : 'Tu contraseña'}
            autoComplete={paso === 'crear' ? 'new-password' : 'current-password'}
            value={clave}
            onChange={(e) => setClave(e.target.value.slice(0, 100))}
            autoFocus={paso === 'entrar' || Boolean(nombre)}
          />
        </>
      )}

      <Button full type="submit" disabled={enviando}>
        {enviando ? 'Un momento…' : paso === 'correo' ? 'Continuar' : paso === 'entrar' ? 'Entrar' : 'Crear cuenta'}
      </Button>

      {paso === 'entrar' && entrada.recuperar && enlace === 'listo' && (
        <p role="status" className="rounded-2xl bg-brand-soft p-3 text-center text-sm font-bold text-brand-dark">
          Te mandamos un enlace a tu correo. Si no llega, revisa Spam.
        </p>
      )}
      {paso === 'entrar' && entrada.recuperar && enlace !== 'listo' && (
        <p className="text-center text-sm">
          <button type="button" onClick={() => void pedirEnlace()} disabled={enlace === 'mandando'} className={ENLACE}>
            {enlace === 'mandando' ? 'Mandando…' : '¿Olvidaste tu contraseña?'}
          </button>
        </p>
      )}
      {/* Sin servicio de correo, el equipo da una provisoria por WhatsApp. */}
      {paso === 'entrar' && !entrada.recuperar && WHATSAPP_CASERITA && (
        <p className="text-center text-sm">
          <a href={olvido} target="_blank" rel="noopener noreferrer" className={ENLACE}>
            ¿Olvidaste tu contraseña?
          </a>
        </p>
      )}
    </form>
  )
}

/**
 * Los botones para entrar con Google, Facebook, Apple o el correo. Solo salen los que están
 * encendidos en el servidor. `sinCuenta` agrega el camino de siempre: reservar con nombre y celular.
 */
export function Ingreso({ texto, onListo, sinCuenta }: { texto?: string; onListo: () => void; sinCuenta?: () => void }) {
  const { entrada, entrar } = useStore()
  const [abriendo, setAbriendo] = useState<Proveedor | null>(null)
  const [conCorreo, setConCorreo] = useState(false)
  const [error, setError] = useState('')
  const formas = PROVEEDORES.filter((p) => entrada[p])

  useEffect(() => {
    // Si alguno no descarga, se vuelve a intentar al tocar su botón.
    if (!modoDemo) for (const p of formas) preparar(p).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formas.join()])

  const elegir = async (p: Proveedor) => {
    setError('')
    const encierra = p === 'google' ? appQueEncierra() : null
    if (encierra) return setError(`Desde ${encierra}, Google no deja entrar. Toca ⋯ arriba y elige «Abrir en el navegador», o sigue con tu correo.`)
    setAbriendo(p)
    try {
      if (await entrar(p)) return onListo()
    } catch (e) {
      setError(mensajeDe(e, 'No pudimos iniciar tu sesión. Inténtalo de nuevo.'))
    }
    setAbriendo(null)
  }

  const pie = (
    <p className="text-center text-sm text-muted-foreground">
      Al continuar aceptas las{' '}
      <Enlace to="/reglas" className="font-semibold text-brand-dark underline underline-offset-2">
        reglas
      </Enlace>{' '}
      y la{' '}
      <Enlace to="/privacidad" className="font-semibold text-brand-dark underline underline-offset-2">
        privacidad
      </Enlace>{' '}
      de Caserita.
    </p>
  )

  if (conCorreo) {
    return (
      <div className="space-y-5 pb-2">
        <ConCorreo
          onListo={onListo}
          onVolver={(aviso) => {
            setConCorreo(false)
            setError(aviso ?? '')
          }}
        />
        {pie}
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-2">
      {texto && <p className="text-base text-muted-foreground">{texto}</p>}
      {error && (
        <p role="alert" className={AVISO}>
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
        {entrada.correo && (
          <>
            {formas.length > 0 && (
              <div className="flex items-center gap-3 py-1 text-sm text-muted-foreground" aria-hidden>
                <span className="h-px flex-1 bg-border" />o<span className="h-px flex-1 bg-border" />
              </div>
            )}
            <button
              type="button"
              disabled={abriendo !== null}
              onClick={() => setConCorreo(true)}
              className={`${BOTON} border border-[#C9CCD1] bg-white text-[#1F1F1F] hover:bg-[#F7F8F8]`}
            >
              <span className="absolute left-5 grid size-6 place-items-center text-brand-dark">
                <Mail className="size-5" aria-hidden />
              </span>
              Continuar con tu correo
            </button>
          </>
        )}
        {sinCuenta && (
          <button type="button" disabled={abriendo !== null} onClick={sinCuenta} className={`${BOTON} bg-surface text-ink hover:bg-border`}>
            Continuar sin cuenta
          </button>
        )}
      </div>
      {pie}
    </div>
  )
}

/** La misma pantalla, sola: para entrar desde el perfil o desde la barra de arriba. */
export default function HojaIngreso({ onCerrar }: { onCerrar: () => void }) {
  return (
    <Hoja titulo="Inicia sesión" onCerrar={onCerrar}>
      {(cerrar) => <Ingreso onListo={cerrar} />}
    </Hoja>
  )
}
