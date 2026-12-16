import { borrar, guardar, leer } from './almacen'

/**
 * La cuenta con la que entró el vecino. Es opcional: mirar no pide nada, y reservar se puede
 * hacer también solo con nombre y celular. Con cuenta, los pedidos lo siguen a cualquier celular.
 *
 * La app abre la ventana de Google, Facebook o Apple; lo que esa ventana devuelve se manda al
 * servidor, que es quien comprueba con ellos que la persona es quien dice ser.
 */
export const PROVEEDORES = ['google', 'facebook', 'apple'] as const
export type Proveedor = (typeof PROVEEDORES)[number]

/** Todas las formas de entrar: los tres servicios de afuera y el correo con contraseña, que es de Caserita. */
export type Forma = Proveedor | 'correo'

/** Las formas de entrar encendidas en el servidor, con su identificador público. `recuperar`: hay correo para olvidos. */
export type Entrada = Partial<Record<Forma | 'recuperar', string>>

export const NOMBRE_PROVEEDOR: Record<Proveedor, string> = { google: 'Google', facebook: 'Facebook', apple: 'Apple' }

/** Para «Entraste con …». */
export const NOMBRE_FORMA: Record<Forma, string> = { ...NOMBRE_PROVEEDOR, correo: 'tu correo' }

/**
 * Instagram, Facebook, TikTok y otras abren los enlaces en su propio navegador, y desde ahí Google no
 * deja entrar (muestra un error). Dice cuál es, para explicarle a la persona cómo salir. Null si no.
 */
export function appQueEncierra(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent): string | null {
  if (/Instagram/i.test(ua)) return 'Instagram'
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua)) return 'Facebook'
  if (/musical_ly|BytedanceWebview|TikTok|trill_/i.test(ua)) return 'TikTok'
  if (/LinkedInApp/i.test(ua)) return 'LinkedIn'
  if (/Snapchat/i.test(ua)) return 'Snapchat'
  if (/\bLine\//.test(ua)) return 'LINE'
  return null
}

export interface Cuenta {
  proveedor: Forma
  nombre: string
  correo: string
}

const CLAVE = 'cuenta'

export const cuentaGuardada = () => leer<Cuenta | null>(CLAVE, null)
export const guardarCuenta = (c: Cuenta) => guardar(CLAVE, c)
export const borrarCuenta = () => borrar(CLAVE)

/** Lo que devuelve la ventana de cada servicio. Apple dice el nombre solo la primera vez, y aparte. */
export interface Credencial {
  credencial: string
  nombre?: string
}

/** La persona cerró la ventana sin entrar: no es un error, no se avisa nada. */
export class Cancelado extends Error {}

interface Ventana {
  google?: {
    accounts: {
      oauth2: {
        initTokenClient: (c: {
          client_id: string
          scope: string
          prompt?: string
          callback: (r: { access_token?: string; error?: string }) => void
          error_callback?: (e: { type?: string }) => void
        }) => { requestAccessToken: () => void }
      }
    }
  }
  FB?: {
    init: (c: { appId: string; version: string; cookie: boolean; xfbml: boolean }) => void
    login: (alResponder: (r: { authResponse?: { accessToken?: string } | null }) => void, opciones: { scope: string }) => void
  }
  AppleID?: {
    auth: {
      init: (c: { clientId: string; scope: string; redirectURI: string; usePopup: boolean }) => void
      signIn: () => Promise<{ authorization?: { id_token?: string }; user?: { name?: { firstName?: string; lastName?: string } } }>
    }
  }
}
const ventana = () => window as unknown as Ventana

const GUION: Record<Proveedor, string> = {
  google: 'https://accounts.google.com/gsi/client',
  facebook: 'https://connect.facebook.net/es_LA/sdk.js',
  apple: 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/es_ES/appleid.auth.js',
}

const cargas = new Map<Proveedor, Promise<void>>()

/**
 * Descarga lo que cada servicio necesita para abrir su ventana. Se pide en cuanto aparecen los
 * botones: si recién se descargara al tocar, el navegador bloquearía la ventana.
 */
export function preparar(proveedor: Proveedor): Promise<void> {
  let carga = cargas.get(proveedor)
  if (!carga) {
    carga = new Promise<void>((listo, fallo) => {
      const guion = document.createElement('script')
      guion.src = GUION[proveedor]
      guion.async = true
      guion.onload = () => listo()
      guion.onerror = () => {
        cargas.delete(proveedor)
        guion.remove()
        fallo(new Error(`No se pudo abrir ${NOMBRE_PROVEEDOR[proveedor]}. Revisa tu señal e intenta de nuevo`))
      }
      document.head.append(guion)
    })
    cargas.set(proveedor, carga)
  }
  return carga
}

const fbIniciado = { id: '' }

function conGoogle(id: string): Promise<Credencial> {
  return new Promise((listo, fallo) => {
    const g = ventana().google
    if (!g) return fallo(new Error('No se pudo abrir Google. Intenta de nuevo'))
    g.accounts.oauth2
      .initTokenClient({
        client_id: id,
        scope: 'openid profile email',
        prompt: 'select_account',
        callback: (r) => (r.access_token ? listo({ credencial: r.access_token }) : fallo(new Cancelado())),
        error_callback: (e) => fallo(e.type === 'popup_failed_to_open' ? new Error('Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e intenta de nuevo') : new Cancelado()),
      })
      .requestAccessToken()
  })
}

function conFacebook(id: string): Promise<Credencial> {
  return new Promise((listo, fallo) => {
    const fb = ventana().FB
    if (!fb) return fallo(new Error('No se pudo abrir Facebook. Intenta de nuevo'))
    if (fbIniciado.id !== id) {
      fb.init({ appId: id, version: 'v23.0', cookie: false, xfbml: false })
      fbIniciado.id = id
    }
    fb.login((r) => (r.authResponse?.accessToken ? listo({ credencial: r.authResponse.accessToken }) : fallo(new Cancelado())), { scope: 'public_profile,email' })
  })
}

async function conApple(id: string): Promise<Credencial> {
  const apple = ventana().AppleID
  if (!apple) throw new Error('No se pudo abrir Apple. Intenta de nuevo')
  apple.auth.init({ clientId: id, scope: 'name email', redirectURI: `${window.location.origin}/`, usePopup: true })
  let r: Awaited<ReturnType<typeof apple.auth.signIn>>
  try {
    r = await apple.auth.signIn()
  } catch {
    throw new Cancelado()
  }
  const credencial = r.authorization?.id_token
  if (!credencial) throw new Cancelado()
  const nombre = [r.user?.name?.firstName, r.user?.name?.lastName].filter(Boolean).join(' ')
  return { credencial, nombre: nombre || undefined }
}

/** Abre la ventana del servicio y espera a que la persona entre. Hay que llamarla desde un toque. */
export async function pedirCredencial(proveedor: Proveedor, id: string): Promise<Credencial> {
  await preparar(proveedor)
  return proveedor === 'google' ? conGoogle(id) : proveedor === 'facebook' ? conFacebook(id) : conApple(id)
}
