import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Receipt } from 'lucide-react'
import type { Categoria, Publicacion } from '../types'
import { WHATSAPP_CASERITA } from '../data/contacto'
import { CATEGORIAS, FOTOS_DISPONIBLES, PLANTILLA_POR_CATEGORIA, TEXTO_SORPRESA } from '../data/seed'
import { COMISION_PCT, ERROR_PRECIO_NORMAL, PRECIO_MAX, PRECIO_MIN, precioNormalValido, PRECIOS } from '../data/precios'
import { getPublicacionesDeAntes } from '../services/api'
import { useStore } from '../store'
import { enlaceWhatsApp } from '../lib/celular'
import { ERROR_HORARIO, horarioSugerido, leerHorario } from '../lib/horarios'
import { bs } from '../lib/texto'
import { useTitulo } from '../lib/useTitulo'
import Foto from '../components/Foto'
import EntrarPuesto from '../components/EntrarPuesto'
import { Button, Chip, EnlaceExterno, EtiquetaSorpresa, LinkButton, PrecioAntes, RoleSwitch } from '../components/ui'

/** El servidor no acepta más que esto en una sola publicación. */
const CANTIDAD_MAX = 200

export default function Vendedor() {
  const navigate = useNavigate()
  const { setRol, mostrarToast, publicar: publicarEnTienda, sesion, pedidosVendedor } = useStore()

  useTitulo(
    'Modo vendedor · Publica tu excedente en Caserita',
    'Publica lo que te sobró hoy: ponle nombre, foto y precio, y véndelo antes de cerrar.',
  )
  const [categoria, setCategoria] = useState<Categoria>('Pan del día')
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [imagen, setImagen] = useState(PLANTILLA_POR_CATEGORIA['Pan del día'].imagen)
  const [sorpresa, setSorpresa] = useState(false)
  const [cantidad, setCantidad] = useState(5)
  const [precio, setPrecio] = useState(12)
  /** Lo que cuesta normalmente, como lo escribe. Vacío = no lo dijo. */
  const [antes, setAntes] = useState('')
  const [{ inicio, fin }, setHoras] = useState(() => horarioSugerido())
  const [enviando, setEnviando] = useState(false)
  const [deAntes, setDeAntes] = useState<Publicacion[]>([])

  useEffect(() => {
    if (!sesion) return
    let vivo = true
    getPublicacionesDeAntes()
      .then((p) => vivo && setDeAntes(p))
      .catch(() => undefined) // es solo un atajo: sin él se llena el formulario a mano
    return () => {
      vivo = false
    }
  }, [sesion])

  const horario = `${inicio}-${fin}`
  const precioNormal = antes ? Number(antes) : undefined

  const tituloLimpio = titulo.trim()
  const descripcionLimpia = descripcion.trim()

  /** Cambiar de categoría trae su foto sugerida; se puede elegir otra. */
  const elegirCategoria = (c: Categoria) => {
    setCategoria(c)
    setImagen(PLANTILLA_POR_CATEGORIA[c].imagen)
  }

  /** Llena el formulario con algo que ya vendió otro día. La hora queda la de hoy. */
  const repetir = (p: Publicacion) => {
    setCategoria(p.categoria)
    setTitulo(p.titulo ?? '')
    setDescripcion(p.descripcion ?? '')
    setImagen(p.imagen ?? PLANTILLA_POR_CATEGORIA[p.categoria].imagen)
    setSorpresa(Boolean(p.sorpresa))
    setCantidad(p.cantidad)
    setPrecio(Math.min(PRECIO_MAX, Math.max(PRECIO_MIN, p.precio)))
    setAntes(String(p.precioNormal ?? ''))
    mostrarToast('Listo. Revisa cuántas bolsas y la hora, y toca Publicar')
  }

  const publicar = async () => {
    if (!tituloLimpio) {
      mostrarToast('Ponle un nombre a lo que vas a publicar')
      return
    }
    // La descripción solo deja de ser obligatoria si es una bolsa sorpresa.
    if (!sorpresa && !descripcionLimpia) {
      mostrarToast('Describe en una línea qué lleva, o publícalo como sorpresa')
      return
    }
    if (precioNormal !== undefined && !precioNormalValido(precioNormal, precio)) {
      mostrarToast(ERROR_PRECIO_NORMAL)
      return
    }
    if (!leerHorario(horario)) {
      mostrarToast(ERROR_HORARIO)
      return
    }

    setEnviando(true)
    try {
      await publicarEnTienda({
        categoria,
        cantidad,
        precio,
        precioNormal,
        horario,
        titulo: tituloLimpio,
        descripcion: descripcionLimpia,
        imagen,
        sorpresa,
      })
    } catch {
      return // el aviso ya salió
    } finally {
      setEnviando(false)
    }
    mostrarToast(`Publicaste ${cantidad} × ${tituloLimpio}`)
    navigate('/vendedor/hoy')
  }

  const cambiarRol = (r: 'comprador' | 'vendedor') => {
    setRol(r)
    if (r === 'comprador') navigate('/')
  }

  if (!sesion) {
    return (
      <div className="animate-rise pagina space-y-5 px-4 pb-10 pt-5">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand">Soy casera</p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink lg:text-3xl">Publica lo que te sobró hoy</h1>
        </div>
        <EntrarPuesto />
        <div className="lg:max-w-xs">
          <LinkButton to="/">Volver a comprar</LinkButton>
        </div>
      </div>
    )
  }

  const porEntregar = pedidosVendedor.filter((r) => r.estado === 'activa').length

  return (
    <div className="animate-rise pagina space-y-5 px-4 pb-10 pt-5">
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-brand">{sesion.vendedor.nombre}</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink lg:text-3xl">
          Publica lo que te sobró hoy
        </h1>
        <Link
          to="/vendedor/pedidos"
          className="tap mt-3 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-lift"
        >
          <Receipt className="size-4" aria-hidden /> Mis pedidos
          {porEntregar > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-naranja text-[11px] font-extrabold text-ink">{porEntregar}</span>
          )}
        </Link>
        <p className="mt-1.5 hidden text-sm text-muted-foreground lg:block">
          Ponle nombre y foto para que el cliente sepa qué se lleva.
        </p>
      </div>

      <div className="lg:max-w-sm">
        <RoleSwitch rol="vendedor" onChange={cambiarRol} />
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="space-y-5 lg:rounded-3xl lg:border lg:border-border lg:bg-card lg:p-6 lg:shadow-card">
          {deAntes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-ink">¿Lo mismo de otro día?</h2>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {deAntes.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => repetir(p)}
                    className="tap flex w-48 shrink-0 items-center gap-2 rounded-2xl border border-border bg-card p-2 text-left hover:bg-brand-soft"
                  >
                    <Foto src={p.imagen ?? ''} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-ink">{p.titulo}</span>
                      <span className="block text-xs text-muted-foreground">
                        {p.cantidad} × Bs {p.precio}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-ink">¿Qué te sobró?</h2>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS.map((c) => (
                <Chip key={c} activo={categoria === c} onClick={() => elegirCategoria(c)}>
                  {c}
                </Chip>
              ))}
            </div>
          </section>

          {/* El camino por defecto: decir qué es. La sorpresa viene después. */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-ink">Cuéntale al cliente qué es</h2>

            <label className="block rounded-2xl border border-border bg-card px-4 py-3 shadow-card focus-within:border-brand lg:shadow-none">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Nombre del producto
              </span>
              <div className="mt-1">
                <input
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ej. Pan del día: marraqueta y cuñapé"
                  className="w-full bg-transparent text-base font-bold text-ink outline-none placeholder:font-normal placeholder:text-muted-foreground"
                />
              </div>
            </label>

            <label className="block rounded-2xl border border-border bg-card px-4 py-3 shadow-card focus-within:border-brand lg:shadow-none">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Descripción corta
                </span>
                {sorpresa && (
                  <span className="text-xs font-semibold text-muted-foreground">Opcional</span>
                )}
              </span>
              <div className="mt-1">
                <textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  rows={2}
                  placeholder={
                    sorpresa
                      ? 'En una sorpresa el cliente no verá esto'
                      : 'Ej. Recién horneado esta mañana, alcanza para dos'
                  }
                  className="w-full resize-none bg-transparent text-sm text-ink outline-none placeholder:text-muted-foreground"
                />
              </div>
            </label>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Foto
              </span>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {FOTOS_DISPONIBLES.map((f) => (
                  <button
                    key={f.src}
                    type="button"
                    aria-pressed={imagen === f.src}
                    aria-label={`Usar la foto de ${f.etiqueta.toLowerCase()}`}
                    onClick={() => setImagen(f.src)}
                    className={`tap shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                      imagen === f.src ? 'border-brand' : 'border-border'
                    }`}
                  >
                    <Foto src={f.src} alt={f.etiqueta} className="size-16 object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </section>

          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-3">
              <label className="block rounded-2xl border border-border bg-card px-3 py-3 shadow-card focus-within:border-brand lg:shadow-none">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Bolsas</span>
                <input
                  type="number"
                  min={1}
                  max={CANTIDAD_MAX}
                  value={cantidad}
                  onChange={(e) => setCantidad(Math.min(CANTIDAD_MAX, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
                  className="mt-1 w-full bg-transparent text-lg font-bold text-ink outline-none"
                />
              </label>
              <label className="block rounded-2xl border border-border bg-card px-3 py-3 shadow-card focus-within:border-brand lg:shadow-none">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Antes Bs</span>
                <input
                  inputMode="numeric"
                  value={antes}
                  onChange={(e) => setAntes(e.target.value.replace(/\D/g, '').slice(0, 3))}
                  placeholder="Ej. 25"
                  className="mt-1 w-full bg-transparent text-lg font-bold text-ink outline-none placeholder:font-normal placeholder:text-muted-foreground/60"
                />
              </label>
              <label className="block rounded-2xl border border-border bg-card px-3 py-3 shadow-card focus-within:border-brand lg:shadow-none">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Hoy Bs</span>
                <select
                  value={precio}
                  onChange={(e) => setPrecio(Number(e.target.value))}
                  className="mt-1 w-full bg-transparent text-lg font-bold text-ink outline-none"
                >
                  {PRECIOS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              «Antes» es lo que cuesta normalmente. Si no lo pones, no se muestra descuento.
            </p>
            <p className="text-xs font-semibold text-brand-dark">
              De cada bolsa que vendas recibes Bs {bs(precio * (100 - COMISION_PCT))}. Caserita se queda con Bs {bs(precio * COMISION_PCT)}.
            </p>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <label className="block rounded-2xl border border-border bg-card px-4 py-3 shadow-card focus-within:border-brand lg:shadow-none">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Recogen desde</span>
                <input
                  type="time"
                  value={inicio}
                  onChange={(e) => setHoras({ inicio: e.target.value, fin })}
                  className="mt-1 w-full min-w-0 appearance-none bg-transparent text-lg font-bold text-ink outline-none"
                />
              </label>
              <label className="block rounded-2xl border border-border bg-card px-4 py-3 shadow-card focus-within:border-brand lg:shadow-none">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Hasta</span>
                <input
                  type="time"
                  value={fin}
                  onChange={(e) => setHoras({ inicio, fin: e.target.value })}
                  className="mt-1 w-full min-w-0 appearance-none bg-transparent text-lg font-bold text-ink outline-none"
                />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              A esa hora deja de venderse sola. Lo que sobre no pasa a mañana.
            </p>
          </div>

          {/* Control secundario: apagado por defecto y sin el verde de marca. */}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface p-4">
            <input
              type="checkbox"
              checked={sorpresa}
              onChange={(e) => setSorpresa(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-brand"
            />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-ink">Publicar como sorpresa</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                El cliente ve el comercio y la categoría, pero no el contenido.
              </span>
            </span>
          </label>

          <Button full onClick={publicar} disabled={enviando}>
            {enviando ? 'Publicando…' : 'Publicar'}
          </Button>
        </div>

        <div className="mt-5 space-y-4 lg:mt-0">
          {/* Vista previa de como lo vera el comprador. */}
          <div className="hidden overflow-hidden rounded-3xl border border-border bg-card shadow-card lg:block">
            <Foto src={imagen} alt="" className="h-32 w-full object-cover" />
            <div className="p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Así lo verán
              </p>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-base font-bold text-ink">
                  {tituloLimpio || categoria}
                </span>
                <span className="flex shrink-0 items-baseline gap-2">
                  <PrecioAntes bolsa={{ precioViejo: Math.max(precioNormal ?? 0, precio), precioNuevo: precio }} className="text-sm" />
                  <span className="text-2xl font-extrabold text-brand">Bs {precio}</span>
                </span>
              </div>
              {sorpresa && (
                <span className="mt-2 inline-flex">
                  <EtiquetaSorpresa />
                </span>
              )}
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                {sorpresa ? TEXTO_SORPRESA : descripcionLimpia || 'Sin descripción todavía'}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {cantidad} {cantidad === 1 ? 'bolsa' : 'bolsas'} · recojo {horario}
              </p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-sm text-muted-foreground">Si se venden todas, recibes</span>
                <span className="text-sm font-extrabold text-brand-dark">
                  Bs {bs(cantidad * precio * (100 - COMISION_PCT))}
                </span>
              </div>
            </div>
          </div>

          {WHATSAPP_CASERITA && (
            <EnlaceExterno
              href={enlaceWhatsApp(
                WHATSAPP_CASERITA,
                `Hola, soy ${sesion.vendedor.nombre}. Tengo ${cantidad} bolsas de ${categoria.toLowerCase()} a Bs ${precio}, para recoger de ${inicio} a ${fin}. ¿Me la publican?`,
              )}
            >
              Prefiero que la publiquen ustedes por WhatsApp
            </EnlaceExterno>
          )}

          <LinkButton to="/vendedor/hoy">Lo publicado hoy y mi cuenta</LinkButton>
          <LinkButton to="/reglas">Reglas de Caserita</LinkButton>
        </div>
      </div>
    </div>
  )
}
