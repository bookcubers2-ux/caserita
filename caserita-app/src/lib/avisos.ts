import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import * as api from '../services/api'
import { borrar, guardarTexto, leerTexto } from './almacen'
import { esIphone, yaInstalada } from './instalar'

/**
 * Avisos al celular (notificaciones): gratis y le llegan aunque tenga la app cerrada.
 * En iPhone solo funcionan con Caserita instalada en la pantalla de inicio.
 *
 * - pedidos: si cambia algo de sus pedidos (el negocio ya no lo tiene, lo entregó).
 * - novedades: cuando hay comida nueva (incluye también los de sus pedidos).
 * - negocio: cada pedido nuevo de su negocio.
 */
export type Para = 'pedidos' | 'novedades' | 'negocio'

/** bloqueados: los negó en el navegador · instalar: iPhone sin instalar · no: este navegador no puede. */
export type EstadoAvisos = 'cargando' | 'activos' | 'apagados' | 'bloqueados' | 'instalar' | 'no'

const TODOS: Para[] = ['pedidos', 'novedades', 'negocio']
const marca = (para: Para) => `avisos-${para}`

const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Dónde se prenden otra vez si los bloqueó: la app instalada se maneja en los ajustes del celular, no en el navegador. */
export const DONDE_ACTIVARLOS = !yaInstalada
  ? 'Actívalos en los ajustes del navegador.'
  : esIphone
    ? 'Actívalos en Ajustes, Notificaciones, Caserita.'
    : 'Actívalos en los ajustes de tu celular: Aplicaciones, Caserita, Notificaciones.'

/** En la app instalada se piden una vez, al reservar, como en cualquier app. En el navegador, solo si toca «Activar». */
export function pedirAlReservar() {
  if (yaInstalada && puede() && Notification.permission === 'default') void activarAvisos('pedidos').catch(() => undefined)
}

/** La llave con la que el servidor firma sus avisos. Sin ella (la demostración, o sin señal) no hay avisos. */
let llave: Promise<string | null> | null = null
function llaveAvisos(): Promise<string | null> {
  llave ??= api.getPagos().then(
    (p) => p.avisos ?? null,
    () => {
      llave = null
      return null
    },
  )
  return llave
}

const aBytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

function mismaLlave(sub: PushSubscription, llave: Uint8Array): boolean {
  const suya = sub.options?.applicationServerKey
  if (!suya) return true
  const a = new Uint8Array(suya)
  return a.length === llave.length && a.every((x, i) => x === llave[i])
}

/** La dirección de este celular para recibir avisos. Si la llave cambió, la vieja ya no sirve y se hace otra. */
async function suscripcion(crear: boolean): Promise<PushSubscription | null> {
  if (!puede() || !(await navigator.serviceWorker.getRegistration())) return null
  const [registro, k] = await Promise.all([navigator.serviceWorker.ready, llaveAvisos()])
  if (!k) return null
  const bytes = aBytes(k)
  let sub = await registro.pushManager.getSubscription()
  if (sub && !mismaLlave(sub, bytes)) {
    await sub.unsubscribe().catch(() => false)
    sub = null
  }
  if (!sub && crear) sub = await conTope(registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }), 30_000)
  return sub
}

/** Pedirle la dirección al servicio de avisos casi siempre tarda un segundo; con mala señal, que no quede colgado. */
const conTope = <T,>(promesa: Promise<T>, ms: number) =>
  Promise.race([promesa, new Promise<never>((_, fallar) => setTimeout(() => fallar(new Error('Tardó demasiado')), ms))])

function partes(sub: PushSubscription) {
  const j = sub.toJSON()
  return { endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? '', auth: j.keys?.auth ?? '' }
}

// Cuando se activan en una pantalla, las demás se enteran.
const oyentes = new Set<() => void>()
let cambios = 0
const avisarCambio = () => {
  cambios++
  oyentes.forEach((o) => o())
}
const escuchar = (o: () => void) => {
  oyentes.add(o)
  return () => void oyentes.delete(o)
}

export async function estadoAvisos(para: Para): Promise<EstadoAvisos> {
  if (!(await llaveAvisos())) return 'no'
  if (!puede()) return esIphone && !yaInstalada ? 'instalar' : 'no'
  if (Notification.permission === 'denied') return 'bloqueados'
  if (Notification.permission !== 'granted' || !leerTexto(marca(para))) return 'apagados'
  return (await suscripcion(false)) ? 'activos' : 'apagados'
}

/** Pide el permiso y deja el celular anotado. Se llama con un toque: sin toque el navegador no pregunta. */
export async function activarAvisos(para: Para): Promise<EstadoAvisos> {
  if (!puede()) return estadoAvisos(para)
  // El permiso va primero, en el mismo toque: Safari no lo pide si antes se esperó a la red.
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') {
    avisarCambio()
    return permiso === 'denied' ? 'bloqueados' : 'apagados'
  }
  const sub = await suscripcion(true)
  if (!sub) return 'no'
  await api.guardarAvisos({ ...partes(sub), para, probar: para === 'negocio' })
  guardarTexto(marca(para), '1')
  if (para === 'novedades') guardarTexto(marca('pedidos'), '1')
  avisarCambio()
  return 'activos'
}

/** Apagar los de sus pedidos apaga también los de comida nueva. Sin nada pedido, el celular se borra. */
export async function apagarAvisos(para: Para): Promise<void> {
  if (!leerTexto(marca(para))) return
  borrar(marca(para))
  if (para === 'pedidos') borrar(marca('novedades'))
  avisarCambio()
  try {
    const sub = await suscripcion(false)
    if (!sub) return
    await api.quitarAvisos(sub.endpoint, para)
    if (!TODOS.some((p) => leerTexto(marca(p)))) await sub.unsubscribe()
  } catch {
    // Sin señal: el servidor lo borra solo cuando el navegador diga que ya no existe.
  }
}

/**
 * Al abrir la app, y cuando cambia de cuenta, se vuelve a mandar lo que este celular ya pidió:
 * así el servidor sigue al día aunque el navegador haya cambiado la dirección.
 */
export async function sincronizarAvisos(roles: Para[]): Promise<void> {
  try {
    if (!puede() || Notification.permission !== 'granted') return
    let activos = roles.filter((p) => leerTexto(marca(p)))
    // «Comida nueva» ya incluye los de sus pedidos.
    if (activos.includes('novedades')) activos = activos.filter((p) => p !== 'pedidos')
    if (activos.length === 0) return
    const sub = await suscripcion(true)
    if (!sub) return
    for (const para of activos) await api.guardarAvisos({ ...partes(sub), para })
  } catch {
    // Sin avisos la app funciona igual.
  }
}

export function useAvisos(para: Para) {
  const version = useSyncExternalStore(escuchar, () => cambios)
  const [estado, setEstado] = useState<EstadoAvisos>('cargando')

  useEffect(() => {
    let vivo = true
    estadoAvisos(para).then(
      (e) => vivo && setEstado(e),
      () => vivo && setEstado('no'),
    )
    return () => {
      vivo = false
    }
  }, [para, version])

  // Puede haberlos cambiado en los ajustes del celular mientras la app estaba atrás.
  useEffect(() => {
    const alVolver = () => document.visibilityState === 'visible' && avisarCambio()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [])

  const activar = useCallback(() => activarAvisos(para), [para])
  const apagar = useCallback(() => apagarAvisos(para), [para])
  return { estado, activar, apagar }
}

/** ¿Se puede pedir «Avísame cuando haya» en este celular? Mientras no se sabe, null. */
export function usePuedeAvisar(): boolean | null {
  const { estado } = useAvisos('novedades')
  if (estado === 'cargando') return null
  return estado === 'apagados' || estado === 'activos'
}
