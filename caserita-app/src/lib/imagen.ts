/**
 * Achica la captura del comprobante antes de mandarla: una captura de
 * celular pesa 1 a 4 MB; a 1280 px y JPEG 0,82 queda en 150 a 300 KB, que
 * Telegram muestra igual de legible y entra holgado en el límite del servidor.
 */
export async function comprimirImagen(archivo: File, maxLado = 1280, calidad = 0.82): Promise<string> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = await new Promise<HTMLImageElement>((resolver, rechazar) => {
      const i = new Image()
      i.onload = () => resolver(i)
      i.onerror = () => rechazar(new Error('No pudimos leer la imagen'))
      i.src = url
    })
    const escala = Math.min(1, maxLado / Math.max(img.width, img.height))
    const ancho = Math.max(1, Math.round(img.width * escala))
    const alto = Math.max(1, Math.round(img.height * escala))
    const lienzo = document.createElement('canvas')
    lienzo.width = ancho
    lienzo.height = alto
    const ctx = lienzo.getContext('2d')
    if (!ctx) throw new Error('Este navegador no permite procesar la imagen')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, ancho, alto)
    ctx.drawImage(img, 0, 0, ancho, alto)
    return lienzo.toDataURL('image/jpeg', calidad)
  } finally {
    URL.revokeObjectURL(url)
  }
}

const esIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/**
 * Guarda una imagen en el celular para abrirla desde la app del banco. En iPhone
 * una descarga no llega a Fotos: ahí se abre el menú que tiene "Guardar imagen".
 */
export async function guardarImagen(dataUrl: string, nombre: string): Promise<'guardada' | 'cancelada' | 'error'> {
  try {
    const [cabecera, datos] = dataUrl.split(',')
    const tipo = cabecera.match(/^data:(image\/(\w+))/)
    if (!tipo || !datos) return 'error'
    const bytes = Uint8Array.from(atob(datos), (c) => c.charCodeAt(0))
    const archivo = new File([bytes], `${nombre}.${tipo[2]}`, { type: tipo[1] })
    if (esIphone() && navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo] })
        return 'guardada'
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return 'cancelada'
        // Si el menú no se pudo abrir, queda la descarga normal.
      }
    }
    const url = URL.createObjectURL(archivo)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = archivo.name
    document.body.append(enlace)
    enlace.click()
    enlace.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return 'guardada'
  } catch {
    return 'error'
  }
}
