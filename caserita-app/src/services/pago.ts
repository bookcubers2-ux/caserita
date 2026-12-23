import type { EstadoPago } from '../types'

/**
 * Cómo se cobra en Caserita. Con PagosYa configurado en el servidor se crea un QR
 * por pedido y el banco confirma solo (components/PanelQrAutomatico.tsx). Sin
 * PagosYa, o si falla, se cobra a mano:
 *
 *   1. el vecino ve el QR de su precio (src/assets/qr/<precio>.png): el monto
 *      ya viene puesto, así que no lo escribe;
 *   2. paga desde su app bancaria y sube la captura del comprobante;
 *   3. la captura llega a Telegram y la aceptamos o rechazamos a mano;
 *   4. la app consulta cada pocos segundos y muestra el resultado.
 */

/**
 * Un QR por precio. Para agregar o cambiar uno basta con dejar la imagen en
 * src/assets/qr con el precio como nombre (8.png, 9.png, ... 20.png).
 */
const IMAGENES_QR = import.meta.glob<string>('../assets/qr/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

const QR_POR_PRECIO = new Map(
  Object.entries(IMAGENES_QR).map(([ruta, url]) => [Number(ruta.match(/([^/]+)\.\w+$/)?.[1]), url]),
)

/** El QR que cobra exactamente ese monto. Si todavía no existe, ese precio solo se paga en efectivo. */
export const qrDePrecio = (monto: number): string | undefined => QR_POR_PRECIO.get(monto)

/** ¿Hay un QR para cobrar este monto? Sin el automático ni uno fijo, la app no lo ofrece. */
export const hayQrPara = (monto: number, qrAutomatico: boolean) => qrAutomatico || Boolean(qrDePrecio(monto))

/** A nombre de quién sale el QR. El vecino lo compara con lo que muestra su banco antes de pagar. */
export const TITULAR_QR = 'Cristhian Mathias Vargas Menacho'

/** Cada cuánto consulta la app si el pago ya fue verificado. */
export const INTERVALO_SONDEO_MS = 5000

/** Cada cuánto se miran los pedidos mientras se espera algo de ellos. */
export const INTERVALO_PEDIDOS_MS = 12_000

/** Cada cuánto pregunta si entró el pago de un QR creado para el pedido. */
export const INTERVALO_COBRO_MS = 4000

export const ETIQUETA_ESTADO: Record<EstadoPago, string> = {
  pendiente: 'Por pagar',
  verificando: 'Revisando tu pago',
  pagado: 'Pago confirmado',
  rechazado: 'Comprobante rechazado',
}

/** Lo que el vecino escribe como glosa al pagar, para que la encontremos rápido. */
export function glosaDePago(codigo: string): string {
  return `CASERITA ${codigo}`
}
