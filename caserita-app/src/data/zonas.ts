import { distanciaKm } from '../lib/geo'

/**
 * Zonas que cualquiera en Santa Cruz reconoce, para quien no quiere dar su ubicación exacta.
 * Coordenadas de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL).
 */
export interface Zona {
  nombre: string
  lat: number
  lng: number
}

export const ZONAS: Zona[] = (
  [
    ['Centro, Plaza 24 de Septiembre', -17.7833, -63.1821],
    ['Av. Alemana y 5.º anillo', -17.7444, -63.1611],
    ['Av. Banzer, norte', -17.7415, -63.1719],
    ['Av. Cristo Redentor y 2.º anillo', -17.7705, -63.1825],
    ['Av. Santos Dumont', -17.8184, -63.1829],
    ['Av. Virgen de Cotoca', -17.7813, -63.1538],
    ['Cambódromo', -17.7395, -63.1438],
    ['Cotoca', -17.7545, -62.9962],
    ['El Bajío', -17.8246, -63.2228],
    ['El Trompillo', -17.802, -63.1706],
    ['Equipetrol', -17.7603, -63.198],
    ['Estadio Tahuichi', -17.796, -63.1838],
    ['Hamacas', -17.7525, -63.1735],
    ['La Guardia', -17.8912, -63.3204],
    ['La Ramada', -17.7946, -63.1884],
    ['Las Brisas', -17.7492, -63.1763],
    ['Las Palmas', -17.8034, -63.2055],
    ['Los Lotes', -17.8614, -63.1722],
    ['Mercado Abasto', -17.7962, -63.2044],
    ['Mercado Mutualista', -17.7628, -63.162],
    ['Montero', -17.342, -63.2558],
    ['Nuevo Mercado Los Pozos', -17.7256, -63.1489],
    ['Pampa de la Isla', -17.7595, -63.1158],
    ['Parque Urbano', -17.7942, -63.1704],
    ['Plan 3000', -17.829, -63.1341],
    ['Radial 10', -17.8124, -63.1326],
    ['Radial 26', -17.7485, -63.1875],
    ['Satélite Norte', -17.603, -63.1342],
    ['UAGRM, la U', -17.7757, -63.1959],
    ['Urbarí', -17.7975, -63.1991],
    ['Urubó', -17.7486, -63.2351],
    ['Ventura Mall', -17.7544, -63.1995],
    ['Villa 1.º de Mayo', -17.7944, -63.134],
    ['Viru Viru', -17.6485, -63.1403],
    ['Warnes', -17.5101, -63.1647],
    ['Zoológico', -17.7596, -63.1853],
  ] as const
).map(([nombre, lat, lng]) => ({ nombre, lat, lng }))

/** Más lejos que esto de una zona conocida, es mejor no ponerle nombre. */
const CERCA_KM = 2.5

/** Cómo llamar al lugar donde está alguien. Se calcula en el celular: la ubicación no sale de ahí. */
export function nombreDelLugar(lat: number, lng: number): string {
  const [cerca] = ZONAS.map((z) => ({ z, km: distanciaKm([lat, lng], [z.lat, z.lng]) })).sort((a, b) => a.km - b.km)
  return cerca.km <= CERCA_KM ? `Cerca de ${cerca.z.nombre}` : 'Tu ubicación'
}
