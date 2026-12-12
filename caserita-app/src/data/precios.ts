/**
 * Precios con los que se puede publicar, en bolivianos enteros.
 * Son fijos porque cada uno tiene su propio QR con el monto ya puesto
 * (src/assets/qr). Para ampliar el rango hay que agregar también esos QR.
 */
export const PRECIO_MIN = 8
export const PRECIO_MAX = 20

export const PRECIOS = Array.from({ length: PRECIO_MAX - PRECIO_MIN + 1 }, (_, i) => PRECIO_MIN + i)

export const ERROR_PRECIO = `El precio tiene que ser un número entero entre Bs ${PRECIO_MIN} y Bs ${PRECIO_MAX}`

export const precioValido = (precio: number) => PRECIOS.includes(precio)

/** Más que esto casi siempre es un cero de más. */
const PRECIO_NORMAL_MAX = 300

export const ERROR_PRECIO_NORMAL = `El precio de antes tiene que ser mayor que el de hoy, y de hasta Bs ${PRECIO_NORMAL_MAX}`

export const precioNormalValido = (normal: number, precio: number) =>
  Number.isInteger(normal) && normal > precio && normal <= PRECIO_NORMAL_MAX

/**
 * Cuánto más barato está, en porcentaje. El precio viejo es el que la casera dice que cobra
 * normalmente; si no lo dice, es igual al nuevo y da 0: no se muestra un descuento inventado.
 */
export const descuento = (b: { precioViejo: number; precioNuevo: number }) =>
  Math.round((1 - b.precioNuevo / b.precioViejo) * 100)

/** Parte de cada venta que se queda Caserita, en porcentaje. */
export const COMISION_PCT = 20
