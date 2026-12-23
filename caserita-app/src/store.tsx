import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  BolsaConVendedor,
  MetodoPago,
  MiCuenta,
  CambioPublicacion,
  DatosPersona,
  NuevaPublicacion,
  Publicacion,
  ReservaConBolsa,
  SesionVendedor,
  Usuario,
} from './types'
import * as api from './services/api'
import { borrar, guardar, leer } from './lib/almacen'
import { apagarAvisos, sincronizarAvisos } from './lib/avisos'
import { clienteId, datosCliente, fijarClienteId, guardarDatosCliente, olvidarCliente } from './lib/cliente'
import { borrarCuenta, Cancelado, cuentaGuardada, guardarCuenta, pedirCredencial } from './lib/cuenta'
import type { Cuenta, Entrada, Proveedor } from './lib/cuenta'

export type DatosCorreo = { correo: string; clave: string; datos?: DatosPersona }

const CLAVE_SESION = 'sesion-vendedor'

/**
 * Lo último que se vio, guardado en el celular: la app abre al instante con esto mientras llega
 * lo nuevo, y sin señal el vecino igual ve su código. El número sube si cambia la forma.
 */
const CLAVE_COPIA = 'copia:1'
interface Copia {
  bolsas: BolsaConVendedor[]
  reservas: ReservaConBolsa[]
  usuario: Usuario | null
  cuando: number
}

const abiertas = (bolsas: BolsaConVendedor[]) => bolsas.filter((b) => b.cierraEn > Date.now())

interface Store {
  /** true hasta que termina la primera carga. Con una copia guardada, igual ya hay qué mostrar. */
  cargando: boolean
  /** Por qué lo que se ve puede no estar al día. Null si lo está. */
  errorRed: api.Falla | null
  /** De cuándo son los datos que se ven. */
  actualizadoEn: number | null
  refrescar: () => Promise<void>
  /** Solo los pedidos: es lo que cambia mientras espera un pago, y pesa muchísimo menos que todo. */
  refrescarReservas: () => Promise<void>
  /** true = el servidor crea un QR por pedido; false = QR fijo por precio. */
  qrAutomatico: boolean
  /** Con qué se puede iniciar sesión hoy. Vacío = se reserva solo con nombre y celular. */
  entrada: Entrada
  /** La cuenta con la que entró. Null = mira y reserva sin cuenta. */
  cuenta: Cuenta | null
  /** Abre la ventana de Google, Facebook o Apple. null = la cerró sin entrar. Si falla, lanza el error. */
  entrar: (proveedor: Proveedor) => Promise<api.CuentaAbierta | null>
  /** Con `datos` crea la cuenta; sin ellos, entra. Si falla, lanza el error con el aviso para mostrar. */
  entrarConCorreo: (d: DatosCorreo) => Promise<api.CuentaAbierta>
  /** Desde el enlace del correo: contraseña nueva y queda adentro. Si el enlace venció, lanza el error. */
  entrarConEnlace: (token: string, clave: string) => Promise<void>
  salir: () => Promise<void>
  /** Borra la cuenta y los datos de esta persona, en el servidor y en este celular. */
  borrarMiCuenta: () => Promise<void>
  usuario: Usuario | null
  guardarUsuario: (d: { nombre: string; telefono: string }) => Promise<void>
  /** Guarda «Tus datos». Si falla, lanza el error: el formulario lo muestra. */
  guardarPersona: (d: DatosPersona) => Promise<void>
  bolsas: BolsaConVendedor[]
  reservas: ReservaConBolsa[]
  reservaPorId: (id?: string) => ReservaConBolsa | undefined
  /** Si falla no sale ningún aviso: la ficha de la reserva muestra el error ahí mismo. */
  reservar: (bolsaId: string, metodoPago: MetodoPago, datos: api.DatosReserva) => Promise<ReservaConBolsa>
  subirComprobante: (reservaId: string, imagen: string) => Promise<ReservaConBolsa>
  pagarAlRecoger: (reservaId: string) => Promise<ReservaConBolsa>
  cancelarReserva: (reservaId: string) => Promise<void>
  calificar: (reservaId: string, estrellas: number, comentario: string) => Promise<ReservaConBolsa>
  /** Sesión del negocio en su panel. */
  sesion: SesionVendedor | null
  /** Si el código no sirve, el error lo muestra el formulario. */
  entrarVendedor: (pin: string) => Promise<void>
  salirVendedor: () => void
  /** Lo que el negocio publicó hoy. */
  publicaciones: Publicacion[]
  publicar: (datos: NuevaPublicacion) => Promise<Publicacion>
  cambiarPublicacion: (id: string, cambio: CambioPublicacion) => Promise<Publicacion>
  pedidosVendedor: ReservaConBolsa[]
  /** false hasta que llegan sus pedidos por primera vez. */
  panelListo: boolean
  cargarPedidosVendedor: () => Promise<void>
  entregarPedido: (reservaId: string, enEfectivo?: boolean) => Promise<ReservaConBolsa>
  /** "No lo tengo": cierra el pedido y al vecino se le devuelve lo que pagó. */
  rechazarPedido: (reservaId: string) => Promise<ReservaConBolsa>
  /** "No vino": era en efectivo y no vino. Esa venta no suma y se le pregunta al vecino. */
  noVinoPedido: (reservaId: string) => Promise<ReservaConBolsa>
  /** El vecino responde si recogió el pedido que el negocio marcó «No vino». */
  responderRecogio: (reservaId: string, si: boolean) => Promise<ReservaConBolsa>
  miCuenta: MiCuenta | null
  toast: string | null
  mostrarToast: (m: string) => void
}

const Ctx = createContext<Store | null>(null)

const USUARIO_VACIO: Usuario = {
  id: '',
  nombre: '',
  nombres: '',
  apellidos: '',
  nacimiento: '',
  completo: false,
  contrasena: 'no',
  ciudad: 'Santa Cruz de la Sierra',
  telefono: '',
  comidasRescatadas: 0,
  comidasEsteMes: 0,
  kgCO2Evitado: 0,
  bsAhorrados: 0,
}

/** Cómo se cobra y con qué se entra, de la última vez: si esta vez no llega la respuesta, se usa lo que ya se sabía. */
const CLAVE_PAGOS = 'pagos'
const pagosGuardados = () => leer<{ qrAutomatico: boolean; entrada: Entrada }>(CLAVE_PAGOS, { qrAutomatico: true, entrada: {} })

const mensajeDe = (e: unknown, si = 'Algo salió mal. Intenta de nuevo') => (e instanceof api.ErrorApi ? e.message : si)

/** Cambia cuando entra un pedido o uno cambia de estado. */
const huellaDe = (pedidos: ReservaConBolsa[]) => pedidos.map((r) => `${r.id}:${r.estado}`).join()

export function StoreProvider({ children }: { children: ReactNode }) {
  const [copia] = useState(() => leer<Copia | null>(CLAVE_COPIA, null))
  const [bolsas, setBolsas] = useState<BolsaConVendedor[]>(() => abiertas(copia?.bolsas ?? []))
  const [reservas, setReservas] = useState<ReservaConBolsa[]>(copia?.reservas ?? [])
  const [usuario, setUsuario] = useState<Usuario | null>(copia?.usuario ?? null)
  const [actualizadoEn, setActualizadoEn] = useState<number | null>(copia?.cuando ?? null)
  const [cargando, setCargando] = useState(true)
  const [errorRed, setErrorRed] = useState<api.Falla | null>(null)
  const [qrAutomatico, setQrAutomatico] = useState(() => pagosGuardados().qrAutomatico)
  const [entrada, setEntrada] = useState<Entrada>(() => pagosGuardados().entrada)
  const [cuenta, setCuenta] = useState<Cuenta | null>(cuentaGuardada)
  const [publicaciones, setPublicaciones] = useState<Publicacion[]>([])
  const [pedidosVendedor, setPedidosVendedor] = useState<ReservaConBolsa[]>([])
  const [panelListo, setPanelListo] = useState(false)
  const [miCuenta, setMiCuenta] = useState<MiCuenta | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [sesion, setSesion] = useState<SesionVendedor | null>(() => {
    const s = leer<SesionVendedor | null>(CLAVE_SESION, null)
    api.fijarTokenVendedor(s?.token ?? null)
    return s
  })
  const pagosLeidos = useRef(false)
  const cargas = useRef({ empezadas: 0, mostrada: 0 })
  const conError = useRef(false)
  useEffect(() => {
    conError.current = errorRed !== null
  }, [errorRed])
  const temporizadorToast = useRef<number | undefined>(undefined)
  /** Los pedidos con los que se cargó el panel por última vez. */
  const pedidosLeidos = useRef('')

  const mostrarToast = useCallback((m: string) => {
    setToast(m)
    window.clearTimeout(temporizadorToast.current)
    // Un aviso largo se queda más tiempo, para que alcance a leerse.
    temporizadorToast.current = window.setTimeout(() => setToast(null), Math.max(2800, m.length * 60))
  }, [])

  const salirVendedor = useCallback(() => {
    // Este celular deja de enterarse de los pedidos de ese negocio.
    void apagarAvisos('negocio')
    borrar(CLAVE_SESION)
    api.fijarTokenVendedor(null)
    setSesion(null)
    setPublicaciones([])
    setPedidosVendedor([])
    setMiCuenta(null)
    setPanelListo(false)
  }, [])

  /** Solo el panel del negocio responde 401: le cambiaron el código o está en pausa. */
  const salirSiVencio = useCallback(
    (e: unknown) => {
      if (e instanceof api.ErrorApi && e.status === 401) salirVendedor()
    },
    [salirVendedor],
  )

  const cargarNegocio = useCallback(async () => {
    if (!sesion) return
    try {
      const [p, ped, cuenta] = await Promise.all([api.getPublicaciones(), api.getPedidosVendedor(), api.getMiCuenta()])
      setPublicaciones(p)
      setPedidosVendedor(ped)
      pedidosLeidos.current = huellaDe(ped)
      setMiCuenta(cuenta)
      setPanelListo(true)
    } catch (e) {
      salirSiVencio(e)
    }
  }, [sesion, salirSiVencio])

  /** Trae todo del servidor. Cada parte llega por su cuenta: si falla una, las demás se muestran igual. */
  const cargarTodo = useCallback(async () => {
    const carga = ++cargas.current.empezadas
    const quien = clienteId()
    const [b, r, u, pagos] = await Promise.allSettled([
      api.getBolsas(),
      api.getReservas(),
      api.getUsuario(),
      // Se pregunta una vez por visita.
      pagosLeidos.current ? null : api.getPagos(),
    ])
    // Con mala señal una carga vieja puede llegar después de una nueva: no la pisa.
    if (carga < cargas.current.mostrada) return
    // Entró o salió de su cuenta mientras tanto: esto es de quien estaba antes. Ya viene otra carga.
    if (quien !== clienteId()) return
    cargas.current.mostrada = carga
    if (pagos.status === 'fulfilled' && pagos.value) {
      pagosLeidos.current = true
      setQrAutomatico(pagos.value.qrAutomatico)
      setEntrada(pagos.value.entrada ?? {})
      guardar(CLAVE_PAGOS, { qrAutomatico: pagos.value.qrAutomatico, entrada: pagos.value.entrada ?? {} })
    }
    if (b.status === 'fulfilled') setBolsas(abiertas(b.value))
    if (r.status === 'fulfilled') setReservas(r.value)
    if (u.status === 'fulfilled') {
      setUsuario(u.value)
      // Cambió su contraseña o borró su cuenta en otro celular: aquí también se cierra.
      if (u.value.conCuenta === false && cuentaGuardada()) {
        borrarCuenta()
        setCuenta(null)
        mostrarToast('Tu sesión se cerró. Entra otra vez')
      }
    }
    if (b.status === 'fulfilled' && r.status === 'fulfilled') {
      const cuando = Date.now()
      setErrorRed(null)
      setActualizadoEn(cuando)
      guardar(CLAVE_COPIA, {
        bolsas: b.value,
        reservas: r.value.slice(0, 30),
        usuario: u.status === 'fulfilled' ? u.value : null,
        cuando,
      } satisfies Copia)
    } else {
      setErrorRed(api.fallaDe(b.status === 'rejected' ? b.reason : (r as PromiseRejectedResult).reason))
      // Lo guardado puede haber cerrado mientras tanto.
      setBolsas(abiertas)
    }
    setCargando(false)
    await cargarNegocio()
  }, [cargarNegocio, mostrarToast])

  const refrescarReservas = useCallback(async () => {
    const { empezadas } = cargas.current
    try {
      const r = await api.getReservas()
      // Si mientras tanto salió una carga completa, esa trae esto y más.
      if (cargas.current.empezadas !== empezadas) return
      setReservas(r)
      const copiaAhora = leer<Copia | null>(CLAVE_COPIA, null)
      if (copiaAhora) guardar(CLAVE_COPIA, { ...copiaAhora, reservas: r.slice(0, 30) } satisfies Copia)
      if (conError.current) await cargarTodo()
    } catch (e) {
      setErrorRed(api.fallaDe(e))
    }
  }, [cargarTodo])

  useEffect(() => {
    void sincronizarAvisos(['pedidos', 'novedades'])
  }, [])

  useEffect(() => {
    void cargarTodo()
    // Al volver a la app, por ejemplo desde la del banco, lo que se ve puede ser de hace horas.
    const alVolver = () => {
      if (document.visibilityState === 'visible') void cargarTodo()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('online', alVolver)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('online', alVolver)
    }
  }, [cargarTodo])

  useEffect(() => () => window.clearTimeout(temporizadorToast.current), [])

  /** Hace un cambio y trae cómo quedó todo. Si falla, lo avisa, salvo que la pantalla muestre el error por su cuenta. */
  const hacer = useCallback(
    async <T,>(accion: () => Promise<T>, avisar = true): Promise<T> => {
      try {
        const resultado = await accion()
        await cargarTodo()
        return resultado
      } catch (e) {
        if (avisar) mostrarToast(mensajeDe(e))
        salirSiVencio(e)
        // 409 = lo que se veía ya cambió (se agotó, venció, lo pagaron): se trae cómo quedó.
        if (e instanceof api.ErrorApi && e.status === 409) await cargarTodo()
        throw e
      }
    },
    [cargarTodo, mostrarToast, salirSiVencio],
  )

  const entrarVendedor = useCallback(async (pin: string) => {
    const s = await api.entrarVendedor(pin)
    guardar(CLAVE_SESION, s)
    api.fijarTokenVendedor(s.token)
    setSesion(s)
  }, [])

  /** El servidor ya dijo de quién es este navegador: desde ahora se pide todo con esa cuenta. */
  const abrirSesion = useCallback(
    async (abierta: api.CuentaAbierta) => {
      fijarClienteId(abierta.clienteId)
      void sincronizarAvisos(['pedidos', 'novedades'])
      guardarDatosCliente({ nombre: abierta.nombre, telefono: abierta.telefono || datosCliente().telefono })
      const nueva: Cuenta = { proveedor: abierta.proveedor, nombre: abierta.nombre, correo: abierta.correo }
      guardarCuenta(nueva)
      // Primero llegan sus datos y después cambia la pantalla: si no, el perfil se arma con el nombre vacío.
      await cargarTodo()
      setCuenta(nueva)
    },
    [cargarTodo],
  )

  const entrar = useCallback(
    async (proveedor: Proveedor) => {
      let abierta: api.CuentaAbierta
      try {
        // En la práctica no hay a quién preguntarle: entra una cuenta de ejemplo.
        const c = api.modoDemo ? { credencial: 'ejemplo' } : await pedirCredencial(proveedor, entrada[proveedor] ?? '')
        abierta = await api.entrarCon(proveedor, c.credencial, c.nombre)
      } catch (e) {
        if (e instanceof Cancelado) return null
        throw e
      }
      await abrirSesion(abierta)
      return abierta
    },
    [entrada, abrirSesion],
  )

  const entrarConCorreo = useCallback(
    async ({ correo, clave, datos }: DatosCorreo) => {
      const abierta = datos ? await api.crearConCorreo(correo, clave, datos) : await api.entrarConCorreo(correo, clave)
      await abrirSesion(abierta)
      return abierta
    },
    [abrirSesion],
  )

  const salir = useCallback(async () => {
    borrarCuenta()
    olvidarCliente()
    // En un celular prestado no queda nada de quien salió.
    borrar(CLAVE_COPIA)
    // Los avisos de pedidos siguen al celular, ahora sin cuenta: los de la cuenta ya no le llegan.
    void sincronizarAvisos(['pedidos', 'novedades'])
    setCuenta(null)
    setReservas([])
    setUsuario(null)
    await cargarTodo()
  }, [cargarTodo])

  const entrarConEnlace = useCallback(
    async (token: string, clave: string) => {
      await abrirSesion(await api.crearClaveNueva(token, clave))
    },
    [abrirSesion],
  )

  const borrarMiCuenta = useCallback(async () => {
    await api.borrarCuenta()
    // Ya no es de nadie: este celular deja de recibir avisos de pedidos y de comida nueva.
    await apagarAvisos('pedidos')
    await salir()
  }, [salir])

  const cargarPedidosVendedor = useCallback(async () => {
    if (!sesion) return
    try {
      const ped = await api.getPedidosVendedor()
      setPedidosVendedor(ped)
      // Un pedido nuevo o cancelado también cambia cuántos quedan y la cuenta.
      if (huellaDe(ped) !== pedidosLeidos.current) await cargarNegocio()
      if (conError.current) await cargarTodo()
    } catch (e) {
      salirSiVencio(e)
      // Que sepa que ahora mismo no le entran pedidos. Se reintenta en la siguiente vuelta.
      if (!(e instanceof api.ErrorApi && e.status === 401)) setErrorRed(api.fallaDe(e))
    }
  }, [sesion, cargarNegocio, cargarTodo, salirSiVencio])

  // Llegó un aviso con la app abierta: lo que cuenta ya se puede ver, sin esperar a la próxima vuelta.
  useEffect(() => {
    const trabajador = navigator.serviceWorker
    if (!trabajador) return
    const alLlegar = (e: MessageEvent) => {
      if ((e.data as { tipo?: string } | null)?.tipo !== 'aviso') return
      void refrescarReservas()
      void cargarPedidosVendedor()
    }
    trabajador.addEventListener('message', alLlegar)
    return () => trabajador.removeEventListener('message', alLlegar)
  }, [refrescarReservas, cargarPedidosVendedor])

  const acciones = useMemo(
    () => ({
      reservar: async (bolsaId: string, metodoPago: MetodoPago, datos: api.DatosReserva) => {
        guardarDatosCliente(datos)
        let nueva: ReservaConBolsa
        try {
          nueva = await api.crearReserva(bolsaId, metodoPago, datos)
        } catch (e) {
          if (e instanceof api.ErrorApi && e.status === 409) await cargarTodo()
          throw e
        }
        // El pedido se muestra apenas existe, para que su QR empiece a crearse ya; lo demás llega por detrás.
        // Una carga que salió antes de reservar no lo trae: esa ya no se usa.
        cargas.current.mostrada = cargas.current.empezadas + 1
        setReservas((antes) => [nueva, ...antes.filter((r) => r.id !== nueva.id)])
        void cargarTodo()
        return nueva
      },
      subirComprobante: (id: string, imagen: string) => hacer(() => api.subirComprobante(id, imagen)),
      pagarAlRecoger: (id: string) => hacer(() => api.pagarAlRecoger(id)),
      cancelarReserva: (id: string) => hacer(() => api.cancelarReservaApi(id)),
      calificar: (id: string, estrellas: number, comentario: string) => hacer(() => api.calificarApi(id, estrellas, comentario)),
      guardarUsuario: async (d: { nombre: string; telefono: string }) => {
        guardarDatosCliente(d)
        await hacer(() => api.actualizarUsuario(d))
      },
      guardarPersona: async (d: DatosPersona) => {
        await hacer(() => api.actualizarPersona(d), false)
        guardarDatosCliente({ nombre: `${d.nombres} ${d.apellidos}`, telefono: d.telefono })
      },
      publicar: (datos: NuevaPublicacion) => hacer(() => api.crearPublicacion(datos)),
      cambiarPublicacion: (id: string, cambio: CambioPublicacion) => hacer(() => api.cambiarPublicacion(id, cambio)),
      entregarPedido: (id: string, enEfectivo?: boolean) => hacer(() => api.entregarPedido(id, enEfectivo)),
      rechazarPedido: (id: string) => hacer(() => api.rechazarPedido(id)),
      noVinoPedido: (id: string) => hacer(() => api.noVinoPedido(id)),
      responderRecogio: (id: string, si: boolean) => hacer(() => api.responderRecogio(id, si)),
    }),
    [hacer, cargarTodo],
  )

  const reservaPorId = useCallback((id?: string) => reservas.find((r) => r.id === id), [reservas])

  const value = useMemo<Store>(
    () => ({
      cargando, errorRed, actualizadoEn, refrescar: cargarTodo, refrescarReservas, qrAutomatico, entrada, cuenta, entrar, entrarConCorreo, entrarConEnlace, salir, borrarMiCuenta,
      usuario, bolsas, reservas, reservaPorId, sesion, entrarVendedor, salirVendedor, publicaciones, pedidosVendedor, panelListo, cargarPedidosVendedor, miCuenta,
      toast, mostrarToast, ...acciones,
    }),
    [
      cargando, errorRed, actualizadoEn, cargarTodo, refrescarReservas, qrAutomatico, entrada, cuenta, entrar, entrarConCorreo, entrarConEnlace, salir, borrarMiCuenta,
      usuario, bolsas, reservas, reservaPorId, sesion, entrarVendedor, salirVendedor, publicaciones, pedidosVendedor, panelListo, cargarPedidosVendedor, miCuenta,
      toast, mostrarToast, acciones,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore debe usarse dentro de StoreProvider')
  return c
}

/** Usuario listo para pintar, con los datos de este celular si el servidor aún no respondió. */
// eslint-disable-next-line react-refresh/only-export-components
export function useUsuario(): Usuario {
  const u = useStore().usuario
  // La copia que guardó una versión anterior de la app no trae los datos nuevos.
  if (u) return { ...USUARIO_VACIO, ...u, nombres: u.nombres ?? u.nombre }
  const guardados = datosCliente()
  return { ...USUARIO_VACIO, ...guardados, nombres: guardados.nombre }
}

/** Cada cuánto se actualiza la comida a la venta mientras alguien la mira: se agota y cierra a su hora. */
// eslint-disable-next-line react-refresh/only-export-components
export const REFRESCO_MS = 60_000

/**
 * Mientras `activo` sea verdadero, vuelve a pedir los datos cada `cadaMs`. Se usa
 * cuando hay un pago en verificación o un negocio esperando pedidos.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useSondeo(activo: boolean, cadaMs: number, accion?: () => Promise<void>) {
  const { refrescar } = useStore()
  const fn = accion ?? refrescar
  useEffect(() => {
    if (!activo) return
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fn()
    }, cadaMs)
    return () => window.clearInterval(t)
  }, [activo, cadaMs, fn])
}
