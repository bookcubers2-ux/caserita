import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Camera, Check, Plus, X } from 'lucide-react'
import type { Categoria, Publicacion } from '../../types'
import { CATEGORIA, CATEGORIAS, esFotoDeReferencia, FOTOS_DISPONIBLES } from '../../data/seed'
import { ERROR_PRECIO, ERROR_PRECIO_NORMAL, PRECIO_MAX, PRECIO_MIN, precioNormalValido, precioValido } from '../../data/precios'
import { ErrorApi } from '../../services/api'
import { useStore } from '../../store'
import { borrar, guardar, leer } from '../../lib/almacen'
import { ERROR_HORARIO, horarioSugerido, leerHorario } from '../../lib/horarios'
import { comprimirImagen } from '../../lib/imagen'
import { useIr } from '../../lib/navegar'
import { useTitulo } from '../../lib/useTitulo'
import Foto from '../../components/Foto'
import { Button, Chip, Descuento, GhostButton, PrecioAntes } from '../../components/ui'
import { AvisoPaquete, CasilleroPrecio, Contador, ElegirHora, LoQueRecibes } from './partes'

const PASOS = ['Foto', 'Qué es', 'Precio', 'Cuántos', 'Revisar']

/** Frases que se repiten en casi todas las descripciones: se tocan en vez de escribirse. */
const FRASES = ['Una porción', 'Dos porciones', 'Hecho hoy', 'Para llevar', 'Para compartir']

/** Cuánto bajar el precio, con su nombre. La mitad es lo que se propone. */
const REBAJAS = [
  { nombre: '30 % menos', parte: 0.7 },
  { nombre: '40 % menos', parte: 0.6 },
  { nombre: 'La mitad', parte: 0.5 },
]

const rebajado = (normal: number, parte: number) => Math.min(PRECIO_MAX, Math.max(PRECIO_MIN, Math.round(normal * parte)))

const CASILLERO =
  'mt-2 w-full rounded-2xl border-2 border-border bg-card px-4 py-3.5 text-base text-ink placeholder:text-muted-foreground/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25'

/**
 * Lo que va llenando. En un celular con poca memoria, abrir la cámara cierra la app: al volver,
 * sigue todo ahí. Dura unas horas, porque lo que se vende es de hoy.
 */
const CLAVE_BORRADOR = 'borrador-producto'
const BORRADOR_MS = 3 * 3_600_000
interface Borrador {
  imagen: string
  categoria: Categoria | null
  titulo: string
  descripcion: string
  antes: string
  hoy: string
  tocoHoy: boolean
  cantidad: number
  cuando: number
}
function borrador(): Borrador | null {
  const b = leer<Borrador | null>(CLAVE_BORRADOR, null)
  return b && Date.now() - b.cuando < BORRADOR_MS ? b : null
}

/** Dos toques seguidos en «Siguiente» no pueden publicar sin que alcance a ver cómo queda. */
const RESPIRO_MS = 700

/**
 * Agregar un producto, una pregunta por pantalla. El paso va en la dirección, para que el botón
 * atrás del celular vuelva a la pregunta anterior y no pierda lo que ya escribió.
 */
export default function Nuevo() {
  const ir = useIr()
  const navigate = useNavigate()
  const { publicar, sesion } = useStore()
  const [parametros] = useSearchParams()
  /** Algo que ya vendió y quiere cambiar antes de volver a venderlo. */
  const de = (useLocation().state as { de?: Publicacion } | null)?.de

  useTitulo('Agregar producto · Caserita para negocios', 'Foto, nombre, precio y cuántos te quedan: tu comida a la venta en un minuto.')

  const [previo] = useState(() => (de ? null : borrador()))
  const [imagen, setImagen] = useState(de?.imagen ?? previo?.imagen ?? '')
  const [categoria, setCategoria] = useState<Categoria | null>(de?.categoria ?? previo?.categoria ?? null)
  const [titulo, setTitulo] = useState(de?.titulo ?? previo?.titulo ?? '')
  const [descripcion, setDescripcion] = useState(de?.descripcion ?? previo?.descripcion ?? '')
  const [antes, setAntes] = useState(de?.precioNormal ? String(de.precioNormal) : (previo?.antes ?? ''))
  const [hoy, setHoy] = useState(de ? String(de.precio) : (previo?.hoy ?? ''))
  /** Mientras no toque el precio de hoy, se le propone la mitad del normal. */
  const [tocoHoy, setTocoHoy] = useState(Boolean(de) || Boolean(previo?.tocoHoy))
  const [cantidad, setCantidad] = useState(de?.cantidad ?? previo?.cantidad ?? 5)
  const [horas, setHoras] = useState(() => horarioSugerido())
  /** El aviso es de un paso: al pasar a otro deja de verse. */
  const [aviso, setAviso] = useState<{ paso: number; texto: string } | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [publicado, setPublicado] = useState(false)
  const pregunta = useRef<HTMLHeadingElement>(null)

  const precio = Number(hoy)
  const precioNormal = antes ? Number(antes) : undefined
  const precios = { precioViejo: Math.max(precioNormal ?? 0, precio), precioNuevo: precio }
  const horario = `${horas.inicio}-${horas.fin}`

  const faltaNombre = () => {
    if (!titulo.trim()) return 'Escribe cómo se llama.'
    if (!categoria) return 'Toca qué tipo de comida es.'
    return descripcion.trim() ? '' : 'Cuenta en una línea qué trae.'
  }
  const faltaPrecio = () => {
    if (!precioValido(precio)) return `${ERROR_PRECIO}.`
    return precioNormal !== undefined && !precioNormalValido(precioNormal, precio) ? `${ERROR_PRECIO_NORMAL}.` : ''
  }
  /** Qué falta en cada paso. Vacío = está bien. */
  const falta = [
    imagen ? '' : 'Saca una foto o elige una de las de abajo.',
    faltaNombre(),
    faltaPrecio(),
    leerHorario(horario) ? '' : `${ERROR_HORARIO}.`,
  ]

  // Si abre un paso adelantado (por ejemplo, recargó la página), vuelve al primero que le falte.
  const primeroQueFalta = falta.findIndex(Boolean) + 1 || PASOS.length
  const paso = Math.min(Math.max(1, Number(parametros.get('paso')) || 1), primeroQueFalta)
  const error = aviso?.paso === paso ? aviso.texto : ''
  const avisar = (texto: string) => setAviso(texto ? { paso, texto } : null)

  const llegoAlPaso = useRef(0)
  useEffect(() => {
    llegoAlPaso.current = Date.now()
    pregunta.current?.focus({ preventScroll: true })
  }, [paso])

  useEffect(() => {
    if (publicado || !(imagen || titulo || descripcion || antes || hoy)) return
    guardar(CLAVE_BORRADOR, { imagen, categoria, titulo, descripcion, antes, hoy, tocoHoy, cantidad, cuando: Date.now() } satisfies Borrador)
  }, [publicado, imagen, categoria, titulo, descripcion, antes, hoy, tocoHoy, cantidad])

  /** Cierra y vuelve a donde estaba, sin dejar los pasos en el historial. */
  const salir = () => {
    borrar(CLAVE_BORRADOR)
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx >= paso) navigate(-paso)
    else ir('/vendedor', { replace: true })
  }

  const atras = () => (paso === 1 ? salir() : navigate(-1))

  /** La foto sale del celular: se achica aquí para que suba rápido aunque la señal sea mala. */
  const elegirFoto = async (archivo: File | undefined) => {
    if (!archivo) return
    setLeyendo(true)
    try {
      setImagen(await comprimirImagen(archivo, 800, 0.72))
      avisar('')
    } catch {
      avisar('No pudimos leer esa foto. Prueba con otra.')
    }
    setLeyendo(false)
  }

  /** Una foto de la app ya dice qué es: se adelantan el nombre y el tipo, y se pueden cambiar. */
  const elegirDeLaApp = (f: (typeof FOTOS_DISPONIBLES)[number]) => {
    const nombreDeOtraFoto = FOTOS_DISPONIBLES.some((x) => x.etiqueta === titulo)
    setImagen(f.src)
    setCategoria(f.categoria)
    if (!titulo.trim() || nombreDeOtraFoto) setTitulo(f.etiqueta)
    avisar('')
  }

  const cambiarNormal = (valor: string) => {
    setAntes(valor)
    if (!tocoHoy) setHoy(Number(valor) > PRECIO_MIN ? String(rebajado(Number(valor), 0.5)) : '')
  }
  const cambiarHoy = (valor: string) => {
    setTocoHoy(true)
    setHoy(valor)
  }

  const agregarFrase = (frase: string) =>
    setDescripcion((d) => {
      const limpia = d.trim().replace(/[.,]$/, '')
      return (limpia ? `${limpia}. ${frase}` : frase).slice(0, 240)
    })

  const ponerALaVenta = async () => {
    if (!categoria) return
    setEnviando(true)
    try {
      await publicar({ categoria, cantidad, precio, precioNormal, horario, titulo: titulo.trim(), descripcion: descripcion.trim(), imagen })
      setPublicado(true)
      borrar(CLAVE_BORRADOR)
    } catch (e) {
      avisar(e instanceof ErrorApi ? e.message : 'No se pudo publicar. Inténtalo de nuevo.')
    }
    setEnviando(false)
  }

  const seguir = () => {
    if (paso === PASOS.length) {
      if (Date.now() - llegoAlPaso.current > RESPIRO_MS) void ponerALaVenta()
      return
    }
    const que = falta[paso - 1]
    avisar(que)
    if (!que) ir({ search: `?paso=${paso + 1}` })
  }

  const agregarOtro = () => {
    setPublicado(false)
    setImagen('')
    setCategoria(null)
    setTitulo('')
    setDescripcion('')
    setAntes('')
    setHoy('')
    setTocoHoy(false)
    setCantidad(5)
    ir('/vendedor/nuevo', { replace: true })
  }

  if (publicado) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-var(--franja,0px))] max-w-lg flex-col items-center justify-center gap-6 px-6 py-10 text-center">
        <span className="grid size-24 animate-pop place-items-center rounded-full bg-brand text-primary-foreground">
          <Check className="size-12" strokeWidth={3} aria-hidden />
        </span>
        <div role="status">
          <h1 className="text-3xl font-extrabold text-ink">¡Ya está a la venta!</h1>
          <p className="mt-2 text-lg text-muted-foreground">
            {titulo.trim()} · Bs {precio}
          </p>
        </div>
        <div className="w-full space-y-3">
          <Button full onClick={() => ir('/vendedor', { replace: true })}>
            Ver mis productos
          </Button>
          <GhostButton full onClick={agregarOtro}>
            <Plus className="size-5" aria-hidden /> Agregar otro
          </GhostButton>
        </div>
      </main>
    )
  }

  const titular = (texto: string, ayuda?: string) => (
    <div>
      <h1 ref={pregunta} tabIndex={-1} className="text-2xl font-extrabold leading-tight text-ink outline-none">
        {texto}
      </h1>
      {ayuda && <p className="mt-1 text-base text-muted-foreground">{ayuda}</p>}
    </div>
  )

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        seguir()
      }}
      className="mx-auto flex min-h-[calc(100dvh-var(--franja,0px))] max-w-lg flex-col"
    >
      <header className="sticky top-[var(--franja,0px)] z-30 bg-background px-4 pb-3 pt-2">
        <div className="flex h-12 items-center">
          <button type="button" onClick={atras} aria-label="Atrás" className="tap -ml-2 grid size-11 place-items-center rounded-full text-ink hover:bg-surface">
            <ArrowLeft className="size-6" aria-hidden />
          </button>
          <p className="flex-1 text-center text-sm font-bold text-muted-foreground">
            Paso {paso} de {PASOS.length} · <span className="text-brand-dark">{PASOS[paso - 1]}</span>
          </p>
          <button type="button" onClick={salir} aria-label="Salir sin publicar" className="tap -mr-2 grid size-11 place-items-center rounded-full text-ink hover:bg-surface">
            <X className="size-6" aria-hidden />
          </button>
        </div>
        <div className="mt-1 flex gap-1.5" aria-hidden>
          {PASOS.map((nombre, i) => (
            <span key={nombre} className={`h-1.5 flex-1 rounded-full transition-colors ${i < paso ? 'bg-brand' : 'bg-border'}`} />
          ))}
        </div>
      </header>

      <main className="flex-1 space-y-6 px-4 pb-8 pt-3">
        {paso === 1 && (
          <>
            {titular('Muestra tu comida')}
            <label className="tap relative block cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed border-brand/50 bg-brand-soft focus-within:ring-4 focus-within:ring-brand/30">
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => void elegirFoto(e.target.files?.[0])} />
              {imagen ? (
                <>
                  <Foto src={imagen} alt="La foto elegida" className="aspect-[4/3] w-full object-cover" />
                  <span className="absolute bottom-3 right-3 flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm font-bold text-ink shadow-suave">
                    <Camera className="size-5" aria-hidden /> {esFotoDeReferencia(imagen) ? 'Usar mi foto' : 'Cambiar foto'}
                  </span>
                </>
              ) : (
                <span className="flex aspect-[16/10] flex-col items-center justify-center gap-3 text-brand-dark">
                  <span className="grid size-20 place-items-center rounded-full bg-brand text-primary-foreground">
                    <Camera className="size-9" aria-hidden />
                  </span>
                  <span className="text-lg font-extrabold">{leyendo ? 'Cargando tu foto…' : 'Sacar o subir una foto'}</span>
                </span>
              )}
            </label>
            <section className="space-y-3">
              <h2 className="text-base font-bold text-ink">¿No tienes foto? Usa una de estas</h2>
              <div className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4">
                {FOTOS_DISPONIBLES.map((f) => (
                  <button key={f.src} type="button" aria-pressed={imagen === f.src} onClick={() => elegirDeLaApp(f)} className="tap flex flex-col">
                    <Foto src={f.src} alt="" mini className={`aspect-square w-full rounded-2xl object-cover ${imagen === f.src ? 'ring-4 ring-brand' : ''}`} />
                    <span className={`mt-1.5 w-full text-center text-xs ${imagen === f.src ? 'font-bold text-brand-dark' : 'font-semibold text-ink'}`}>{f.etiqueta}</span>
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">Salen como «Foto de referencia».</p>
            </section>
          </>
        )}

        {paso === 2 && (
          <>
            {titular('¿Qué es?')}
            <label className="block">
              <span className="text-base font-bold text-ink">Nombre</span>
              <input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value.slice(0, 80))}
                enterKeyHint="next"
                autoComplete="off"
                placeholder="Ej. Pizza margarita mediana"
                className={`${CASILLERO} font-bold placeholder:font-normal`}
              />
            </label>
            <fieldset>
              <legend className="text-base font-bold text-ink">Tipo de comida</legend>
              <div className="mt-3 grid grid-cols-4 gap-x-1 gap-y-3">
                {CATEGORIAS.map((c) => (
                  <button key={c} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)} className="tap flex flex-col items-center gap-1.5">
                    <Foto
                      src={CATEGORIA[c].foto}
                      alt=""
                      mini
                      className={`size-14 rounded-full object-cover ${categoria === c ? 'ring-4 ring-brand ring-offset-2 ring-offset-background' : ''}`}
                    />
                    <span className={`text-xs ${categoria === c ? 'font-extrabold text-brand-dark' : 'font-semibold text-ink'}`}>{CATEGORIA[c].nombre}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label className="block">
                <span className="text-base font-bold text-ink">Qué trae</span>
                <textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value.slice(0, 240))}
                  rows={2}
                  placeholder="Ej. Tomate, mozzarella y albahaca"
                  className={`${CASILLERO} resize-none`}
                />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {FRASES.filter((f) => !descripcion.toLowerCase().includes(f.toLowerCase())).map((f) => (
                  <Chip key={f} onClick={() => agregarFrase(f)}>
                    <Plus className="size-4" aria-hidden /> {f}
                  </Chip>
                ))}
              </div>
            </div>
          </>
        )}

        {paso === 3 && (
          <>
            {titular('¿A cuánto lo vendes?')}
            <div className="space-y-2">
              <p className="text-base font-bold text-ink">
                Precio normal <span className="font-normal text-muted-foreground">(opcional)</span>
              </p>
              <CasilleroPrecio etiqueta="Precio normal" valor={antes} onCambiar={cambiarNormal} ejemplo="40" />
            </div>
            <div className="space-y-3">
              <p className="text-base font-bold text-ink">Precio de hoy</p>
              <CasilleroPrecio etiqueta="Precio de hoy" valor={hoy} onCambiar={cambiarHoy} ejemplo="20" destacado />
              <AvisoPaquete precio={precio} />
              {precioNormal !== undefined && precioNormal > PRECIO_MIN && (
                <div className="flex flex-wrap gap-2">
                  {REBAJAS.map(({ nombre, parte }) => {
                    const queda = rebajado(precioNormal, parte)
                    // Cerca del mínimo o del tope ese porcentaje no se cumple: no se ofrece.
                    if (queda !== Math.round(precioNormal * parte)) return null
                    return (
                      <Chip key={nombre} activo={precio === queda} onClick={() => cambiarHoy(String(queda))}>
                        {nombre}
                      </Chip>
                    )
                  })}
                </div>
              )}
            </div>
            <LoQueRecibes precio={precio} />
          </>
        )}

        {paso === 4 && (
          <>
            {titular('¿Cuántos tienes?')}
            <Contador valor={cantidad} onSumar={(n) => setCantidad((c) => c + n)} etiqueta="Cuántos tienes" grande />
            <div className="flex flex-wrap justify-center gap-2">
              {[5, 10, 20].map((n) => (
                <Chip key={n} activo={cantidad === n} onClick={() => setCantidad(n)}>
                  {n}
                </Chip>
              ))}
            </div>
            <section className="space-y-3 border-t border-border pt-6">
              <h2 className="text-2xl font-extrabold leading-tight text-ink">¿Hasta qué hora lo recogen?</h2>
              <ElegirHora horas={horas} onCambiar={setHoras} />
              <p className="text-sm text-muted-foreground">A esa hora sale de la venta solo.</p>
            </section>
          </>
        )}

        {paso === 5 && (
          <>
            {titular('Así lo verán tus clientes')}
            <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-suave">
              <div className="relative">
                <Foto src={imagen} alt="" className="aspect-[16/10] w-full object-cover" />
                <Descuento bolsa={precios} className="absolute left-3 top-3" />
                <span className="absolute bottom-3 left-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-ink">
                  {cantidad === 1 ? '1 disponible' : `${cantidad} disponibles`}
                </span>
              </div>
              <div className="space-y-1 p-4">
                <h2 className="text-lg font-bold text-ink">{titulo.trim()}</h2>
                <p className="text-sm text-muted-foreground">{sesion?.vendedor.nombre}</p>
                <p className="text-sm text-muted-foreground">{descripcion.trim()}</p>
                <p className="text-sm text-muted-foreground">
                  Recoge hoy {horas.inicio}–{horas.fin}
                </p>
                <p className="flex items-baseline gap-2 pt-1">
                  <span className="text-2xl font-extrabold text-brand">Bs {precio}</span>
                  <PrecioAntes bolsa={precios} className="text-sm" />
                </p>
              </div>
            </article>
            <LoQueRecibes precio={precio} cantidad={cantidad} />
          </>
        )}
      </main>

      <footer className="sticky bottom-0 z-30 space-y-3 bg-background px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-barra">
        {error && (
          <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-center text-sm font-bold text-ambar-ink">
            {error}
          </p>
        )}
        <Button full type="submit" disabled={enviando || leyendo} className="min-h-14 text-lg">
          {paso < PASOS.length ? 'Siguiente' : enviando ? 'Publicando…' : 'Poner a la venta'}
        </Button>
      </footer>
    </form>
  )
}
