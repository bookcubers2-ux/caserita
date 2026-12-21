/**
 * El idioma con que Claude le pregunta cosas a otro servicio (MCP), en su forma más simple:
 * cada pregunta es un POST y la respuesta es un JSON, sin sesiones. Aquí solo está el idioma;
 * qué se puede preguntar lo define server/app.ts.
 *
 * Hay dos épocas y se atienden las dos: hasta 2025 la conversación se abre con "initialize";
 * desde 2026-07-28 cada pregunta dice su versión en `_meta` y no hay saludo.
 */
export interface Herramienta {
  name: string
  title: string
  description: string
  inputSchema: Record<string, unknown>
  usar: (datos: Record<string, unknown>) => Promise<unknown>
}

export interface Servidor {
  nombre: string
  version: string
  instrucciones: string
  herramientas: Herramienta[]
}

interface Contestacion {
  status: number
  /** Sin cuerpo cuando solo se acusa recibo. */
  cuerpo?: unknown
}

/** Un dato mal pedido: Claude lee el mensaje y corrige la pregunta. */
export class DatoInvalido extends Error {}

const NUEVA = '2026-07-28'
const ANTERIORES = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const VERSIONES = [NUEVA, ...ANTERIORES]
const META = 'io.modelcontextprotocol'
const CINCO_MINUTOS = 300_000

const objeto = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})

export async function contestar(mensaje: unknown, cabecera: (nombre: string) => string | undefined, servidor: Servidor): Promise<Contestacion> {
  const m = objeto(mensaje)
  const id = m.id as string | number | undefined
  const falla = (status: number, code: number, message: string, data?: unknown): Contestacion => ({
    status,
    cuerpo: { jsonrpc: '2.0', id: id ?? null, error: { code, message, ...(data ? { data } : {}) } },
  })
  if (typeof mensaje === 'string') return falla(400, -32700, 'El cuerpo no es JSON')
  if (m.jsonrpc !== '2.0' || typeof m.method !== 'string') return falla(400, -32600, 'Pregunta mal formada')
  if (id === undefined || id === null) return { status: 202 }

  const metodo = m.method
  const params = objeto(m.params)
  const pedida = objeto(params._meta)[`${META}/protocolVersion`]
  const moderna = typeof pedida === 'string' || metodo === 'server/discover'
  if (typeof pedida === 'string') {
    if (!VERSIONES.includes(pedida)) return falla(400, -32022, 'Unsupported protocol version', { supported: VERSIONES, requested: pedida })
    const dicho = [
      ['mcp-protocol-version', pedida],
      ['mcp-method', metodo],
      ['mcp-name', metodo === 'tools/call' ? params.name : undefined],
    ] as const
    for (const [nombre, esperado] of dicho) {
      const vino = cabecera(nombre)
      if (vino !== undefined && esperado !== undefined && vino !== esperado) return falla(400, -32020, `Header mismatch: ${nombre}`)
    }
  }

  const quien = { name: servidor.nombre, title: servidor.nombre, version: servidor.version }
  const bien = (result: Record<string, unknown>): Contestacion => ({
    status: 200,
    cuerpo: {
      jsonrpc: '2.0',
      id,
      result: moderna ? { resultType: 'complete', ...result, _meta: { [`${META}/serverInfo`]: quien } } : result,
    },
  })
  const guardable = moderna ? { ttlMs: CINCO_MINUTOS, cacheScope: 'private' } : {}

  switch (metodo) {
    case 'initialize':
      return bien({
        protocolVersion: ANTERIORES.includes(String(params.protocolVersion)) ? params.protocolVersion : ANTERIORES[0],
        capabilities: { tools: {} },
        serverInfo: quien,
        instructions: servidor.instrucciones,
      })
    case 'server/discover':
      return bien({ supportedVersions: VERSIONES, capabilities: { tools: {} }, instructions: servidor.instrucciones, ...guardable })
    case 'ping':
      return bien({})
    case 'tools/list':
      return bien({
        tools: servidor.herramientas.map(({ usar: _, ...h }) => ({
          ...h,
          // Todas consultan y ninguna cambia nada, ni sale de Caserita.
          annotations: { title: h.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
        })),
        ...guardable,
      })
    case 'tools/call': {
      const h = servidor.herramientas.find((x) => x.name === params.name)
      if (!h) return falla(200, -32602, `Unknown tool: ${String(params.name).slice(0, 80)}`)
      const texto = (text: string, isError = false) => bien({ content: [{ type: 'text', text }], isError })
      try {
        return texto(JSON.stringify(await h.usar(objeto(params.arguments))))
      } catch (e) {
        if (e instanceof DatoInvalido) return texto(e.message, true)
        console.error('[claude]', h.name, e)
        return texto('Caserita no pudo responder. Intenta de nuevo en un momento.', true)
      }
    }
    default:
      return falla(moderna ? 404 : 200, -32601, `Method not found: ${metodo.slice(0, 80)}`)
  }
}
