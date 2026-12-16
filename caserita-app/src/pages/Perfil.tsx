import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, CircleHelp, Download, Heart, KeyRound, ListChecks, LogOut, MapPin, Phone, ScrollText, Share2, Store, UserRound } from 'lucide-react'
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
import HojaIngreso from '../components/Ingreso'
import HojaClave from '../components/HojaClave'
import Logotipo from '../components/Logotipo'
import { Button, Casillero, Enlace, GhostButton } from '../components/ui'

const OPCION = 'tap flex min-h-14 w-full items-center gap-3 border-b border-border px-4 text-left text-base font-semibold text-ink last:border-b-0 hover:bg-surface'

function Opcion({ icono, children }: { icono: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <span className="shrink-0 text-brand-dark">{icono}</span>
      <span className="min-w-0 flex-1">{children}</span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </>
  )
}

/** Quién es: su nombre y, si entró con una cuenta, su correo. Sin cuenta, el botón para entrar. */
function Quien() {
  const { entrada, cuenta } = useStore()
  const usuario = useUsuario()
  const [ingresando, setIngresando] = useState(false)
  const hayFormas = Object.keys(entrada).length > 0

  return (
    <>
      <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-suave">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-xl font-extrabold text-primary-foreground">
            {(usuario.nombre || 'V').charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-ink">{usuario.nombre || 'Vecino de Caserita'}</p>
            {cuenta?.correo && <p className="truncate text-sm text-muted-foreground">{cuenta.correo}</p>}
          </div>
        </div>
        {!cuenta && hayFormas && (
          <Button full onClick={() => setIngresando(true)}>
            Iniciar sesión
          </Button>
        )}
      </section>
      {ingresando && <HojaIngreso onCerrar={() => setIngresando(false)} />}
    </>
  )
}

/** Nombre y celular para recoger. Se abre aparte, como «Mis datos» en las apps grandes. */
function HojaDatos({ onCerrar }: { onCerrar: () => void }) {
  const { mostrarToast, guardarUsuario } = useStore()
  const usuario = useUsuario()
  const [nombre, setNombre] = useState(usuario.nombre)
  const [telefono, setTelefono] = useState(usuario.telefono)
  const [guardando, setGuardando] = useState(false)

  return (
    <Hoja titulo="Mis datos" onCerrar={onCerrar}>
      {(cerrar) => {
        const guardar = async (e: React.FormEvent) => {
          e.preventDefault()
          setGuardando(true)
          try {
            await guardarUsuario({ nombre: nombre.trim(), telefono: telefono.trim() })
            mostrarToast('Datos guardados')
            cerrar()
          } catch {
            // el aviso ya salió
            setGuardando(false)
          }
        }
        return (
          <form onSubmit={guardar} className="space-y-3 pb-2">
            <Casillero
              icono={<UserRound className="size-5" aria-hidden />}
              etiqueta="Tu nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value.slice(0, 60))}
              placeholder="Tu nombre"
              autoComplete="name"
            />
            <Casillero
              icono={<Phone className="size-5" aria-hidden />}
              etiqueta="Tu celular"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value.slice(0, 30))}
              placeholder="Tu celular"
              inputMode="tel"
              autoComplete="tel"
            />
            <p className="text-sm text-muted-foreground">Los ve el negocio que te entrega.</p>
            <Button full type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </form>
        )
      }}
    </Hoja>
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
          {cuenta ? 'Se borran tu nombre, tu celular y tu correo.' : 'Se borran tu nombre y tu celular.'} No se puede deshacer.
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

export default function Perfil() {
  const { mostrarToast, sesion, cuenta, salir } = useStore()
  const { lugar, abrirSelector } = useLugar()
  const usuario = useUsuario()
  const favoritos = useFavoritos()
  const puedeInstalar = usePuedeInstalar()
  const [comoInstalar, setComoInstalar] = useState(false)
  const [cambiandoClave, setCambiandoClave] = useState(false)
  const [editando, setEditando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const tieneDatos = Boolean(cuenta || usuario.nombre || usuario.telefono)

  useTitulo('Mi perfil · Caserita', 'Tus datos para recoger, tus negocios favoritos y lo que llevas rescatado.')

  return (
    <div className="pagina space-y-6 pb-8 pt-5">
      <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Perfil</h1>

      {/* Teléfono: todo en una fila. Computadora: dos columnas, y tres en pantalla ancha. */}
      <div className={`space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0 ${favoritos.length ? 'xl:grid-cols-3' : ''}`}>
        <div className="space-y-6">
          <Quien />

          <section className="grid grid-cols-3 gap-2 rounded-3xl bg-brand-soft p-5 text-center">
            <div>
              <p className="text-2xl font-extrabold text-brand-dark">{usuario.comidasRescatadas}</p>
              <p className="text-sm text-brand-dark">comidas rescatadas</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-brand-dark">Bs {usuario.bsAhorrados}</p>
              <p className="text-sm text-brand-dark">ahorrados</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-brand-dark">{usuario.kgCO2Evitado.toLocaleString('es-BO')} kg</p>
              <p className="text-sm text-brand-dark">de CO₂ evitado</p>
            </div>
          </section>
        </div>

        {/* Sin favoritos no sale nada: el corazón de cada negocio ya dice para qué sirve. */}
        {favoritos.length > 0 && (
        <div className="lg:col-start-1 xl:col-start-auto">
          <section className="space-y-3">
            <h2 className="text-lg font-extrabold text-ink">Tus favoritos</h2>
            <ul className="overflow-hidden rounded-3xl border border-border bg-card shadow-suave">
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
          </section>
        </div>
        )}

        <div className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-auto xl:row-span-1 xl:row-start-auto">
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-suave">
            <button type="button" onClick={() => setEditando(true)} className={OPCION}>
              <Opcion icono={<UserRound className="size-5" aria-hidden />}>Mis datos</Opcion>
            </button>
            <button type="button" onClick={abrirSelector} className={OPCION}>
              <Opcion icono={<MapPin className="size-5" aria-hidden />}>
                Dónde recoges
                {lugar && <span className="block truncate text-sm font-normal text-muted-foreground">{lugar.nombre}</span>}
              </Opcion>
            </button>
            <Enlace to="/como-funciona" className={OPCION}>
              <Opcion icono={<ListChecks className="size-5" aria-hidden />}>Cómo funciona</Opcion>
            </Enlace>
            <Enlace to="/reglas" className={OPCION}>
              <Opcion icono={<ScrollText className="size-5" aria-hidden />}>Reglas</Opcion>
            </Enlace>
            {WHATSAPP_CASERITA && (
              <a href={enlaceWhatsApp(WHATSAPP_CASERITA, 'Hola, necesito ayuda con Caserita.')} target="_blank" rel="noreferrer" className={OPCION}>
                <Opcion icono={<CircleHelp className="size-5" aria-hidden />}>Ayuda</Opcion>
              </a>
            )}
            <button type="button" onClick={() => compartir('En Caserita hay comida del día con descuento en Santa Cruz. Mira qué hay hoy:', '/')} className={OPCION}>
              <Opcion icono={<Share2 className="size-5" aria-hidden />}>Compartir Caserita</Opcion>
            </button>
            <FilaAvisos className={OPCION} />
            {!yaInstalada && (puedeInstalar || esIphone) && (
              <button type="button" onClick={() => (puedeInstalar ? void instalar() : setComoInstalar(true))} className={OPCION}>
                <Opcion icono={<Download className="size-5" aria-hidden />}>Instalar la app</Opcion>
              </button>
            )}
            {cuenta?.proveedor === 'correo' && (
              <button type="button" onClick={() => setCambiandoClave(true)} className={OPCION}>
                <Opcion icono={<KeyRound className="size-5" aria-hidden />}>Cambiar mi contraseña</Opcion>
              </button>
            )}
            {cuenta && (
              <button type="button" onClick={() => void salir().then(() => mostrarToast('Cerraste sesión'))} className={OPCION}>
                <Opcion icono={<LogOut className="size-5" aria-hidden />}>Cerrar sesión</Opcion>
              </button>
            )}
          </section>

          {/* La única puerta a la parte de los negocios: quien compra no necesita verla más que aquí. */}
          <Enlace to={sesion ? '/vendedor' : '/negocios'} className="tap flex min-h-14 items-center gap-3 rounded-2xl px-4 text-base text-muted-foreground hover:bg-surface">
            <Store className="size-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              {sesion ? (
                <>
                  Ir a mi negocio: <b className="text-ink">{sesion.vendedor.nombre}</b>
                </>
              ) : (
                <>
                  ¿Tienes un negocio? <b className="text-ink">Vende en Caserita</b>
                </>
              )}
            </span>
            <ChevronRight className="size-5 shrink-0" aria-hidden />
          </Enlace>

          {tieneDatos && (
            <button
              type="button"
              onClick={() => setBorrando(true)}
              className="tap mx-auto block min-h-11 px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4"
            >
              {cuenta ? 'Borrar mi cuenta' : 'Borrar mis datos'}
            </button>
          )}

          {/* La demostración solo se abre con su enlace y ya no tiene franja: esta es su salida. */}
          {enDemo && (
            <button
              type="button"
              onClick={() => cambiarDemo(false)}
              className="tap mx-auto block min-h-11 px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4"
            >
              Salir de la demostración
            </button>
          )}

          <div className="pt-2 text-center">
            <Logotipo conSimbolo className="text-xl text-brand" />
            <p className="mt-1 text-sm font-semibold text-muted-foreground">Comida buena, barata y sin desperdicio.</p>
          </div>
        </div>
      </div>

      {editando && <HojaDatos onCerrar={() => setEditando(false)} />}
      {cambiandoClave && <HojaClave onCerrar={() => setCambiandoClave(false)} />}
      {comoInstalar && <ComoInstalar onCerrar={() => setComoInstalar(false)} />}
      {borrando && <HojaBorrar onCerrar={() => setBorrando(false)} />}
    </div>
  )
}
