import { guardar, guardarTexto, leer, leerTexto } from './almacen'

/**
 * Identidad del vecino sin cuenta ni contraseña: un id al azar guardado en este celular,
 * más su nombre y celular para que el negocio sepa a quién le entrega.
 */
const CLAVE_ID = 'cliente-id'
const CLAVE_DATOS = 'cliente-datos'

function nuevoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Si el celular no deja guardar, sirve mientras la app siga abierta. */
let enMemoria = ''

export function clienteId(): string {
  const guardado = leerTexto(CLAVE_ID)
  if (guardado) return guardado
  enMemoria ||= nuevoId()
  guardarTexto(CLAVE_ID, enMemoria)
  return enMemoria
}

/** Al entrar con una cuenta, este celular pasa a ser el de esa persona. */
export function fijarClienteId(id: string) {
  enMemoria = id
  guardarTexto(CLAVE_ID, id)
}

/** Al cerrar sesión: el celular vuelve a ser uno cualquiera, sin los pedidos ni los datos de nadie. */
export function olvidarCliente() {
  fijarClienteId(nuevoId())
  guardar(CLAVE_DATOS, { nombre: '', telefono: '' })
}

export interface DatosCliente {
  nombre: string
  telefono: string
}

export const datosCliente = () => leer<DatosCliente>(CLAVE_DATOS, { nombre: '', telefono: '' })

export const guardarDatosCliente = (d: DatosCliente) => guardar(CLAVE_DATOS, { nombre: d.nombre, telefono: d.telefono })
