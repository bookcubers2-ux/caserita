import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, ChevronRight, Clock, MessageCircle, Pencil, Plus, Receipt, RotateCcw, Tag } from 'lucide-react'
import type { Publicacion } from '../../types'
import { WHATSAPP_CASERITA } from '../../data/contacto'
import { PLANTILLA_POR_CATEGORIA } from '../../data/seed'
import { ERROR_PRECIO, ERROR_PRECIO_NORMAL, precioNormalValido, precioValido } from '../../data/precios'
import { ErrorApi, getPublicacionesDeAntes } from '../../services/api'
import { useStore } from '../../store'
import { enlaceWhatsApp } from '../../lib/celular'
import { ERROR_HORARIO, horarioSugerido, leerHorario } from '../../lib/horarios'
import { useIr } from '../../lib/navegar'
import { plural } from '../../lib/texto'
import { useTitulo } from '../../lib/useTitulo'
import Foto from '../../components/Foto'
import Hoja from '../../components/Hoja'
import { Button, Enlace, EnlaceExterno, GhostButton, LinkButton, PrecioAntes, Skeleton } from '../../components/ui'
import { AvisoPaquete, CasilleroPrecio, Contador, ElegirHora, LoQueRecibes, type Horas } from './partes'

const fotoDe = (p: Publicacion) => p.imagen || PLANTILLA_POR_CATEGORIA[p.categoria].imagen
const nombreDe = (p: Publicacion) => p.titulo || PLANTILLA_POR_CATEGORIA[p.categoria].titulo

/** Cuánto se espera antes de mandar los toques de más y menos: cinco toques seguidos son un solo envío. */
const ESPERA_MS = 600

/** Cuántos quedan, con menos y más. El número cambia al toque; al servidor va la suma de los toques. */
function Quedan({ p }: { p: Publicacion }) {
  const { cambiarPublicacion } = useStore()
  const [pendiente, setPendiente] = useState(0)
  const porMandar = useRef(0)
  const reloj = useRef<number | undefined>(undefined)

  const mandar = useCallback(async () => {
    window.clearTimeout(reloj.current)
    const sumar = porMandar.current
    if (!sumar) return
    porMandar.current = 0
    // Si falla, la tienda ya avisó por qué: se vuelve al número de verdad.
    await cambiarPublicacion(p.id, { sumar }).catch(() => undefined)
    setPendiente((x) => x - sumar)
  }, [cambiarPublicacion, p.id])

  // Si cambia de pantalla antes de que se mande, se manda igual.
  useEffect(() => () => void mandar(), [mandar])

  const sumar = (n: number) => {
    porMandar.current += n
    setPendiente((x) => x + n)
    window.clearTimeout(reloj.current)
    reloj.current = window.setTimeout(() => void mandar(), ESPERA_MS)
  }

  // Si no vendió ninguno, el último no se resta: para dejar de venderlo está el interruptor.
  return <Contador valor={p.disponibles + pendiente} onSumar={sumar} minimo={p.cantidad > p.disponibles ? 0 : 1} etiqueta={`Cuántos quedan de ${nombreDe(p)}`} />
}

/** El interruptor de "a la venta", como en las apps de pedidos. */
function Interruptor({ p }: { p: Publicacion }) {
  const { cambiarPublicacion, mostrarToast } = useStore()
  const [enviando, setEnviando] = useState(false)
  const prendido = p.estado !== 'quitada'

  const cambiar = async () => {
    setEnviando(true)
    try {
      await cambiarPublicacion(p.id, { aLaVenta: !prendido })
      mostrarToast(!prendido ? 'De nuevo a la venta' : p.vendidas ? 'En pausa. Los pedidos que ya te hicieron siguen en pie' : 'En pausa')
    } catch {
      // La tienda ya avisó por qué no se pudo.
    }
    setEnviando(false)
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={prendido}
      aria-label={`${nombreDe(p)}, a la venta`}
      disabled={enviando}
      onClick={() => void cambiar()}
      className="tap -m-2 flex shrink-0 rounded-full p-2 disabled:opacity-60"
    >
      <span className={`flex h-8 w-14 items-center rounded-full p-1 transition-colors ${prendido ? 'bg-brand' : 'bg-muted-foreground/40'}`}>
        <span className={`size-6 rounded-full bg-card shadow-suave transition-transform ${prendido ? 'translate-x-6' : ''}`} />
      </span>
    </button>
  )
}

function Producto({ p, onEditar }: { p: Publicacion; onEditar: () => void }) {
  const enPausa = p.estado === 'quitada'
  const agotado = p.estado === 'agotada'
  return (
    <li className="min-w-0 rounded-3xl border border-border bg-card p-4 shadow-suave">
      <div className="flex items-start gap-3">
        <Foto src={fotoDe(p)} alt="" className={`size-20 shrink-0 rounded-2xl object-cover ${enPausa ? 'opacity-50 grayscale' : ''}`} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink">{nombreDe(p)}</h3>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
            <span className="text-lg font-extrabold text-brand">Bs {p.precio}</span>
            <PrecioAntes bolsa={{ precioViejo: p.precioNormal ?? p.precio, precioNuevo: p.precio }} className="text-sm" />
          </p>
          <p className="flex items-center gap-1 text-sm font-semibold text-ink">
            <Clock className="size-4 shrink-0" aria-hidden /> Hasta las {p.horario.split('-')[1]}
          </p>
          <button
            type="button"
            onClick={onEditar}
            className="tap -ml-1 mt-1 inline-flex min-h-10 items-center gap-1.5 rounded-full px-1 text-sm font-bold text-brand-dark underline underline-offset-4"
          >
            <Pencil className="size-4" aria-hidden /> Cambiar precio u hora
          </button>
        </div>
        <Interruptor p={p} />
      </div>
      <div className="mt-3 flex min-h-14 items-center justify-between gap-3 border-t border-border pt-3">
        {enPausa ? (
          <p className="text-sm font-semibold text-muted-foreground">En pausa: nadie lo ve en la tienda</p>
        ) : (
          <>
            <div>
              <p className={`text-base font-bold ${agotado ? 'text-ambar-ink' : 'text-ink'}`}>{agotado ? 'Se agotó' : 'Te quedan'}</p>
              <p className="text-sm text-muted-foreground">{p.vendidas ? plural(p.vendidas, 'reservado', 'reservados') : 'Sin reservas aún'}</p>
            </div>
            <Quedan p={p} />
          </>
        )}
      </div>
    </li>
  )
}

const horasDe = (horario: string): Horas => {
  const [inicio, fin] = horario.split('-')
  return { inicio, fin }
}

/** Corregir el precio o la hora de algo que ya está a la venta. Los pedidos hechos guardan su precio. */
function EditarProducto({ p, conPedidos, onCerrar }: { p: Publicacion; conPedidos: boolean; onCerrar: () => void }) {
  const { cambiarPublicacion, mostrarToast } = useStore()
  const [antes, setAntes] = useState(p.precioNormal ? String(p.precioNormal) : '')
  const [hoy, setHoy] = useState(String(p.precio))
  const [horas, setHoras] = useState(() => horasDe(p.horario))
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const precio = Number(hoy)
  const precioNormal = antes ? Number(antes) : undefined
  const horario = `${horas.inicio}-${horas.fin}`
  const cambiaHora = horario !== p.horario

  const queFalta = () => {
    if (!precioValido(precio)) return `${ERROR_PRECIO}.`
    if (precioNormal !== undefined && !precioNormalValido(precioNormal, precio)) return `${ERROR_PRECIO_NORMAL}.`
    return !cambiaHora || leerHorario(horario) ? '' : `${ERROR_HORARIO}.`
  }

  const guardar = async (cerrar: () => void) => {
    const falta = queFalta()
    setError(falta)
    if (falta) return
    setEnviando(true)
    try {
      await cambiarPublicacion(p.id, { precio, precioNormal: precioNormal ?? null, horario: cambiaHora ? horario : undefined })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo guardar. Inténtalo de nuevo.')
      setEnviando(false)
      return
    }
    mostrarToast('Cambios guardados')
    cerrar()
  }

  return (
    <Hoja titulo="Cambiar precio u hora" onCerrar={onCerrar}>
      {(cerrar) => (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Foto src={fotoDe(p)} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
            <p className="min-w-0 flex-1 text-base font-bold text-ink">{nombreDe(p)}</p>
          </div>
          <div className="space-y-2">
            <p className="text-base font-bold text-ink">
              Precio normal <span className="font-normal text-muted-foreground">(sale tachado; puedes dejarlo vacío)</span>
            </p>
            <CasilleroPrecio etiqueta="Precio normal" valor={antes} onCambiar={setAntes} ejemplo="40" />
          </div>
          <div className="space-y-2">
            <p className="text-base font-bold text-ink">Precio de hoy</p>
            <CasilleroPrecio etiqueta="Precio de hoy" valor={hoy} onCambiar={setHoy} ejemplo="20" destacado />
            <AvisoPaquete precio={precio} />
            {p.vendidas > 0 && <p className="text-sm text-muted-foreground">Los pedidos que ya te hicieron se quedan con su precio.</p>}
          </div>
          <div className="space-y-3">
            <p className="text-base font-bold text-ink">¿Hasta qué hora lo recogen?</p>
            {conPedidos ? (
              <p className="rounded-2xl bg-surface p-4 text-sm text-muted-foreground">
                Ya tienes pedidos por entregar con esta hora, así que queda hasta las <b className="text-ink">{horas.fin}</b>. Así no confundes a tus clientes.
              </p>
            ) : (
              <ElegirHora horas={horas} onCambiar={setHoras} />
            )}
          </div>
          {error && (
            <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-center text-sm font-bold text-ambar-ink">
              {error}
            </p>
          )}
          <Button full disabled={enviando} onClick={() => void guardar(cerrar)} className="min-h-14 text-lg">
            {enviando ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </div>
      )}
    </Hoja>
  )
}

/** Vender otra vez algo que ya publicó: solo se pregunta lo que cambia de un día a otro. */
function VolverAVender({ p, onCerrar }: { p: Publicacion; onCerrar: () => void }) {
  const ir = useIr()
  const { publicar, mostrarToast } = useStore()
  const [cantidad, setCantidad] = useState(p.cantidad)
  const [hoy, setHoy] = useState(String(p.precio))
  const [horas, setHoras] = useState(() => horarioSugerido())
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const precio = Number(hoy)
  const horario = `${horas.inicio}-${horas.fin}`

  const queFalta = () => {
    if (!precioValido(precio)) return `${ERROR_PRECIO}.`
    if (p.precioNormal !== undefined && !precioNormalValido(p.precioNormal, precio)) return `${ERROR_PRECIO_NORMAL}.`
    return leerHorario(horario) ? '' : `${ERROR_HORARIO}.`
  }

  const vender = async (cerrar: () => void) => {
    const falta = queFalta()
    setError(falta)
    if (falta) return
    setEnviando(true)
    try {
      const { categoria, precioNormal, titulo, descripcion } = p
      await publicar({ categoria, cantidad, precio, precioNormal, horario, titulo, descripcion, imagen: fotoDe(p) })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo publicar. Inténtalo de nuevo.')
      setEnviando(false)
      return
    }
    mostrarToast(`${nombreDe(p)} ya está a la venta`)
    cerrar()
  }

  return (
    <Hoja titulo="Volver a vender" onCerrar={onCerrar}>
      {(cerrar) => (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Foto src={fotoDe(p)} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-ink">{nombreDe(p)}</p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{p.descripcion}</p>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-base font-bold text-ink">¿Cuántos tienes hoy?</p>
            <Contador valor={cantidad} onSumar={(n) => setCantidad((c) => c + n)} etiqueta="Cuántos tienes hoy" grande />
          </div>
          <div className="space-y-2">
            <p className="text-base font-bold text-ink">
              Precio de hoy {p.precioNormal && <span className="font-normal text-muted-foreground">(normal: Bs {p.precioNormal})</span>}
            </p>
            <CasilleroPrecio etiqueta="Precio de hoy" valor={hoy} onCambiar={setHoy} ejemplo="20" destacado />
            <AvisoPaquete precio={precio} />
          </div>
          <div className="space-y-3">
            <p className="text-base font-bold text-ink">¿Hasta qué hora lo recogen?</p>
            <ElegirHora horas={horas} onCambiar={setHoras} />
          </div>
          <LoQueRecibes precio={precio} cantidad={cantidad} />
          {error && (
            <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-center text-sm font-bold text-ambar-ink">
              {error}
            </p>
          )}
          <div className="space-y-2">
            <Button full disabled={enviando} onClick={() => void vender(cerrar)} className="min-h-14 text-lg">
              {enviando ? 'Publicando…' : 'Poner a la venta'}
            </Button>
            <GhostButton
              full
              disabled={enviando}
              onClick={() => ir('/vendedor/nuevo', { state: { de: { ...p, imagen: fotoDe(p), cantidad, precio: precioValido(precio) ? precio : p.precio } } })}
            >
              Cambiar la foto o el nombre
            </GhostButton>
          </div>
        </div>
      )}
    </Hoja>
  )
}

const PRIMEROS_PASOS = [
  { Icono: Camera, texto: 'Sácale una foto' },
  { Icono: Tag, texto: 'Ponle precio' },
  { Icono: Receipt, texto: 'Recibe pedidos' },
]

/** La pantalla principal del negocio: qué tiene a la venta, cuántos le quedan y el botón para agregar. */
export default function Productos() {
  const { sesion, publicaciones, pedidosVendedor, panelListo } = useStore()
  const [deAntes, setDeAntes] = useState<Publicacion[]>([])
  const [repetir, setRepetir] = useState<Publicacion | null>(null)
  const [editando, setEditando] = useState<Publicacion | null>(null)

  useTitulo('Mis productos · Caserita para negocios', 'Lo que tienes a la venta hoy: agrega un producto, cambia cuántos te quedan o ponlo en pausa.')

  useEffect(() => {
    let vivo = true
    getPublicacionesDeAntes().then(
      (p) => vivo && setDeAntes(p),
      () => undefined, // es solo un atajo: sin él se agrega el producto de nuevo
    )
    return () => {
      vivo = false
    }
  }, [])

  const deHoy = publicaciones.filter((p) => p.estado !== 'cerrada')
  const porEntregar = pedidosVendedor.filter((r) => r.estado === 'activa').length

  // Lo que ya cerró hoy y lo de otros días, una vez cada uno y sin lo que ya está a la venta.
  const vistos = new Set(deHoy.map((p) => nombreDe(p).toLowerCase()))
  const paraRepetir = [...publicaciones.filter((p) => p.estado === 'cerrada'), ...deAntes].filter((p) => {
    const nombre = nombreDe(p).toLowerCase()
    return !vistos.has(nombre) && vistos.add(nombre)
  })

  return (
    <div className="pagina space-y-7 pb-10 pt-5">
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
        <div>
          <h1 className="text-2xl font-extrabold leading-tight text-ink lg:text-3xl">{sesion?.vendedor.nombre}</h1>
          <p className="mt-1 text-base text-muted-foreground">¿Qué te sobró hoy? Ponlo a la venta en un minuto.</p>
        </div>
        <div className="mt-4 lg:mt-0 lg:w-72">
          <LinkButton to="/vendedor/nuevo" variant="brand">
            <Plus className="size-6" strokeWidth={3} aria-hidden /> Agregar producto
          </LinkButton>
        </div>
      </div>

      {porEntregar > 0 && (
        <Enlace to="/vendedor/pedidos" className="tap flex items-center gap-3 rounded-2xl bg-ambar-soft p-4 text-ambar-ink lg:max-w-xl">
          <Receipt className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-base font-bold">Tienes {plural(porEntregar, 'pedido', 'pedidos')} por entregar</span>
          <ChevronRight className="size-5 shrink-0" aria-hidden />
        </Enlace>
      )}

      {!panelListo && <Skeleton className="h-40 rounded-3xl lg:max-w-xl" />}

      {panelListo && deHoy.length === 0 && (
        <section className="rounded-3xl bg-brand-soft p-6">
          <h2 className="text-center text-lg font-extrabold text-brand-dark">Hoy todavía no tienes nada a la venta</h2>
          <ol className="mt-5 grid grid-cols-3 gap-2 lg:mx-auto lg:max-w-lg">
            {PRIMEROS_PASOS.map(({ Icono, texto }, i) => (
              <li key={texto} className="flex flex-col items-center gap-2 text-center text-sm font-semibold text-brand-dark">
                <span className="grid size-14 place-items-center rounded-full bg-card">
                  <Icono className="size-6" aria-hidden />
                </span>
                <span>
                  {i + 1}. {texto}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {deHoy.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-ink">Hoy a la venta</h2>
          <ul className="rejilla !gap-3 [--tarjeta:26rem]">
            {deHoy.map((p) => (
              <Producto key={p.id} p={p} onEditar={() => setEditando(p)} />
            ))}
          </ul>
        </section>
      )}

      {panelListo && paraRepetir.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Volver a vender</h2>
            <p className="text-sm text-muted-foreground">Ya están guardados: solo dices cuántos tienes hoy.</p>
          </div>
          <ul className="divide-y divide-border rounded-3xl border border-border bg-card px-4 shadow-suave lg:grid lg:grid-cols-2 lg:gap-x-10 lg:divide-y-0 2xl:grid-cols-3">
            {paraRepetir.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <Foto src={fotoDe(p)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-base font-bold leading-snug text-ink">{nombreDe(p)}</p>
                  <p className="text-sm text-muted-foreground">Bs {p.precio}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRepetir(p)}
                  aria-label={`Vender hoy: ${nombreDe(p)}`}
                  className="tap flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-soft px-4 text-sm font-bold text-brand-dark active:scale-95"
                >
                  <RotateCcw className="size-4" aria-hidden /> Vender hoy
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {WHATSAPP_CASERITA && sesion && (
        <div className="lg:max-w-md">
          <EnlaceExterno href={enlaceWhatsApp(WHATSAPP_CASERITA, `Hola, soy de ${sesion.vendedor.nombre} y quiero publicar un producto. ¿Me ayudan?`)}>
            <MessageCircle className="size-5" aria-hidden /> Prefiero que lo publiquen ustedes
          </EnlaceExterno>
        </div>
      )}

      {repetir && <VolverAVender key={repetir.id} p={repetir} onCerrar={() => setRepetir(null)} />}
      {editando && (
        <EditarProducto
          key={editando.id}
          p={editando}
          conPedidos={pedidosVendedor.some((r) => r.bolsaId === editando.id && r.estado === 'activa')}
          onCerrar={() => setEditando(null)}
        />
      )}
    </div>
  )
}
