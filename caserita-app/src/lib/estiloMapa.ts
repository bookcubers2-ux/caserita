import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl'

/**
 * El mapa de Caserita. Los datos son de OpenStreetMap, servidos por OpenFreeMap (gratis, sin
 * clave y con uso comercial permitido); los colores son nuestros: papel crema, avenidas
 * amarillas para que se reconozcan los anillos, parques verdes y calles blancas.
 */
const COLOR = {
  suelo: '#FBF5EA',
  barrio: '#F8F0E1',
  parque: '#CBE9BF',
  pasto: '#D9EFCC',
  cancha: '#B9E0AB',
  agua: '#A4DBF3',
  arena: '#F8E7BE',
  edificio: '#F1E6D3',
  edificioBorde: '#E6D8BF',
  salud: '#FBE3E0',
  estudio: '#F6ECCB',
  avenida: '#FFD884',
  avenidaBorde: '#F0BC5E',
  calle: '#FFFFFF',
  calleBorde: '#EADFCB',
  texto: '#4A544E',
  textoCalle: '#7A6A4C',
  textoParque: '#2F7A45',
  textoAgua: '#2B7FA8',
  halo: '#FFFDF8',
}

const NOMBRE: ExpressionSpecification = ['coalesce', ['get', 'name:es'], ['get', 'name:latin'], ['get', 'name']]
const clase = (...c: string[]): ExpressionSpecification => ['match', ['get', 'class'], c, true, false]
const enTierra: ExpressionSpecification = ['!=', ['get', 'brunnel'], 'tunnel']

/** El ancho crece con el acercamiento, como en cualquier mapa de calles. */
const ancho = (z11: number, z14: number, z18: number): ExpressionSpecification => ['interpolate', ['exponential', 1.5], ['zoom'], 11, z11, 14, z14, 18, z18]

const relleno = (id: string, capa: string, color: string, filtro?: ExpressionSpecification): LayerSpecification => ({
  id,
  type: 'fill',
  source: 'mapa',
  'source-layer': capa,
  ...(filtro ? { filter: filtro } : {}),
  paint: { 'fill-color': color, 'fill-antialias': false },
})

const via = (id: string, clases: string[], color: string, grosor: ExpressionSpecification, minzoom = 0): LayerSpecification => ({
  id,
  type: 'line',
  source: 'mapa',
  'source-layer': 'transportation',
  minzoom,
  filter: ['all', clase(...clases), enTierra],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': color, 'line-width': grosor },
})

const GRANDES = ['motorway', 'trunk', 'primary']
const MEDIANAS = ['secondary', 'tertiary']
const CHICAS = ['minor', 'service']

const NEGRITA = ['Noto Sans Bold']
const NORMAL = ['Noto Sans Regular']

export const ESTILO: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { mapa: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'suelo', type: 'background', paint: { 'background-color': COLOR.suelo } },
    relleno('barrio', 'landuse', COLOR.barrio, clase('residential')),
    relleno('verde', 'landcover', COLOR.pasto, clase('grass', 'wood')),
    relleno('arena', 'landcover', COLOR.arena, clase('sand')),
    relleno('parque', 'park', COLOR.parque),
    relleno('plaza', 'landcover', COLOR.parque, ['match', ['get', 'subclass'], ['park', 'garden', 'recreation_ground'], true, false]),
    relleno('estudio', 'landuse', COLOR.estudio, clase('school', 'university', 'college', 'kindergarten')),
    relleno('salud', 'landuse', COLOR.salud, clase('hospital')),
    relleno('cancha', 'landuse', COLOR.cancha, clase('pitch', 'track', 'stadium')),
    relleno('agua', 'water', COLOR.agua),
    {
      id: 'canal',
      type: 'line',
      source: 'mapa',
      'source-layer': 'waterway',
      filter: enTierra,
      layout: { 'line-cap': 'round' },
      paint: { 'line-color': COLOR.agua, 'line-width': ancho(0.8, 2, 7) },
    },
    {
      id: 'edificio',
      type: 'fill',
      source: 'mapa',
      'source-layer': 'building',
      minzoom: 15,
      paint: { 'fill-color': COLOR.edificio, 'fill-outline-color': COLOR.edificioBorde, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.7, 1] },
    },
    via('sendero', ['path', 'pedestrian', 'track'], COLOR.calle, ancho(0, 0.8, 5), 15),
    via('chica-borde', CHICAS, COLOR.calleBorde, ancho(0, 2.6, 17), 12.5),
    via('mediana-borde', MEDIANAS, COLOR.calleBorde, ancho(1.6, 6, 25)),
    via('grande-borde', GRANDES, COLOR.avenidaBorde, ancho(2.8, 8, 31)),
    via('chica', CHICAS, COLOR.calle, ancho(0, 1.7, 14.5), 12.5),
    via('mediana', MEDIANAS, COLOR.calle, ancho(0.9, 4.4, 22)),
    via('grande', GRANDES, COLOR.avenida, ancho(1.7, 6, 28)),
    {
      id: 'nombre-agua',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'water_name',
      layout: { 'text-field': NOMBRE, 'text-font': NORMAL, 'text-size': 12 },
      paint: { 'text-color': COLOR.textoAgua, 'text-halo-color': COLOR.halo, 'text-halo-width': 1 },
    },
    {
      id: 'nombre-calle',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'transportation_name',
      minzoom: 15,
      filter: clase('minor', 'service'),
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-field': NOMBRE, 'text-font': NORMAL, 'text-size': ['interpolate', ['linear'], ['zoom'], 15, 11, 18, 14] },
      paint: { 'text-color': COLOR.texto, 'text-halo-color': COLOR.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'nombre-avenida',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'transportation_name',
      minzoom: 12.5,
      filter: clase(...GRANDES, ...MEDIANAS),
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 380, 'text-field': NOMBRE, 'text-font': NEGRITA, 'text-size': ['interpolate', ['linear'], ['zoom'], 12.5, 10.5, 18, 15] },
      paint: { 'text-color': COLOR.textoCalle, 'text-halo-color': COLOR.halo, 'text-halo-width': 1.5 },
    },
    {
      // Solo lo que sirve para ubicarse: nada de otros comercios, que confundirían con los nuestros.
      id: 'referencia',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'poi',
      minzoom: 14.5,
      filter: ['all', clase('park', 'college', 'university', 'hospital', 'stadium', 'town_hall', 'place_of_worship', 'bus'), ['<', ['get', 'rank'], 12]],
      layout: { 'text-field': NOMBRE, 'text-font': NORMAL, 'text-size': 11.5, 'text-max-width': 8, 'text-padding': 12 },
      paint: { 'text-color': ['match', ['get', 'class'], 'park', COLOR.textoParque, COLOR.texto], 'text-halo-color': COLOR.halo, 'text-halo-width': 1.3 },
    },
    {
      id: 'zona',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'place',
      minzoom: 12,
      maxzoom: 16,
      filter: clase('suburb', 'neighbourhood', 'quarter', 'village', 'hamlet'),
      layout: { 'text-field': NOMBRE, 'text-font': NORMAL, 'text-size': 12.5, 'text-max-width': 7, 'text-padding': 14 },
      paint: { 'text-color': COLOR.texto, 'text-halo-color': COLOR.halo, 'text-halo-width': 1.5, 'text-opacity': 0.85 },
    },
    {
      id: 'ciudad',
      type: 'symbol',
      source: 'mapa',
      'source-layer': 'place',
      maxzoom: 13,
      filter: clase('city', 'town'),
      layout: { 'text-field': NOMBRE, 'text-font': NEGRITA, 'text-size': 15, 'text-max-width': 8 },
      paint: { 'text-color': '#17201A', 'text-halo-color': COLOR.halo, 'text-halo-width': 1.6 },
    },
  ],
}

/** Si OpenFreeMap no contesta, el mapa común de OpenStreetMap: menos lindo, pero sirve para llegar. */
export const ESTILO_RESPALDO: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-saturation': -0.35 } }],
}
