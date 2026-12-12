import { useState, type ReactNode } from 'react'
import { MapPin, MessageCircle, Plus } from 'lucide-react'
import * as api from '../services/api'
import type { Casera, DatosCasera } from '../types'
import { celularDe, enlaceWhatsApp } from '../lib/celular'
import { useEquipo } from '../lib/useEquipo'
import { useTitulo } from '../lib/useTitulo'
import { useStore } from '../store'
import Confirmar from '../components/Confirmar'
import Copiar from '../components/Copiar'
import PantallaEquipo from '../components/PantallaEquipo'
import { Button, EnlaceExterno, GhostButton } from '../components/ui'

/** Los dos números de un punto, pegados de Google Maps: "-17.7833, -63.1821". */
function puntoDe(texto: string): { lat: number; lng: number } | null {
  const m = /(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/.exec(texto)
  return m && { lat: Number(m[1]), lng: Number(m[2]) }
}

const CASILLERO = 'min-h-12 w-full rounded-2xl border border-border bg-surface px-4 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand'

function Campo({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-bold text-ink">{nombre}</span>
      {children}
    </label>
  )
}

function Formulario({
  inicial,
  onGuardar,
  onCerrar,
}: {
  inicial?: Casera
  onGuardar: (datos: DatosCasera) => Promise<boolean>
  onCerrar: () => void
}) {
  const { mostrarToast } = useStore()
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [tipo, setTipo] = useState(inicial?.tipo ?? '')
  const [direccion, setDireccion] = useState(inicial?.direccion ?? '')
  const [telefono, setTelefono] = useState(inicial?.telefono ?? '')
  const [ubicacion, setUbicacion] = useState(inicial ? `${inicial.lat}, ${inicial.lng}` : '')
  const [buscando, setBuscando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const punto = puntoDe(ubicacion)
  const listo = nombre.trim() && tipo.trim() && direccion.trim() && celularDe(telefono) && punto

  const usarMiUbicacion = () => {
    setBuscando(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBuscando(false)
        setUbicacion(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`)
        if (coords.accuracy > 60) mostrarToast(`Ubicación aproximada, a unos ${Math.round(coords.accuracy)} metros. Revísala en el mapa`)
      },
      () => {
        setBuscando(false)
        mostrarToast('No pudimos leer tu ubicación. Pégala desde Google Maps')
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!punto) return
    setEnviando(true)
    const bien = await onGuardar({ nombre, tipo, direccion, telefono, ...punto })
    setEnviando(false)
    if (bien) onCerrar()
  }

  return (
    <form onSubmit={guardar} className="space-y-4 rounded-3xl border border-brand/40 bg-card p-5 shadow-suave lg:max-w-xl">
      <h2 className="text-base font-extrabold text-ink">{inicial ? `Corregir: ${inicial.nombre}` : 'Nuevo negocio'}</h2>
      <Campo nombre="Nombre del negocio">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Ej. Pan de Doña Lidia" className={CASILLERO} />
      </Campo>
      <Campo nombre="Qué tipo de negocio es">
        <input value={tipo} onChange={(e) => setTipo(e.target.value)} maxLength={40} placeholder="Ej. Panadería, pollería, puesto de pan" className={CASILLERO} />
      </Campo>
      <Campo nombre="Dirección, para que el vecino la encuentre">
        <input value={direccion} onChange={(e) => setDireccion(e.target.value)} maxLength={120} placeholder="Ej. Av. Monseñor Rivero 245, o Mercado La Ramada, pasillo 3" className={CASILLERO} />
      </Campo>
      <Campo nombre="Su WhatsApp">
        <input value={telefono} onChange={(e) => setTelefono(e.target.value)} maxLength={30} inputMode="tel" placeholder="8 números" className={CASILLERO} />
      </Campo>

      <div className="space-y-2">
        <Campo nombre="Dónde queda en el mapa">
          <input value={ubicacion} onChange={(e) => setUbicacion(e.target.value)} placeholder="-17.7833, -63.1821" className={CASILLERO} />
        </Campo>
        <GhostButton full type="button" onClick={usarMiUbicacion} disabled={buscando}>
          <MapPin className="size-5" aria-hidden /> {buscando ? 'Buscando…' : 'Estoy en el negocio: usar mi ubicación'}
        </GhostButton>
        <p className="text-xs text-muted-foreground">
          Si no estás ahí: en Google Maps deja el dedo sobre el negocio, copia los dos números que salen arriba y pégalos.{' '}
          {punto && (
            <a
              href={`https://www.google.com/maps?q=${punto.lat},${punto.lng}`}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-brand underline underline-offset-2"
            >
              Ver este punto en el mapa
            </a>
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <GhostButton type="button" onClick={onCerrar} disabled={enviando}>
          Volver
        </GhostButton>
        <Button type="submit" disabled={!listo || enviando}>
          {enviando ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}

function Tarjeta({
  c,
  onCorregir,
  onCambiar,
}: {
  c: Casera
  onCorregir: () => void
  onCambiar: (cambios: { activo?: boolean; codigoNuevo?: true }, listo: string) => Promise<unknown>
}) {
  const [pregunta, setPregunta] = useState<'codigo' | 'pausa' | null>(null)
  const mensaje =
    `Hola, ${c.nombre}. Este es el código de tu negocio en Caserita: ${c.codigo}\n\n` +
    `Entra aquí y escríbelo. En tu celular se pide una sola vez:\n${window.location.origin}/vendedor`
  const accion = 'tap min-h-11 px-1 text-sm font-semibold text-brand-dark underline underline-offset-4'

  return (
    <li className={`space-y-4 rounded-3xl border border-border bg-card p-5 shadow-suave ${c.activo ? '' : 'opacity-75'}`}>
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-base font-extrabold text-ink">{c.nombre}</h3>
          {!c.activo && (
            <span className="shrink-0 rounded-full bg-ambar-soft px-2.5 py-1 text-xs font-bold text-ambar-ink">En pausa</span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {c.tipo} · {c.direccion}
        </p>
        <p className={`text-sm ${c.telefono ? 'text-muted-foreground' : 'font-bold text-ambar-ink'}`}>
          {c.telefono ? `WhatsApp ${c.telefono}` : 'Falta su WhatsApp: agrégalo en Corregir'}
        </p>
      </div>

      {pregunta === 'codigo' && (
        <Confirmar
          pregunta="¿Cambiar su código? El de ahora deja de servir y tendrá que entrar con el nuevo."
          si="Sí, cambiar"
          onSi={() => onCambiar({ codigoNuevo: true }, `Código nuevo para ${c.nombre}`)}
          onCerrar={() => setPregunta(null)}
        />
      )}
      {pregunta === 'pausa' && (
        <Confirmar
          pregunta="¿Poner en pausa? Su comida sale de la venta y no puede entrar a su panel. Los pedidos que ya tiene siguen en pie."
          si="Sí, pausar"
          onSi={() => onCambiar({ activo: false }, `${c.nombre} está en pausa`)}
          onCerrar={() => setPregunta(null)}
        />
      )}

      {c.activo && !pregunta && (
        <>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground">Código del negocio</p>
              <p className="font-mono text-2xl font-extrabold tracking-widest text-brand-dark">{c.codigo}</p>
            </div>
            <Copiar texto={c.codigo} que="el código" />
          </div>
          <EnlaceExterno href={enlaceWhatsApp(celularDe(c.telefono), mensaje)}>
            <MessageCircle className="size-5" aria-hidden /> Mandar por WhatsApp
          </EnlaceExterno>
        </>
      )}

      {!pregunta && (
        <div className="flex flex-wrap gap-x-4">
          <button type="button" onClick={onCorregir} className={accion}>
            Corregir
          </button>
          {c.activo ? (
            <>
              <button type="button" onClick={() => setPregunta('codigo')} className={accion}>
                Código nuevo
              </button>
              <button type="button" onClick={() => setPregunta('pausa')} className={accion}>
                Pausar
              </button>
            </>
          ) : (
            <button type="button" onClick={() => onCambiar({ activo: true }, `${c.nombre} ya puede vender`)} className={accion}>
              Volver a activar
            </button>
          )}
        </div>
      )}
    </li>
  )
}

/** Alta y cambios de las caseras. Solo para el equipo. */
export default function Caseras() {
  useTitulo('Negocios · Caserita', 'Agrega negocios, corrige sus datos y mándales su código.')
  const equipo = useEquipo(api.getCaseras)
  const { datos: caseras, hacer } = equipo
  /** El id de la que se está corrigiendo, o "nueva". */
  const [abierta, setAbierta] = useState<string | null>(null)
  const cerrar = () => setAbierta(null)
  /** La que se acaba de agregar va primero: todavía falta mandarle su código. */
  const [nueva, setNueva] = useState('')
  const enOrden = [...(caseras ?? [])].sort((a, b) => Number(b.id === nueva) - Number(a.id === nueva))

  return (
    <PantallaEquipo titulo="Negocios" ruta="/caseras" equipo={equipo}>
      {abierta === 'nueva' ? (
        <Formulario
          onGuardar={(datos) =>
            hacer(async (clave) => setNueva((await api.guardarCasera(clave, datos)).id), `Agregaste ${datos.nombre}. Mándale su código`)
          }
          onCerrar={cerrar}
        />
      ) : (
        <div className="lg:max-w-xs">
          <Button full onClick={() => setAbierta('nueva')}>
            <Plus className="size-5" aria-hidden /> Agregar un negocio
          </Button>
        </div>
      )}
      <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {enOrden.map((c) =>
          abierta === c.id ? (
            <li key={c.id}>
              <Formulario
                inicial={c}
                onGuardar={(datos) => hacer((clave) => api.guardarCasera(clave, datos, c.id), 'Datos corregidos')}
                onCerrar={cerrar}
              />
            </li>
          ) : (
            <Tarjeta
              key={c.id}
              c={c}
              onCorregir={() => setAbierta(c.id)}
              onCambiar={(cambios, listo) => hacer((clave) => api.cambiarCasera(clave, c.id, cambios), listo)}
            />
          ),
        )}
      </ul>
    </PantallaEquipo>
  )
}
