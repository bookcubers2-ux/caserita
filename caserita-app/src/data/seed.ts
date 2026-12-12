import type { Categoria, Vendedor } from '../types'
import { horaCorta, inicioDelDia, type Recojo } from '../lib/horarios.js'

/**
 * Datos de muestra: los usan el modo de práctica, la demostración (/demo) y la base local.
 * En la base real no entra ninguno. Los negocios son inventados.
 */

/** Centro de Santa Cruz de la Sierra: Plaza 24 de Septiembre. */
export const CENTRO_SCZ: [number, number] = [-17.7833, -63.1821]

export const VENDEDORES: Vendedor[] = [
  {
    id: 'v1',
    nombre: 'Pan de Doña Lidia',
    tipo: 'Puesto de pan',
    direccion: 'Av. Cañoto esq. Sucre',
    rating: 0,
    lat: -17.7869,
    lng: -63.1876,
  },
  {
    id: 'v2',
    nombre: 'Pensión Doña Mari',
    tipo: 'Pensión',
    direccion: 'Mercado La Ramada, sector comedores',
    rating: 0,
    lat: -17.7944,
    lng: -63.1888,
  },
  {
    id: 'v3',
    nombre: 'Pastelería Doña Tere',
    tipo: 'Pastelería',
    direccion: 'Equipetrol, Av. San Martín',
    rating: 0,
    lat: -17.7641,
    lng: -63.1969,
  },
  {
    id: 'v4',
    nombre: 'Api de Doña Nieves',
    tipo: 'Puesto de api',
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
    nombre: 'Sándwich de chola Doña Justa',
    tipo: 'Kiosco',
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
  sorpresa?: boolean
}

export const BOLSAS: BolsaDeMuestra[] = [
  {
    id: 'b1',
    vendedorId: 'v1',
    titulo: 'Bolsa de pan: 20 unidades',
    descripcion: 'Marraqueta y pan casero horneados esta mañana. Alcanza para una familia.',
    categoria: 'Pan del día',
    precioViejo: 16,
    precioNuevo: 8,
    abreEnMin: 0,
    duraMin: 120,
    disponibles: 4,
    imagen: '/img/pan.jpg',
    kgComida: 1.2,
    kgCO2: 3,
  },
  {
    id: 'b2',
    vendedorId: 'v2',
    titulo: 'Almuerzo completo: sopa y segundo',
    descripcion: 'Sopa, segundo con arroz y ensalada. Una porción para una persona, para llevar.',
    categoria: 'Almuerzo',
    precioViejo: 20,
    precioNuevo: 10,
    abreEnMin: 0,
    duraMin: 60,
    disponibles: 3,
    imagen: '/img/almuerzo.jpg',
    kgComida: 0.9,
    kgCO2: 2.4,
  },
  {
    id: 'b3',
    vendedorId: 'v3',
    titulo: '4 vasos de gelatina con crema',
    descripcion: 'Cuatro vasos de la vitrina de hoy, de frutilla y de naranja.',
    categoria: 'Repostería',
    precioViejo: 32,
    precioNuevo: 14,
    abreEnMin: 0,
    duraMin: 150,
    disponibles: 6,
    imagen: '/img/masitas.jpg',
    kgComida: 0.7,
    kgCO2: 1.8,
  },
  {
    id: 'b4',
    vendedorId: 'v4',
    titulo: 'Api con 2 buñuelos',
    descripcion: 'Un vaso de api morado calentito y dos buñuelos de la última tanda, con miel.',
    categoria: 'Repostería',
    precioViejo: 14,
    precioNuevo: 8,
    abreEnMin: 30,
    duraMin: 120,
    disponibles: 5,
    imagen: '/img/api.jpg',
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
    precioNuevo: 12,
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
    categoria: 'Cena',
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
    titulo: 'Sándwich de chola con cuerito',
    descripcion: 'Pierna de cerdo horneada, cuerito crocante y escabeche, en pan sarnita.',
    categoria: 'Cena',
    precioViejo: 20,
    precioNuevo: 10,
    abreEnMin: 30,
    duraMin: 150,
    disponibles: 3,
    imagen: '/img/chola.jpg',
    kgComida: 1,
    kgCO2: 2.6,
  },
  {
    id: 'b9',
    vendedorId: 'v9',
    titulo: 'Bolsa sorpresa del buffet',
    descripcion: 'Lo que quedó del buffet de hoy.',
    categoria: 'Almuerzo',
    precioViejo: 60,
    precioNuevo: 25,
    abreEnMin: 0,
    duraMin: 180,
    disponibles: 4,
    // La foto muestra la cocina, nunca el contenido: es la única sorpresa.
    imagen: '/img/puesto.jpg',
    kgComida: 1.3,
    kgCO2: 3.2,
    sorpresa: true,
  },
  {
    id: 'b10',
    vendedorId: 'v7',
    titulo: 'Lomito con papas y ensalada',
    descripcion: 'Carne a la plancha, papa frita y ensalada de cebolla y tomate. Una porción.',
    categoria: 'Cena',
    precioViejo: 28,
    precioNuevo: 15,
    abreEnMin: 0,
    duraMin: 120,
    disponibles: 1,
    imagen: '/img/carrito.jpg',
    kgComida: 0.9,
    kgCO2: 2.6,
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

export const CATEGORIAS = ['Pan del día', 'Almuerzo', 'Repostería', 'Frutas', 'Cena'] as const

/** Cómo se muestra cada categoría, y otras palabras con las que alguien la buscaría. */
export const CATEGORIA: Record<Categoria, { nombre: string; foto: string; palabras: string }> = {
  'Pan del día': { nombre: 'Pan', foto: '/img/pan.jpg', palabras: 'pan panaderia marraqueta masita cuñape horneado desayuno' },
  Almuerzo: { nombre: 'Almuerzo', foto: '/img/almuerzo.jpg', palabras: 'almuerzo comida sopa segundo menu buffet' },
  Repostería: { nombre: 'Postres', foto: '/img/masitas.jpg', palabras: 'postre dulce torta queque masita pastel galleta gelatina helado cafe' },
  Frutas: { nombre: 'Frutas', foto: '/img/verduras.jpg', palabras: 'fruta verdura hortaliza canasta mercado' },
  Cena: { nombre: 'Cena', foto: '/img/salchipapa.jpg', palabras: 'cena noche sandwich hamburguesa lomito pollo papas' },
}

/** Con qué se rellena una bolsa recién publicada según su categoría. */
export const PLANTILLA_POR_CATEGORIA: Record<
  Categoria,
  { titulo: string; descripcion: string; imagen: string; kgComida: number; kgCO2: number }
> = {
  'Pan del día': {
    titulo: 'Pan del día',
    descripcion: 'Pan horneado hoy que quedó al cierre.',
    imagen: '/img/pan.jpg',
    kgComida: 1.2,
    kgCO2: 3,
  },
  Almuerzo: {
    titulo: 'Almuerzo completo del día',
    descripcion: 'Porciones del almuerzo que no se alcanzaron a servir.',
    imagen: '/img/almuerzo.jpg',
    kgComida: 0.9,
    kgCO2: 2.4,
  },
  Repostería: {
    titulo: 'Postres del día',
    descripcion: 'Postres y dulces de la última tanda.',
    imagen: '/img/masitas.jpg',
    kgComida: 0.6,
    kgCO2: 1.5,
  },
  Frutas: {
    titulo: 'Canasta de fruta y verdura',
    descripcion: 'Frutas y verduras maduras, perfectas para hoy mismo.',
    imagen: '/img/verduras.jpg',
    kgComida: 2.5,
    kgCO2: 4.1,
  },
  Cena: {
    titulo: 'Cena del día',
    descripcion: 'Lo que quedó listo al cierre.',
    imagen: '/img/salchipapa.jpg',
    kgComida: 1.1,
    kgCO2: 2.8,
  },
}

/**
 * Lo que reemplaza a la descripción cuando la bolsa es sorpresa. El negocio, la categoría,
 * el precio y el horario se siguen viendo: lo único que se reserva es el contenido.
 */
export const TEXTO_SORPRESA = 'Es una sorpresa: sabes de qué negocio viene y qué tipo de comida es. Lo que va adentro lo ves al recoger.'

/** Fotos para publicar cuando el negocio no tiene una propia a mano. */
export const FOTOS_DISPONIBLES: { src: string; etiqueta: string }[] = [
  { src: '/img/pan.jpg', etiqueta: 'Pan' },
  { src: '/img/almuerzo.jpg', etiqueta: 'Almuerzo' },
  { src: '/img/tucumanas.jpg', etiqueta: 'Tucumanas y empanadas' },
  { src: '/img/masitas.jpg', etiqueta: 'Postres en vaso' },
  { src: '/img/api.jpg', etiqueta: 'Buñuelos' },
  { src: '/img/salchipapa.jpg', etiqueta: 'Salchipapa' },
  { src: '/img/chola.jpg', etiqueta: 'Sándwich' },
  { src: '/img/carrito.jpg', etiqueta: 'Lomito con papas' },
  { src: '/img/verduras.jpg', etiqueta: 'Frutas y verduras' },
  { src: '/img/puesto.jpg', etiqueta: 'Ollas' },
]

/** Las fotos de la app son de archivo: solo la que sacó el negocio muestra su comida. */
export const esFotoDeReferencia = (src: string) => src.startsWith('/img/')
