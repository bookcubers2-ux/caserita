import type { Categoria } from '../types.js'

/**
 * Un negocio de tipo «Prueba» es para quien prueba la app: Google al revisarla y los testers. Su
 * comida no existe y lo dice, se renueva sola, no se paga con QR y no suma en las cuentas.
 */
export const esDePrueba = (tipo: string) => tipo.trim().toLowerCase() === 'prueba'

export const COMIDA_DE_PRUEBA: { titulo: string; categoria: Categoria; imagen: string; antes: number; hoy: number }[] = [
  { titulo: 'Pan del día (prueba)', categoria: 'Pan del día', imagen: '/img/panaderia.jpg', antes: 20, hoy: 10 },
  { titulo: 'Torta (prueba)', categoria: 'Repostería', imagen: '/img/torta.jpg', antes: 30, hoy: 15 },
  { titulo: 'Pizza (prueba)', categoria: 'Comida rápida', imagen: '/img/pizza.jpg', antes: 45, hoy: 25 },
  { titulo: 'Almuerzo (prueba)', categoria: 'Almuerzo', imagen: '/img/almuerzo.jpg', antes: 25, hoy: 14 },
]
