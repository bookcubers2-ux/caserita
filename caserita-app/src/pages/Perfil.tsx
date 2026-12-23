import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, CircleHelp, Heart, ListChecks, MapPin, ScrollText, Share2, Store, UserRound } from 'lucide-react'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { cambiarDemo, enDemo } from '../lib/almacen'
import { enlaceWhatsApp } from '../lib/celular'
import { compartir } from '../lib/compartir'
import { alternarFavorito, useFavoritos } from '../lib/favoritos'
import { esIphone, instalar, usePuedeInstalar, yaInstalada } from '../lib/instalar'
import { useTitulo } from '../lib/useTitulo'
import { useLugar } from '../lugar'
import { useStore, useUsuario } from '../store'
import Hoja from '../components/Hoja'
import { ComoInstalar, FilaAvisos } from '../components/Avisos'
import FormularioDatos from '../components/FormularioDatos'
import HojaIngreso from '../components/Ingreso'
import HojaClave from '../components/HojaClave'
import Logotipo from '../components/Logotipo'
import { ATAJO, DISCRETO, FILA, TARJETA } from '../components/estilos'
import { Button, Enlace, Fila, GhostButton } from '../components/ui'

/**
 * La persona y lo que lleva rescatado, en una sola tarjeta. Tocarla abre sus datos. Sin cuenta, el
 * botón para entrar. Los números salen con la primera comida: tres ceros no le dicen nada a nadie.
 */
function Quien({ onDatos }: { onDatos: () => void }) {
  const { entrada, cuenta } = useStore()
  const usuario = useUsuario()
  const [ingresando, setIngresando] = useState(false)
  const conocido = Boolean(cuenta || usuario.nombre || usuario.telefono)
  const numeros = [
    [String(usuario.comidasRescatadas), usuario.comidasRescatadas === 1 ? 'rescatada' : 'rescatadas'],
    [`Bs ${usuario.bsAhorrados}`, 'ahorrados'],
    [`${usuario.kgCO2Evitado.toLocaleString('es-BO')} kg`, 'CO₂ evitado'],
  ]

  return (
    <section className={TARJETA}>
      {conocido ? (
        <button type="button" onClick={onDatos} className="tap flex w-full items-center gap-4 p-5 text-left hover:bg-surface">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-brand text-2xl font-extrabold text-primary-foreground" aria-hidden>
            {(usuario.nombre || cuenta?.correo || 'C').charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate text-xl font-extrabold text-ink">{usuario.nombre || 'Tu nombre'}</b>
            <span className="block truncate text-sm text-muted-foreground">{cuenta?.correo || 'Mis datos'}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
        </button>
      ) : (
        <div className="flex flex-col items-center gap-3 p-6 pb-5 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-brand-soft text-brand-dark" aria-hidden>
            <UserRound className="size-8" strokeWidth={1.75} />
          </span>
          <b className="text-xl font-extrabold text-ink">Tu cuenta</b>
        </div>
      )}
      {!cuenta && Object.keys(entrada).length > 0 && (
        <div className="px-5 pb-5">
          <Button full onClick={() => setIngresando(true)}>
            Iniciar sesión
          </Button>
        </div>
      )}
      {usuario.comidasRescatadas > 0 && (
        <dl className="mx-5 grid grid-cols-3 divide-x divide-border border-t border-border py-4 text-center">
          {numeros.map(([numero, que]) => (
            <div key={que} className="flex flex-col-reverse px-1">
              <dt className="text-xs text-muted-foreground">{que}</dt>
              <dd className="text-lg font-extrabold text-brand-dark">{numero}</dd>
            </div>
          ))}
        </dl>
      )}
      {ingresando && <HojaIngreso onCerrar={() => setIngresando(false)} />}
    </section>
  )
}

/** Sus datos, y abajo lo que casi nunca se toca: la contraseña y borrar la cuenta. */
function HojaDatos({ onCerrar, onClave, onBorrar }: { onCerrar: () => void; onClave: () => void; onBorrar: () => void }) {
  const { mostrarToast, cuenta } = useStore()
  const usuario = useUsuario()
  return (
    <Hoja titulo="Mis datos" onCerrar={onCerrar}>
      {(cerrar) => (
        <>
          <FormularioDatos
            inicio={usuario}
            boton="Guardar"
            onListo={() => {
              mostrarToast('Datos guardados')
              cerrar()
            }}
          />
          <div className="mt-3 flex flex-wrap justify-center gap-x-4">
            {cuenta && usuario.contrasena !== 'no' && (
              <button type="button" onClick={onClave} className="tap min-h-11 px-2 text-sm font-bold text-brand-dark">
                {usuario.contrasena === 'tiene' ? 'Cambiar contraseña' : 'Crear contraseña'}
              </button>
            )}
            <button type="button" onClick={onBorrar} className="tap min-h-11 px-2 text-sm font-bold text-destructive">
              {cuenta ? 'Borrar mi cuenta' : 'Borrar mis datos'}
            </button>
          </div>
        </>
      )}
    </Hoja>
  )
}

/** Los negocios que marcó con el corazón. */
function HojaFavoritos({ onCerrar }: { onCerrar: () => void }) {
  const favoritos = useFavoritos()
  return (
    <Hoja titulo="Favoritos" onCerrar={onCerrar}>
      {favoritos.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Heart className="size-10 text-rosa" strokeWidth={1.75} aria-hidden />
          <p className="text-base text-muted-foreground">Toca el corazón de un negocio para guardarlo aquí.</p>
        </div>
      ) : (
        <ul className={TARJETA}>
          {favoritos.map((f) => (
            <li key={f.id} className="flex items-center border-b border-border last:border-b-0">
              <Enlace to={`/negocio/${f.id}`} className="tap flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2 pl-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-base font-extrabold text-brand-dark">
                  {f.nombre.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <b className="block truncate text-base text-ink">{f.nombre}</b>
                  <span className="block truncate text-sm text-muted-foreground">{f.direccion}</span>
                </span>
              </Enlace>
              <button
                type="button"
                aria-label={`Quitar ${f.nombre} de tus favoritos`}
                onClick={() => alternarFavorito(f)}
                className="tap grid size-14 shrink-0 place-items-center"
              >
                <Heart className="size-5 fill-rosa text-rosa" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Hoja>
  )
}

/** Una sola invitación a instalar, con el ícono de la app. En iPhone, además, sin instalar no hay avisos. */
function Instalar() {
  const puede = usePuedeInstalar()
  const [viendo, setViendo] = useState(false)
  if (yaInstalada || !(puede || esIphone)) return null
  return (
    <section className="flex items-center gap-4 rounded-3xl bg-brand-soft p-4">
      <img src="/pwa-192.png" alt="" width={48} height={48} className="size-12 shrink-0 rounded-xl" />
      <span className="min-w-0 flex-1">
        <b className="block text-base text-ink">Instala la app</b>
        <span className="block text-sm text-muted-foreground">Y recibe avisos</span>
      </span>
      <button
        type="button"
        onClick={() => (puede ? void instalar() : setViendo(true))}
        className="tap inline-flex h-11 shrink-0 items-center rounded-full bg-brand px-5 text-sm font-bold text-primary-foreground hover:bg-brand-dark"
      >
        Instalar
      </button>
      {viendo && <ComoInstalar despues="Ábrela desde tu pantalla de inicio y activa los avisos en Perfil." onCerrar={() => setViendo(false)} />}
    </section>
  )
}

/**
 * Borrar la cuenta, como en las apps grandes: abajo, discreto y con una pregunta antes. Los
 * pedidos pasados quedan para las cuentas de los negocios, pero sin su nombre ni su celular.
 */
function HojaBorrar({ onCerrar }: { onCerrar: () => void }) {
  const { cuenta, borrarMiCuenta, mostrarToast } = useStore()
  const navigate = useNavigate()
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState('')

  const borrar = async () => {
    setBorrando(true)
    setError('')
    try {
      await borrarMiCuenta()
      mostrarToast(cuenta ? 'Tu cuenta se borró' : 'Tus datos se borraron')
      onCerrar()
      navigate('/', { replace: true })
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No se pudo borrar. Intenta de nuevo')
      setBorrando(false)
    }
  }

  return (
    <Hoja titulo={cuenta ? '¿Borrar tu cuenta?' : '¿Borrar tus datos?'} onCerrar={onCerrar}>
      <div className="space-y-4">
        <p className="text-base text-ink">
          {cuenta ? 'Se borran tus datos y tu correo.' : 'Se borran tu nombre y tu celular.'} No se puede deshacer.
        </p>
        {error && (
          <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-bold text-ambar-ink">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <GhostButton onClick={() => void borrar()} disabled={borrando} className="!text-destructive">
            {borrando ? 'Borrando…' : 'Sí, borrar'}
          </GhostButton>
          <Button onClick={onCerrar} disabled={borrando}>
            Cancelar
          </Button>
        </div>
      </div>
    </Hoja>
  )
}

/**
 * Como en las apps grandes: primero la persona, luego tres atajos y después pocas filas en grupos
 * cortos. Lo que casi nunca se usa vive dentro de «Mis datos».
 */
export default function Perfil() {
  const { mostrarToast, sesion, cuenta, salir } = useStore()
  const { lugar, abrirSelector } = useLugar()
  const [hoja, setHoja] = useState<'datos' | 'clave' | 'borrar' | 'favoritos' | null>(null)
  const cerrar = () => setHoja(null)

  useTitulo('Mi perfil · Caserita', 'Tus datos para recoger, tus negocios favoritos y lo que llevas rescatado.')

  return (
    <div className="pagina space-y-5 pb-8 pt-5">
      <h1 className="text-3xl font-extrabold text-ink">Perfil</h1>

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
        <div className="space-y-4">
          <Quien onDatos={() => setHoja('datos')} />

          <div className="flex gap-3">
            <button type="button" onClick={() => setHoja('favoritos')} className={ATAJO}>
              <Heart aria-hidden />
              Favoritos
            </button>
            {WHATSAPP_CASERITA && (
              <a href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, necesito ayuda con Caserita.')} target="_blank" rel="noreferrer" className={ATAJO}>
                <CircleHelp aria-hidden />
                Ayuda
              </a>
            )}
            <button type="button" onClick={() => compartir('En Caserita hay comida del día con descuento en Santa Cruz. Mira qué hay hoy:', '/')} className={ATAJO}>
              <Share2 aria-hidden />
              Compartir
            </button>
          </div>

          <Instalar />
        </div>

        <div className="space-y-4">
          <section className={TARJETA}>
            <button type="button" onClick={abrirSelector} className={FILA}>
              <Fila icono={<MapPin aria-hidden />} valor={lugar?.nombre}>
                Dónde recoges
              </Fila>
            </button>
            <FilaAvisos className={FILA} />
          </section>

          <section className={TARJETA}>
            <Enlace to="/como-funciona" className={FILA}>
              <Fila icono={<ListChecks aria-hidden />}>Cómo funciona</Fila>
            </Enlace>
            <Enlace to="/reglas" className={FILA}>
              <Fila icono={<ScrollText aria-hidden />}>Reglas y privacidad</Fila>
            </Enlace>
            {/* La única puerta a la parte de los negocios: quien compra no necesita verla más que aquí. */}
            <Enlace to={sesion ? '/vendedor' : '/negocios'} className={FILA}>
              <Fila icono={<Store aria-hidden />}>{sesion ? sesion.vendedor.nombre : 'Vende en Caserita'}</Fila>
            </Enlace>
          </section>

          {cuenta && (
            <button
              type="button"
              onClick={() => void salir().then(() => mostrarToast('Cerraste sesión'))}
              className={`tap min-h-14 w-full text-base font-semibold text-ink hover:bg-surface ${TARJETA}`}
            >
              Cerrar sesión
            </button>
          )}

          {/* La demostración solo se abre con su enlace y ya no tiene franja: esta es su salida. */}
          {enDemo && (
            <button type="button" onClick={() => cambiarDemo(false)} className={DISCRETO}>
              Salir de la demostración
            </button>
          )}

          <div className="pt-3 text-center">
            <Logotipo conSimbolo className="text-lg text-brand" />
          </div>
        </div>
      </div>

      {hoja === 'datos' && <HojaDatos onCerrar={cerrar} onClave={() => setHoja('clave')} onBorrar={() => setHoja('borrar')} />}
      {hoja === 'clave' && <HojaClave onCerrar={cerrar} />}
      {hoja === 'borrar' && <HojaBorrar onCerrar={cerrar} />}
      {hoja === 'favoritos' && <HojaFavoritos onCerrar={cerrar} />}
    </div>
  )
}
