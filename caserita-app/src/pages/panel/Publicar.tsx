import { useEffect, useState } from 'react'
import { Camera, MessageCircle } from 'lucide-react'
import type { Categoria, Publicacion } from '../../types'
import { WHATSAPP_CASERITA } from '../../data/contacto'
import { CATEGORIA, CATEGORIAS, esFotoDeReferencia, FOTOS_DISPONIBLES, PLANTILLA_POR_CATEGORIA, TEXTO_SORPRESA } from '../../data/seed'
import { COMISION_PCT, ERROR_PRECIO, ERROR_PRECIO_NORMAL, PRECIO_MAX, PRECIO_MIN, precioNormalValido, precioValido } from '../../data/precios'
import { ErrorApi, getPublicacionesDeAntes } from '../../services/api'
import { useStore } from '../../store'
import { enlaceWhatsApp } from '../../lib/celular'
import { ERROR_HORARIO, horarioSugerido, leerHorario } from '../../lib/horarios'
import { comprimirImagen } from '../../lib/imagen'
import { useIr } from '../../lib/navegar'
import { bs } from '../../lib/texto'
import { useTitulo } from '../../lib/useTitulo'
import Foto from '../../components/Foto'
import { Button, Chip, EnlaceExterno, EtiquetaSorpresa, PrecioAntes } from '../../components/ui'

/** El servidor no acepta más que esto en una sola publicación. */
const CANTIDAD_MAX = 200

const CAJA = 'block rounded-2xl border border-border bg-card px-4 py-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25'
const ROTULO = 'text-xs font-bold uppercase tracking-wide text-muted-foreground'
const NUMERO = 'mt-1 w-full min-w-0 bg-transparent text-xl font-bold text-ink placeholder:font-normal placeholder:text-muted-foreground/60 focus:outline-none'

const soloNumeros = (texto: string, largo: number) => texto.replace(/\D/g, '').slice(0, largo)

export default function Publicar() {
  const ir = useIr()
  const { mostrarToast, publicar: publicarEnTienda, sesion } = useStore()

  useTitulo('Publicar · Caserita para negocios', 'Publica lo que te sobró hoy: ponle nombre, foto y precio, y véndelo antes de cerrar.')

  const [categoria, setCategoria] = useState<Categoria>('Pan del día')
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [imagen, setImagen] = useState(PLANTILLA_POR_CATEGORIA['Pan del día'].imagen)
  const [sorpresa, setSorpresa] = useState(false)
  const [cuantos, setCuantos] = useState('5')
  const [hoy, setHoy] = useState('12')
  /** Lo que cuesta normalmente, como lo escribe. Vacío = no lo dijo. */
  const [antes, setAntes] = useState('')
  const [{ inicio, fin }, setHoras] = useState(() => horarioSugerido())
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [deAntes, setDeAntes] = useState<Publicacion[]>([])

  useEffect(() => {
    let vivo = true
    getPublicacionesDeAntes().then(
      (p) => vivo && setDeAntes(p),
      () => undefined, // es solo un atajo: sin él se llena el formulario a mano
    )
    return () => {
      vivo = false
    }
  }, [])

  const horario = `${inicio}-${fin}`
  const cantidad = Number(cuantos)
  const precio = Number(hoy)
  const precioNormal = antes ? Number(antes) : undefined
  const tituloLimpio = titulo.trim()
  const descripcionLimpia = descripcion.trim()
  const fotoPropia = !esFotoDeReferencia(imagen)

  /** Cambiar de categoría trae su foto sugerida, salvo que ya haya puesto la suya. */
  const elegirCategoria = (c: Categoria) => {
    setCategoria(c)
    if (!fotoPropia) setImagen(PLANTILLA_POR_CATEGORIA[c].imagen)
  }

  /** La foto sale del celular: se achica aquí para que suba rápido aunque la señal sea mala. */
  const elegirFoto = async (archivo: File | undefined) => {
    if (!archivo) return
    try {
      setImagen(await comprimirImagen(archivo, 800, 0.72))
      setError('')
    } catch {
      setError('No pudimos leer esa foto. Prueba con otra.')
    }
  }

  /** Llena el formulario con algo que ya vendió otro día. La hora queda la de hoy. */
  const repetir = (p: Publicacion) => {
    setCategoria(p.categoria)
    setTitulo(p.titulo ?? '')
    setDescripcion(p.descripcion ?? '')
    setImagen(p.imagen ?? PLANTILLA_POR_CATEGORIA[p.categoria].imagen)
    setSorpresa(Boolean(p.sorpresa))
    setCuantos(String(p.cantidad))
    setHoy(String(p.precio))
    setAntes(String(p.precioNormal ?? ''))
    setError('')
    mostrarToast('Listo. Revisa cuántos te quedan y la hora, y toca Publicar')
  }

  const publicar = async () => {
    // La descripción solo deja de ser obligatoria si es una bolsa sorpresa.
    const falta = !tituloLimpio
      ? 'Ponle un nombre a lo que vas a publicar.'
      : !sorpresa && !descripcionLimpia
        ? 'Describe en una línea qué lleva, o publícalo como sorpresa.'
        : !(cantidad >= 1 && cantidad <= CANTIDAD_MAX)
          ? `Escribe cuántos te quedan, de 1 a ${CANTIDAD_MAX}.`
          : !precioValido(precio)
            ? `${ERROR_PRECIO}.`
            : precioNormal !== undefined && !precioNormalValido(precioNormal, precio)
              ? `${ERROR_PRECIO_NORMAL}.`
              : !leerHorario(horario)
                ? `${ERROR_HORARIO}.`
                : ''
    setError(falta)
    if (falta) return

    setEnviando(true)
    try {
      await publicarEnTienda({ categoria, cantidad, precio, precioNormal, horario, titulo: tituloLimpio, descripcion: descripcionLimpia, imagen, sorpresa })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo publicar. Inténtalo de nuevo.')
      setEnviando(false)
      return
    }
    mostrarToast(`Publicaste ${cantidad} × ${tituloLimpio}`)
    ir('/vendedor/hoy')
  }

  return (
    <div className="pagina space-y-5 pb-10 pt-5">
      <h1 className="text-2xl font-extrabold text-ink lg:text-3xl">Publica lo que te sobró hoy</h1>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="space-y-6">
          {deAntes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-ink">¿Lo mismo de otro día?</h2>
              <div className="carrusel -mx-4 gap-2 px-4 pb-1 lg:mx-0 lg:px-0">
                {deAntes.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => repetir(p)}
                    className="tap flex w-56 items-center gap-3 rounded-2xl border border-border bg-card p-2 text-left hover:bg-brand-soft"
                  >
                    <Foto src={p.imagen ?? ''} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-ink">{p.titulo}</span>
                      <span className="block text-sm text-muted-foreground">
                        {p.cantidad} × Bs {p.precio}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-base font-bold text-ink">¿Qué te sobró?</h2>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS.map((c) => (
                <Chip key={c} activo={categoria === c} onClick={() => elegirCategoria(c)}>
                  {CATEGORIA[c].nombre}
                </Chip>
              ))}
            </div>
          </section>

          {/* El camino normal: decir qué es. La sorpresa viene después. */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-ink">Cuéntale al vecino qué es</h2>
            <label className={CAJA}>
              <span className={ROTULO}>Nombre del producto</span>
              <input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value.slice(0, 80))}
                placeholder="Ej. Bolsa de pan: marraqueta y cuñapé"
                className="mt-1 w-full bg-transparent text-base font-bold text-ink placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
              />
            </label>
            <label className={CAJA}>
              <span className="flex items-baseline justify-between gap-2">
                <span className={ROTULO}>Qué lleva</span>
                {sorpresa && <span className="text-xs font-semibold text-muted-foreground">Opcional</span>}
              </span>
              <textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value.slice(0, 300))}
                rows={2}
                placeholder={sorpresa ? 'En una sorpresa el vecino no verá esto' : 'Ej. Horneado esta mañana, alcanza para dos'}
                className="mt-1 w-full resize-none bg-transparent text-base text-ink placeholder:text-muted-foreground focus:outline-none"
              />
            </label>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-ink">Foto</h2>
            <div className="carrusel -mx-4 gap-2 px-4 pb-1 lg:mx-0 lg:px-0">
              <label
                className={`tap relative grid size-20 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 ${
                  fotoPropia ? 'border-brand' : 'border-dashed border-brand/50 bg-brand-soft text-brand-dark'
                }`}
              >
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void elegirFoto(e.target.files?.[0])} />
                {fotoPropia ? (
                  <Foto src={imagen} alt="Tu foto" className="size-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-xs font-bold">
                    <Camera className="size-6" aria-hidden /> Tu foto
                  </span>
                )}
              </label>
              {FOTOS_DISPONIBLES.map((f) => (
                <button
                  key={f.src}
                  type="button"
                  aria-pressed={imagen === f.src}
                  aria-label={`Usar la foto de ${f.etiqueta.toLowerCase()}`}
                  onClick={() => setImagen(f.src)}
                  className={`tap overflow-hidden rounded-2xl border-2 ${imagen === f.src ? 'border-brand' : 'border-transparent'}`}
                >
                  <Foto src={f.src} alt="" className="size-20 object-cover" />
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Con tu foto, el vecino ve lo que se lleva. Las otras son de archivo y salen marcadas como «Foto de referencia».
            </p>
          </section>

          <section className="space-y-2">
            <div className="grid grid-cols-3 gap-3">
              <label className={CAJA}>
                <span className={ROTULO}>Cuántos</span>
                <input inputMode="numeric" value={cuantos} onChange={(e) => setCuantos(soloNumeros(e.target.value, 3))} className={NUMERO} />
              </label>
              <label className={CAJA}>
                <span className={ROTULO}>Antes Bs</span>
                <input inputMode="numeric" value={antes} onChange={(e) => setAntes(soloNumeros(e.target.value, 3))} placeholder="25" className={NUMERO} />
              </label>
              <label className={CAJA}>
                <span className={ROTULO}>Hoy Bs</span>
                <input inputMode="numeric" value={hoy} onChange={(e) => setHoy(soloNumeros(e.target.value, 3))} className={NUMERO} />
              </label>
            </div>
            <p className="text-sm text-muted-foreground">
              «Antes» es lo que cuesta normalmente: si no lo pones, no se muestra descuento. El precio de hoy va de Bs {PRECIO_MIN} a Bs {PRECIO_MAX}.
            </p>
            {precioValido(precio) && (
              <p className="text-sm font-semibold text-brand-dark">
                De cada uno que vendas recibes Bs {bs(precio * (100 - COMISION_PCT))}. Caserita se queda con Bs {bs(precio * COMISION_PCT)}.
              </p>
            )}
          </section>

          <section className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <label className={CAJA}>
                <span className={ROTULO}>Recogen desde</span>
                <input type="time" value={inicio} onChange={(e) => setHoras({ inicio: e.target.value, fin })} className={`${NUMERO} appearance-none`} />
              </label>
              <label className={CAJA}>
                <span className={ROTULO}>Hasta</span>
                <input type="time" value={fin} onChange={(e) => setHoras({ inicio, fin: e.target.value })} className={`${NUMERO} appearance-none`} />
              </label>
            </div>
            <p className="text-sm text-muted-foreground">A esa hora deja de venderse solo. Lo que sobre no pasa a mañana.</p>
          </section>

          {/* Control secundario: apagado al empezar y sin el verde de marca. */}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface p-4">
            <input type="checkbox" checked={sorpresa} onChange={(e) => setSorpresa(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-brand" />
            <span className="min-w-0">
              <span className="block text-base font-bold text-ink">Publicar como bolsa sorpresa</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">El vecino ve tu negocio, el tipo de comida y el precio, pero no lo que va adentro.</span>
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-2xl bg-ambar-soft p-4 text-sm font-bold text-ambar-ink">
              {error}
            </p>
          )}
          <Button full onClick={publicar} disabled={enviando}>
            {enviando ? 'Publicando…' : 'Publicar'}
          </Button>
        </div>

        <div className="mt-6 space-y-4 lg:sticky lg:top-[calc(var(--franja,0px)+5rem)] lg:mt-0">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-suave">
            <Foto src={imagen} alt="" className="aspect-[16/10] w-full object-cover" />
            <div className="space-y-1.5 p-4">
              <p className={ROTULO}>Así lo verán</p>
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 text-base font-bold text-ink">{tituloLimpio || CATEGORIA[categoria].nombre}</p>
                {sorpresa && <EtiquetaSorpresa />}
              </div>
              <p className="line-clamp-2 text-sm text-muted-foreground">{sorpresa ? TEXTO_SORPRESA : descripcionLimpia || 'Sin descripción todavía'}</p>
              <p className="text-sm text-muted-foreground">
                {sesion?.vendedor.nombre} · recojo {inicio}–{fin}
              </p>
              <p className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-brand">Bs {hoy || '—'}</span>
                <PrecioAntes bolsa={{ precioViejo: Math.max(precioNormal ?? 0, precio), precioNuevo: precio }} className="text-sm" />
              </p>
              {precioValido(precio) && cantidad >= 1 && (
                <p className="border-t border-border pt-3 text-sm text-muted-foreground">
                  Si se venden los {cantidad}, recibes <b className="text-brand-dark">Bs {bs(cantidad * precio * (100 - COMISION_PCT))}</b>.
                </p>
              )}
            </div>
          </div>

          {WHATSAPP_CASERITA && sesion && (
            <EnlaceExterno
              href={enlaceWhatsApp(
                WHATSAPP_CASERITA,
                `Hola, soy de ${sesion.vendedor.nombre}. Me quedan ${cuantos} de ${tituloLimpio || CATEGORIA[categoria].nombre.toLowerCase()} a Bs ${hoy}, para recoger de ${inicio} a ${fin}. ¿Me lo publican?`,
              )}
            >
              <MessageCircle className="size-5" aria-hidden /> Prefiero que lo publiquen ustedes
            </EnlaceExterno>
          )}
        </div>
      </div>
    </div>
  )
}
