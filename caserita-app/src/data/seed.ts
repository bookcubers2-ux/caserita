import type { Categoria, Vendedor } from '../types'
import { horaCorta, inicioDelDia, type Recojo } from '../lib/horarios.js'

/**
 * Datos de muestra: los usan el modo de práctica, la demostración (/demo) y la base local.
 * En la base real no entra ninguno. Los negocios son inventados: hay locales formales
 * (panadería, café, pizzería, sushi, hamburguesas, buffet) y puestos de la calle.
 */

/** Centro de Santa Cruz de la Sierra: Plaza 24 de Septiembre. */
export const CENTRO_SCZ: [number, number] = [-17.7833, -63.1821]

export const VENDEDORES: Vendedor[] = [
  {
    id: 'v1',
    nombre: 'Panadería La Espiga',
    tipo: 'Panadería',
    direccion: 'Av. Cañoto esq. Sucre',
    rating: 0,
    lat: -17.7869,
    lng: -63.1876,
  },
  {
    id: 'v2',
    nombre: 'Burger La Plancha',
    tipo: 'Hamburguesería',
    direccion: 'Av. Grigotá, 2do anillo',
    rating: 0,
    lat: -17.7944,
    lng: -63.1888,
  },
  {
    id: 'v3',
    nombre: 'Café La Vitrina',
    tipo: 'Cafetería',
    direccion: 'Equipetrol, Av. San Martín',
    rating: 0,
    lat: -17.7641,
    lng: -63.1969,
  },
  {
    id: 'v4',
    nombre: 'Pizzería Don Tomate',
    tipo: 'Pizzería',
    direccion: 'Calle Bolívar 240, Centro',
    rating: 0,
    lat: -17.7818,
    lng: -63.1801,
  },
  {
    id: 'v5',
    nombre: 'Tucumanas El Fogón',
    tipo: 'Puesto de la esquina',
    direccion: '3er anillo interno, Av. Banzer',
    rating: 0,
    lat: -17.7563,
    lng: -63.1792,
  },
  {
    id: 'v6',
    nombre: 'Verduras de Doña Elsa',
    tipo: 'Puesto de mercado',
    direccion: 'Mercado La Ramada, pasillo B',
    rating: 0,
    lat: -17.7949,
    lng: -63.1881,
  },
  {
    id: 'v7',
    nombre: 'Carrito de Don Grover',
    tipo: 'Carrito',
    direccion: 'Mercado La Ramada, puerta de la Av. Grigotá',
    rating: 0,
    lat: -17.7953,
    lng: -63.1893,
  },
  {
    id: 'v8',
    nombre: 'Sushi del Parque',
    tipo: 'Restaurante japonés',
    direccion: '2do anillo, Av. Cristo Redentor',
    rating: 0,
    lat: -17.7709,
    lng: -63.1817,
  },
  {
    id: 'v9',
    nombre: 'Buffet La Olla Grande',
    tipo: 'Restaurante',
    direccion: '1er anillo, Av. Irala',
    rating: 0,
    lat: -17.7921,
    lng: -63.1819,
  },
]

interface BolsaDeMuestra {
  id: string
  vendedorId: string
  titulo: string
  descripcion: string
  categoria: Categoria
  precioViejo: number
  precioNuevo: number
  /** En cuántos minutos empieza el recojo, y cuántos dura: así siempre son de hoy. */
  abreEnMin: number
  duraMin: number
  disponibles: number
  imagen: string
  kgComida: number
  kgCO2: number
}

export const BOLSAS: BolsaDeMuestra[] = [
  {
    id: 'b1',
    vendedorId: 'v1',
    titulo: 'Rollos de canela y medialunas: 6 unidades',
    descripcion: 'De la vitrina de hoy, horneados esta mañana. Seis piezas surtidas.',
    categoria: 'Pan del día',
    precioViejo: 36,
    precioNuevo: 16,
    abreEnMin: 0,
    duraMin: 120,
    disponibles: 4,
    imagen: '/img/panaderia.jpg',
    kgComida: 1.2,
    kgCO2: 3,
  },
  {
    id: 'b2',
    vendedorId: 'v2',
    titulo: 'Hamburguesa con papas',
    descripcion: 'Hamburguesa de carne con queso, lechuga y tomate, y una porción de papas fritas.',
    categoria: 'Comida rápida',
    precioViejo: 45,
    precioNuevo: 22,
    abreEnMin: 0,
    duraMin: 60,
    disponibles: 3,
    imagen: '/img/hamburguesa.jpg',
    kgComida: 0.9,
    kgCO2: 2.4,
  },
  {
    id: 'b3',
    vendedorId: 'v3',
    titulo: 'Torta de chocolate: 2 porciones',
    descripcion: 'Dos porciones de la torta de hoy, con crema y cacao.',
    categoria: 'Repostería',
    precioViejo: 44,
    precioNuevo: 20,
    abreEnMin: 0,
    duraMin: 150,
    disponibles: 6,
    imagen: '/img/torta.jpg',
    kgComida: 0.7,
    kgCO2: 1.8,
  },
  {
    id: 'b4',
    vendedorId: 'v4',
    titulo: 'Pizza margarita mediana',
    descripcion: 'Tomate, mozzarella y albahaca. Ocho porciones, para llevar.',
    categoria: 'Comida rápida',
    precioViejo: 60,
    precioNuevo: 24,
    abreEnMin: 30,
    duraMin: 120,
    disponibles: 5,
    imagen: '/img/pizza.jpg',
    kgComida: 0.6,
    kgCO2: 1.5,
  },
  {
    id: 'b5',
    vendedorId: 'v5',
    titulo: '3 tucumanas con sus salsas',
    descripcion: 'De carne y de pollo, de la última tanda, con llajua y ensalada.',
    categoria: 'Almuerzo',
    precioViejo: 27,
    precioNuevo: 12,
    abreEnMin: 0,
    duraMin: 90,
    disponibles: 5,
    imagen: '/img/tucumanas.jpg',
    kgComida: 0.8,
    kgCO2: 2.2,
  },
  {
    id: 'b6',
    vendedorId: 'v6',
    titulo: 'Canasta de verduras: 3 kilos',
    descripcion: 'Papa, haba, choclo y verdura madura del puesto, buena para cocinar hoy.',
    categoria: 'Frutas',
    precioViejo: 30,
    precioNuevo: 15,
    abreEnMin: 60,
    duraMin: 120,
    disponibles: 7,
    imagen: '/img/verduras.jpg',
    kgComida: 2.5,
    kgCO2: 4.1,
  },
  {
    id: 'b7',
    vendedorId: 'v7',
    titulo: 'Salchipapa completa',
    descripcion: 'Papa frita, salchicha, chorrellana y llajua. Una porción grande.',
    categoria: 'Comida rápida',
    precioViejo: 16,
    precioNuevo: 8,
    abreEnMin: 90,
    duraMin: 120,
    disponibles: 4,
    imagen: '/img/salchipapa.jpg',
    kgComida: 1.1,
    kgCO2: 2.8,
  },
  {
    id: 'b8',
    vendedorId: 'v8',
    titulo: 'Combo de sushi: 12 piezas',
    descripcion: 'Rolls de salmón y sashimi surtido, preparados hoy.',
    categoria: 'Comida oriental',
    precioViejo: 70,
    precioNuevo: 32,
    abreEnMin: 30,
    duraMin: 150,
    disponibles: 3,
    imagen: '/img/sushi.jpg',
    kgComida: 1,
    kgCO2: 2.6,
  },
  {
    id: 'b9',
    vendedorId: 'v9',
    titulo: 'Pasta al pesto: 2 porciones',
    descripcion: 'Pasta con pesto y tomate seco del buffet de hoy. Dos porciones.',
    categoria: 'Almuerzo',
    precioViejo: 60,
    precioNuevo: 25,
    abreEnMin: 0,
    duraMin: 180,
    disponibles: 4,
    imagen: '/img/pasta.jpg',
    kgComida: 1.3,
    kgCO2: 3.2,
  },
  {
    id: 'b10',
    vendedorId: 'v7',
    titulo: 'Lomito con papas y ensalada',
    descripcion: 'Carne a la plancha, papa frita y ensalada de cebolla y tomate. Una porción.',
    categoria: 'Comida rápida',
    precioViejo: 28,
    precioNuevo: 15,
    abreEnMin: 0,
    duraMin: 120,
    disponibles: 1,
    imagen: '/img/carrito.jpg',
    kgComida: 0.9,
    kgCO2: 2.6,
  },
  {
    id: 'b11',
    vendedorId: 'v3',
    titulo: 'Café con 2 croissants',
    descripcion: 'Dos croissants de mantequilla de la mañana y un café para llevar.',
    categoria: 'Pan del día',
    precioViejo: 30,
    precioNuevo: 14,
    abreEnMin: 0,
    duraMin: 120,
    disponibles: 5,
    imagen: '/img/cafe.jpg',
    kgComida: 0.4,
    kgCO2: 1,
  },
  {
    id: 'b12',
    vendedorId: 'v9',
    titulo: 'Pollo al horno con papas',
    descripcion: 'Una presa de pollo al horno con papas doradas. Una porción.',
    categoria: 'Almuerzo',
    precioViejo: 38,
    precioNuevo: 18,
    abreEnMin: 0,
    duraMin: 150,
    disponibles: 6,
    imagen: '/img/pollo.jpg',
    kgComida: 0.8,
    kgCO2: 2.4,
  },
  {
    id: 'b13',
    vendedorId: 'v3',
    titulo: 'Ensalada de frutas con granola',
    descripcion: 'Piña, kiwi, uvas y frutos rojos con granola. Un bowl.',
    categoria: 'Frutas',
    precioViejo: 26,
    precioNuevo: 12,
    abreEnMin: 30,
    duraMin: 120,
    disponibles: 4,
    imagen: '/img/frutas.jpg',
    kgComida: 0.5,
    kgCO2: 1.2,
  },
]

const MINUTO = 60_000

/** El recojo de una bolsa de muestra visto a esta hora. Nunca empieza mañana. */
export function recojoDeMuestra(b: BolsaDeMuestra, ahora = Date.now()): Recojo {
  const mediaHora = 30 * MINUTO
  const enCurso = Math.floor(ahora / mediaHora) * mediaHora
  const abre = Math.min(enCurso + b.abreEnMin * MINUTO, inicioDelDia(ahora) + 47 * mediaHora)
  const cierraEn = abre + b.duraMin * MINUTO
  return { recojoInicio: horaCorta(abre), recojoFin: horaCorta(cierraEn), cierraEn }
}

export const CATEGORIAS = ['Almuerzo', 'Comida rápida', 'Pan del día', 'Repostería', 'Desayuno', 'Comida oriental', 'Frutas', 'Cena'] as const

/** Cómo se muestra cada categoría, y otras palabras con las que alguien la buscaría. */
export const CATEGORIA: Record<Categoria, { nombre: string; foto: string; palabras: string }> = {
  'Pan del día': { nombre: 'Panadería', foto: '/img/panaderia.jpg', palabras: 'pan panaderia marraqueta masita cuñape horneado desayuno croissant medialuna factura cafe' },
  Almuerzo: { nombre: 'Almuerzo', foto: '/img/pollo.jpg', palabras: 'almuerzo comida sopa segundo menu buffet pollo pasta fideo bowl ensalada' },
  Repostería: { nombre: 'Postres', foto: '/img/torta.jpg', palabras: 'postre dulce torta queque masita pastel galleta gelatina helado cafe' },
  Frutas: { nombre: 'Frutas y verduras', foto: '/img/frutas.jpg', palabras: 'fruta verdura hortaliza canasta mercado' },
  Cena: { nombre: 'Cena', foto: '/img/almuerzo.jpg', palabras: 'cena noche comida olla plato' },
  'Comida rápida': {
    nombre: 'Comida rápida',
    foto: '/img/hamburguesa.jpg',
    palabras: 'pizza hamburguesa lomito sandwich salchipapa papas tucumana empanada broaster pollo frito hot dog',
  },
  Desayuno: { nombre: 'Desayuno y café', foto: '/img/cafe.jpg', palabras: 'desayuno cafe croissant medialuna te api jugo sandwich' },
  'Comida oriental': { nombre: 'Sushi y oriental', foto: '/img/sushi.jpg', palabras: 'sushi roll oriental japonesa china chaufa wok ramen' },
}

/** Con qué se rellena una bolsa recién publicada según su categoría. */
export const PLANTILLA_POR_CATEGORIA: Record<
  Categoria,
  { titulo: string; descripcion: string; imagen: string; kgComida: number; kgCO2: number }
> = {
  'Pan del día': {
    titulo: 'Pan del día',
    descripcion: 'Pan horneado hoy que quedó al cierre.',
    imagen: '/img/panaderia.jpg',
    kgComida: 1.2,
    kgCO2: 3,
  },
  Almuerzo: {
    titulo: 'Almuerzo completo del día',
    descripcion: 'Porciones del almuerzo que no se alcanzaron a servir.',
    imagen: '/img/bowl.jpg',
    kgComida: 0.9,
    kgCO2: 2.4,
  },
  Repostería: {
    titulo: 'Postres del día',
    descripcion: 'Postres y dulces de la última tanda.',
    imagen: '/img/torta.jpg',
    kgComida: 0.6,
    kgCO2: 1.5,
  },
  Frutas: {
    titulo: 'Canasta de fruta y verdura',
    descripcion: 'Frutas y verduras maduras, perfectas para hoy mismo.',
    imagen: '/img/frutas.jpg',
    kgComida: 2.5,
    kgCO2: 4.1,
  },
  Cena: {
    titulo: 'Cena del día',
    descripcion: 'Lo que quedó listo al cierre.',
    imagen: '/img/almuerzo.jpg',
    kgComida: 1.1,
    kgCO2: 2.8,
  },
  'Comida rápida': {
    titulo: 'Comida rápida del día',
    descripcion: 'Lo que quedó listo al cierre.',
    imagen: '/img/hamburguesa.jpg',
    kgComida: 0.8,
    kgCO2: 2.5,
  },
  Desayuno: {
    titulo: 'Desayuno del día',
    descripcion: 'Lo que quedó del desayuno de hoy.',
    imagen: '/img/cafe.jpg',
    kgComida: 0.5,
    kgCO2: 1.3,
  },
  'Comida oriental': {
    titulo: 'Rolls y comida oriental del día',
    descripcion: 'Lo que quedó listo al cierre.',
    imagen: '/img/sushi.jpg',
    kgComida: 0.6,
    kgCO2: 2,
  },
}


/** Fotos para publicar cuando el negocio no tiene una propia a mano. Elegir una ya dice qué tipo de comida es. */
export const FOTOS_DISPONIBLES: { src: string; etiqueta: string; categoria: Categoria }[] = [
  { src: '/img/pizza.jpg', etiqueta: 'Pizza', categoria: 'Comida rápida' },
  { src: '/img/hamburguesa.jpg', etiqueta: 'Hamburguesa', categoria: 'Comida rápida' },
  { src: '/img/sushi.jpg', etiqueta: 'Sushi', categoria: 'Comida oriental' },
  { src: '/img/pollo.jpg', etiqueta: 'Pollo con papas', categoria: 'Almuerzo' },
  { src: '/img/pasta.jpg', etiqueta: 'Pasta', categoria: 'Almuerzo' },
  { src: '/img/bowl.jpg', etiqueta: 'Plato del día', categoria: 'Almuerzo' },
  { src: '/img/cafe.jpg', etiqueta: 'Café y croissant', categoria: 'Desayuno' },
  { src: '/img/torta.jpg', etiqueta: 'Torta', categoria: 'Repostería' },
  { src: '/img/panaderia.jpg', etiqueta: 'Panadería', categoria: 'Pan del día' },
  { src: '/img/frutas.jpg', etiqueta: 'Ensalada de frutas', categoria: 'Frutas' },
  { src: '/img/pan.jpg', etiqueta: 'Pan', categoria: 'Pan del día' },
  { src: '/img/almuerzo.jpg', etiqueta: 'Almuerzo casero', categoria: 'Almuerzo' },
  { src: '/img/tucumanas.jpg', etiqueta: 'Tucumanas y empanadas', categoria: 'Comida rápida' },
  { src: '/img/salchipapa.jpg', etiqueta: 'Salchipapa', categoria: 'Comida rápida' },
  { src: '/img/chola.jpg', etiqueta: 'Sándwich', categoria: 'Comida rápida' },
  { src: '/img/verduras.jpg', etiqueta: 'Verduras', categoria: 'Frutas' },
]

/** Las fotos de la app son de archivo: solo la que sacó el negocio muestra su comida. */
export const esFotoDeReferencia = (src: string) => src.startsWith('/img/')
