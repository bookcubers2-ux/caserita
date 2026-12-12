/**
 * Precios con los que se puede publicar, en bolivianos enteros. El tope sirve para un puesto
 * y para un restaurante: el QR se crea con el monto exacto de cada pedido.
 */
export const PRECIO_MIN = 8
export const PRECIO_MAX = 100

export const ERROR_PRECIO = `El precio tiene que ser un número entero entre Bs ${PRECIO_MIN} y Bs ${PRECIO_MAX}`

export const precioValido = (precio: number) => Number.isInteger(precio) && precio >= PRECIO_MIN && precio <= PRECIO_MAX

/** Unidades de un mismo producto en un pedido: alcanza para una familia y deja para los demás. */
export const MAX_POR_PEDIDO = 5

/** Más que esto casi siempre es un cero de más. */
const PRECIO_NORMAL_MAX = 300

export const ERROR_PRECIO_NORMAL = `El precio de antes tiene que ser mayor que el de hoy, y de hasta Bs ${PRECIO_NORMAL_MAX}`

export const precioNormalValido = (normal: number, precio: number) =>
  Number.isInteger(normal) && normal > precio && normal <= PRECIO_NORMAL_MAX

/**
 * Cuánto más barato está, en porcentaje. El precio viejo es el que el negocio dice que cobra
 * normalmente; si no lo dice, es igual al nuevo y da 0: no se muestra un descuento inventado.
 */
export const descuento = (b: { precioViejo: number; precioNuevo: number }) =>
  Math.round((1 - b.precioNuevo / b.precioViejo) * 100)

/** Parte de cada venta que se queda Caserita, en porcentaje. */
export const COMISION_PCT = 20
