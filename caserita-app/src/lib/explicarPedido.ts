import type { Reserva } from '../types'
import { horaCorta } from './horarios'

interface Explicacion {
  /** Dos palabras, para la lista de pedidos. */
  corto: string
  titulo: string
  detalle: string
}

/** El negocio marcó «No vino» y el vecino todavía puede decir que sí lo recogió. */
export const puedeResponder = (r: Reserva) =>
  r.estado === 'no_vino' && !r.clienteDijo && Boolean(r.responderHasta) && Date.now() < r.responderHasta!

/** Lo recogió, o lo pagó y el negocio se olvidó de marcarlo. */
export const puedeCalificar = (r: Reserva) => r.estado === 'entregada' || (r.estado === 'sin_recoger' && r.estadoPago === 'pagado')

/** En qué quedó un pedido, dicho para el vecino. Se lee igual en la lista y en la ficha. */
export function explicarPedido(r: Reserva): Explicacion {
  const e = segunEstado(r)
  if (!r.devolucion) return e
  const { monto, hecha } = r.devolucion
  return {
    ...e,
    detalle: `${e.detalle} ${hecha ? `Ya te devolvimos Bs ${monto}.` : `Te vamos a devolver Bs ${monto}: te escribimos por WhatsApp.`}`,
  }
}

function segunEstado(r: Reserva): Explicacion {
  switch (r.estado) {
    case 'entregada':
      return { corto: 'Entregado', titulo: '¡Buen provecho!', detalle: 'Ya recogiste tu pedido.' }
    case 'vencida':
      return { corto: 'Sin pagar', titulo: 'Se acabó el tiempo para pagar', detalle: 'La comida volvió a la venta.' }
    case 'sin_recoger':
      return {
        corto: 'Terminó el horario',
        titulo: 'Terminó el horario de recojo',
        // El negocio puede haberse olvidado de marcarlo: no se le dice «no fuiste» a quien sí fue.
        detalle: r.estadoPago === 'pagado' ? 'Si lo recogiste, cuéntanos qué tal. Si no fuiste, el dinero no se devuelve.' : 'Si otro día no puedes ir, cancela antes.',
      }
    case 'no_vino':
      if (puedeResponder(r)) return { corto: '¿Lo recogiste?', titulo: '¿Recogiste tu pedido?', detalle: 'El negocio dice que no fuiste.' }
      return {
        corto: 'Sin recoger',
        titulo: 'No recogiste tu pedido',
        detalle: 'Si otro día no puedes ir, cancela antes: así otro vecino aprovecha la comida.',
      }
    case 'cancelada':
      if (r.canceladaPor === 'casera') return { corto: 'Cancelado', titulo: 'El negocio ya no tiene tu pedido', detalle: 'No vayas a recogerlo.' }
      if (r.canceladaPor === 'caserita') return { corto: 'Cancelado', titulo: 'Cancelamos tu pedido', detalle: 'No vayas a recogerlo.' }
      return { corto: 'Cancelado', titulo: 'Pedido cancelado', detalle: 'Lo cancelaste.' }
    case 'activa':
      if (r.estadoPago === 'verificando') {
        return { corto: 'Revisando pago', titulo: 'Revisando tu pago', detalle: 'En cuanto lo confirmemos te avisamos aquí.' }
      }
      if (r.pagarHasta) {
        return {
          corto: 'Falta pagar',
          titulo: 'Falta tu pago',
          detalle: `Paga hasta las ${horaCorta(r.pagarHasta)}. Después, la comida vuelve a la venta.`,
        }
      }
      return { corto: 'Por recoger', titulo: r.estadoPago === 'pagado' ? '¡Pagado!' : '¡Reservado!', detalle: 'Muestra tu código al recoger.' }
  }
}
