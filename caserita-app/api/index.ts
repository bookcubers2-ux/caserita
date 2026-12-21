import type { VercelRequest, VercelResponse } from '@vercel/node'
import { CABECERAS_IMAGEN, manejar } from '../server/app.js'

/**
 * Única función de Vercel: recibe todo /api/* (ver vercel.json) y se lo pasa
 * al router de server/app.ts. El cuerpo JSON ya viene parseado por Vercel.
 */
export const config = { maxDuration: 40 }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    return await atender(req, res)
  } catch (e) {
    // Nunca dejar que la función muera sin decir por qué: el error llega como JSON.
    console.error('[api] fallo no controlado', e)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(500).json({ error: 'La API de Caserita falló al arrancar', detalle: e instanceof Error ? e.message.slice(0, 300) : String(e) })
  }
}

/**
 * El cuerpo se lee crudo y se decodifica como UTF-8 a mano: el parser de
 * Vercel estropeaba las tildes y las eñes ("Áñez" llegaba roto).
 */
async function leerCuerpo(req: VercelRequest): Promise<{ cuerpo: unknown; crudo?: string }> {
  try {
    const trozos: Buffer[] = []
    for await (const t of req) trozos.push(typeof t === 'string' ? Buffer.from(t) : (t as Buffer))
    if (trozos.length) {
      const texto = Buffer.concat(trozos).toString('utf8')
      try {
        return { cuerpo: JSON.parse(texto), crudo: texto }
      } catch {
        return { cuerpo: texto, crudo: texto }
      }
    }
  } catch {
    // el stream ya fue consumido: caemos al body parseado por Vercel
  }
  const b = req.body
  if (typeof b === 'string') {
    try {
      return { cuerpo: JSON.parse(b), crudo: b }
    } catch {
      return { cuerpo: b, crudo: b }
    }
  }
  if (Buffer.isBuffer(b)) {
    try {
      return { cuerpo: JSON.parse(b.toString('utf8')), crudo: b.toString('utf8') }
    } catch {
      return { cuerpo: b.toString('utf8'), crudo: b.toString('utf8') }
    }
  }
  return { cuerpo: b }
}

async function atender(req: VercelRequest, res: VercelResponse) {
  const url = new URL(req.url ?? '/', 'http://caserita')
  const ruta = url.pathname.replace(/^\/api/, '') || '/'
  const r = await manejar({
    metodo: req.method ?? 'GET',
    ruta,
    query: url.searchParams,
    cabecera: (n) => {
      const v = req.headers[n.toLowerCase()]
      return Array.isArray(v) ? v[0] : v
    },
    ...(await leerCuerpo(req)),
  })
  if (r.imagen) {
    for (const [nombre, valor] of Object.entries(CABECERAS_IMAGEN)) res.setHeader(nombre, valor)
    res.setHeader('Content-Type', r.imagen.tipo)
    return res.status(200).end(r.imagen.bytes)
  }
  res.setHeader('Cache-Control', 'no-store')
  if (r.status === 204 || r.cuerpo === undefined) return res.status(r.status).end()
  // Respuesta escrita a mano en UTF-8 por la misma razón.
  res.statusCode = r.status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  return res.end(Buffer.from(JSON.stringify(r.cuerpo), 'utf8'))
}
