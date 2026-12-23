/**
 * Trabajo que puede terminar después de contestar: avisos y mensajes. En Vercel la persona recibe
 * su respuesta en el acto y la función sigue viva hasta terminarlo (lo mismo que hace `waitUntil`
 * de @vercel/functions). En la computadora y en las pruebas se espera, para que nada quede a medias.
 */
interface Contexto {
  waitUntil?: (trabajo: Promise<unknown>) => void
}

const contexto = (): Contexto | undefined =>
  (globalThis as unknown as Record<symbol, { get?: () => Contexto } | undefined>)[Symbol.for('@vercel/request-context')]?.get?.()

export const enSegundoPlano = () => Boolean(contexto()?.waitUntil)

/** Nunca lanza: un aviso que falla no puede tumbar un pedido que ya quedó hecho. */
export async function despues(trabajo: Promise<unknown>): Promise<void> {
  const seguro = trabajo.catch((e) => console.error('[después]', e))
  const c = contexto()
  if (c?.waitUntil) c.waitUntil(seguro)
  else await seguro
}
