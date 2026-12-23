import { useState } from 'react'
import type { FormEvent, InputHTMLAttributes, ReactNode } from 'react'
import * as api from '../services/api'
import { fechaEscrita, fechaIso } from '../lib/fecha'
import { useStore } from '../store'
import type { DatosPersona } from '../types'
import { CasilleroClave } from './CasilleroClave'
import { Button } from './ui'

function Rotulo({ children, opcional, htmlFor }: { children: ReactNode; opcional?: boolean; htmlFor: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {children}
      {opcional && <span className="font-normal text-muted-foreground"> · opcional</span>}
    </label>
  )
}

function Campo({ id, etiqueta, opcional, ...rest }: InputHTMLAttributes<HTMLInputElement> & { id: string; etiqueta: string; opcional?: boolean }) {
  return (
    <div className="min-w-0">
      <Rotulo htmlFor={id} opcional={opcional}>
        {etiqueta}
      </Rotulo>
      <input
        id={id}
        className="min-h-14 w-full min-w-0 rounded-2xl border border-border bg-card px-4 text-base font-semibold text-ink placeholder:font-normal placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
        {...rest}
      />
    </div>
  )
}

/**
 * Los datos de la persona. Sale al entrar por primera vez, sea con Google o con su correo, y es el
 * mismo formulario de «Mis datos». Con Google el nombre ya viene escrito, pero manda lo que ponga aquí.
 *
 * `clave`: pide también una contraseña. 'opcional' para quien entró con Google, 'obligatoria' al
 * crear una cuenta con correo. `guardar` reemplaza lo que pasa al enviar (por ejemplo, crear la cuenta).
 */
export default function FormularioDatos({
  inicio,
  clave: pideClave,
  boton,
  correo,
  guardar,
  onListo,
}: {
  inicio: DatosPersona
  clave?: 'opcional' | 'obligatoria'
  boton: string
  /** El correo de la cuenta, para que el celular guarde la contraseña junto a él. */
  correo?: string
  guardar?: (datos: DatosPersona, clave: string) => Promise<void>
  onListo: () => void
}) {
  const { guardarPersona, refrescar } = useStore()
  const [nombres, setNombres] = useState(inicio.nombres)
  const [apellidos, setApellidos] = useState(inicio.apellidos)
  const [nacimiento, setNacimiento] = useState(() => fechaEscrita(inicio.nacimiento))
  const [telefono, setTelefono] = useState(inicio.telefono)
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    // Puede abrirse encima de otro formulario: el Enter de aquí no tiene que llegar allá.
    e.stopPropagation()
    const falta = (aviso: string, id: string) => {
      setError(aviso)
      document.getElementById(id)?.focus()
    }
    if (nombres.trim().length < 2) return falta('Escribe tu nombre.', 'datos-nombre')
    if (apellidos.trim().length < 2) return falta('Escribe tu apellido.', 'datos-apellido')
    const fecha = fechaIso(nacimiento)
    if (fecha === null) return falta('Revisa tu fecha: día, mes y año. Por ejemplo, 05/08/1998.', 'datos-nacimiento')
    if ((pideClave === 'obligatoria' || clave) && clave.length < 8) return falta('Tu contraseña necesita al menos 8 letras o números.', 'datos-clave')
    const datos = { nombres: nombres.trim(), apellidos: apellidos.trim(), nacimiento: fecha, telefono: telefono.trim() }
    setError('')
    setEnviando(true)
    try {
      if (guardar) await guardar(datos, clave)
      else {
        await guardarPersona(datos)
        if (clave) {
          await api.cambiarClave('', clave)
          await refrescar()
        }
      }
      return onListo()
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No pudimos guardar tus datos. Inténtalo de nuevo.')
    }
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4 pb-2">
      <div className="grid grid-cols-2 gap-3">
        <Campo id="datos-nombre" etiqueta="Nombre" autoComplete="given-name" maxLength={30} value={nombres} onChange={(e) => setNombres(e.target.value)} />
        <Campo id="datos-apellido" etiqueta="Apellido" autoComplete="family-name" maxLength={30} value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
      </div>
      <Campo
        id="datos-nacimiento"
        etiqueta="Fecha de nacimiento"
        opcional
        inputMode="numeric"
        placeholder="día / mes / año"
        value={nacimiento}
        onChange={(e) => setNacimiento(fechaEscrita(e.target.value))}
      />
      <Campo id="datos-celular" etiqueta="Celular" opcional type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      {pideClave && (
        <div>
          {correo && <input type="email" name="email" autoComplete="username" value={correo} readOnly hidden />}
          <Rotulo htmlFor="datos-clave" opcional={pideClave === 'opcional'}>
            Contraseña
          </Rotulo>
          <CasilleroClave
            id="datos-clave"
            etiqueta="Contraseña, de 8 o más"
            placeholder="8 o más letras o números"
            autoComplete="new-password"
            value={clave}
            onChange={(e) => setClave(e.target.value.slice(0, 100))}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
          {error}
        </p>
      )}
      <Button full type="submit" disabled={enviando}>
        {enviando ? 'Un momento…' : boton}
      </Button>
    </form>
  )
}
