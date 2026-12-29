/* Estilo do mapa base vetorial (OpenFreeMap, esquema OpenMapTiles) nas cores do brand kit
   Bailiot MDI: terra creme, água azul ardósia, vias principais em laranja, parques sálvia.
   Script clássico, carregado antes do app.js: define a constante global MAP_STYLE. */
const MAP_STYLE = (() => {
  const C = {
    land: '#E8DDCD', landAlt: '#E3D6C4', park: '#8FA48D', wood: '#7E947F', sand: '#E9DBC1',
    water: '#284860', waterLabel: '#D3DCE3',
    building: '#DCCDB8', buildingLine: '#C9B89E',
    minor: '#FDF9F1', minorCase: '#D2C3AD', path: '#C9B89C', rail: '#AFA28B',
    tertiary: '#F2D7A4', secondary: '#EDBE6F', primary: '#E88A4B', trunk: '#E27A44',
    tertiaryCase: '#D3B582', secondaryCase: '#C9984C', primaryCase: '#BF6330', trunkCase: '#B4532A',
    ink: '#0D1B2A', inkSoft: '#3A362F', halo: '#F5F2EB'
  };
  const SOURCE = 'omt';
  const isPoly = ['match', ['geometry-type'], ['MultiPolygon', 'Polygon'], true, false];
  const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
  const cls = (...values) => ['match', ['get', 'class'], values, true, false];
  const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
  const isTunnel = ['==', ['get', 'brunnel'], 'tunnel'];
  const name = ['coalesce', ['get', 'name:pt'], ['get', 'name:latin'], ['get', 'name']];
  const zoomRamp = (base, stops) => ['interpolate', ['exponential', base], ['zoom'], ...stops.flat()];
  const byRoadClass = (motorway, trunk, primary, secondary, other) =>
    ['match', ['get', 'class'], 'motorway', motorway, 'trunk', trunk, 'primary', primary, 'secondary', secondary, other];
  const MAJOR = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
  const majorColor = byRoadClass(C.trunk, C.trunk, C.primary, C.secondary, C.tertiary);
  const majorWidth = zoomRamp(1.45, [
    [7, byRoadClass(1.2, 1, 0.6, 0.4, 0.2)],
    [11, byRoadClass(2.6, 2.4, 1.6, 1.1, 0.7)],
    [13, byRoadClass(4.6, 4.4, 3.4, 2, 1.4)],
    [14, byRoadClass(6, 5.8, 4.4, 2.8, 2.1)],
    [17, byRoadClass(16, 15, 13, 11, 9)],
    [20, byRoadClass(40, 38, 34, 30, 26)]
  ]);
  const majorCase = byRoadClass(C.trunkCase, C.trunkCase, C.primaryCase, C.secondaryCase, C.tertiaryCase);
  const roadSortKey = byRoadClass(5, 4, 3, 2, 1);
  // nome de bairro em etiqueta creme; a imagem 'etiqueta' é desenhada em app.js (addLabelPill)
  const pill = { 'icon-image': 'etiqueta', 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 7, 2, 7], 'text-padding': 12 };
  const halo = { 'text-halo-color': C.halo, 'text-halo-width': 1.4, 'text-halo-blur': 0.4 };

  return {
    version: 8,
    name: 'Bailiot MDI',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      [SOURCE]: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
      },
      // o nome da cidade fica na água da Baía Norte, como na arte da marca, e não por cima dos bairros
      cidade: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-48.5615, -27.5745] } } }
    },
    layers: [
      { id: 'terra', type: 'background', paint: { 'background-color': C.land } },
      { id: 'uso-residencial', type: 'fill', source: SOURCE, 'source-layer': 'landuse', filter: ['all', isPoly, cls('residential', 'suburb', 'neighbourhood')],
        paint: { 'fill-color': C.landAlt, 'fill-opacity': zoomRamp(1, [[9, 0.3], [13, 0.8]]) } },
      { id: 'cobertura-areia', type: 'fill', source: SOURCE, 'source-layer': 'landcover', filter: ['all', isPoly, cls('sand')],
        paint: { 'fill-color': C.sand } },
      { id: 'cobertura-mata', type: 'fill', source: SOURCE, 'source-layer': 'landcover', filter: ['all', isPoly, cls('wood')],
        paint: { 'fill-color': C.wood, 'fill-opacity': 0.8 } },
      { id: 'cobertura-campo', type: 'fill', source: SOURCE, 'source-layer': 'landcover', filter: ['all', isPoly, cls('grass', 'wetland', 'farmland')],
        paint: { 'fill-color': C.park, 'fill-opacity': 0.45 } },
      { id: 'parques', type: 'fill', source: SOURCE, 'source-layer': 'park', filter: isPoly,
        paint: { 'fill-color': C.park, 'fill-opacity': 0.7 } },
      { id: 'agua', type: 'fill', source: SOURCE, 'source-layer': 'water', filter: ['all', isPoly, notTunnel],
        paint: { 'fill-color': C.water } },
      { id: 'rios', type: 'line', source: SOURCE, 'source-layer': 'waterway', filter: isLine,
        paint: { 'line-color': C.water, 'line-width': zoomRamp(1.3, [[8, 0.5], [14, 1.6], [18, 5]]) } },
      { id: 'aeroporto', type: 'fill', source: SOURCE, 'source-layer': 'aeroway', filter: isPoly,
        paint: { 'fill-color': C.landAlt } },
      { id: 'predios', type: 'fill', source: SOURCE, 'source-layer': 'building', minzoom: 13,
        paint: { 'fill-color': C.building, 'fill-outline-color': C.buildingLine, 'fill-opacity': zoomRamp(1, [[13, 0], [14.5, 1]]) } },
      { id: 'vias-tunel', type: 'line', source: SOURCE, 'source-layer': 'transportation', filter: ['all', isLine, isTunnel, cls(...MAJOR)],
        layout: { 'line-cap': 'butt', 'line-join': 'round' },
        paint: { 'line-color': majorColor, 'line-width': majorWidth, 'line-opacity': 0.35, 'line-dasharray': [1.5, 1] } },
      { id: 'trilhas', type: 'line', source: SOURCE, 'source-layer': 'transportation', minzoom: 15, filter: ['all', isLine, cls('path')],
        paint: { 'line-color': C.path, 'line-width': 1, 'line-dasharray': [2, 2] } },
      { id: 'vias-locais-contorno', type: 'line', source: SOURCE, 'source-layer': 'transportation', minzoom: 13, filter: ['all', isLine, notTunnel, cls('minor', 'service', 'track')],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': C.minorCase, 'line-width': zoomRamp(1.45, [[13, 1.6], [16, 7], [18, 16], [20, 40]]) } },
      { id: 'vias-locais', type: 'line', source: SOURCE, 'source-layer': 'transportation', minzoom: 11, filter: ['all', isLine, notTunnel, cls('minor', 'service', 'track')],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': C.minor, 'line-width': zoomRamp(1.45, [[11, 0.5], [13, 1.2], [16, 5.2], [18, 13], [20, 34]]) } },
      { id: 'ferrovias', type: 'line', source: SOURCE, 'source-layer': 'transportation', minzoom: 12, filter: ['all', isLine, cls('rail', 'transit')],
        paint: { 'line-color': C.rail, 'line-width': 1.2, 'line-dasharray': [3, 2] } },
      { id: 'vias-principais-contorno', type: 'line', source: SOURCE, 'source-layer': 'transportation', minzoom: 11, filter: ['all', isLine, notTunnel, cls(...MAJOR)],
        layout: { 'line-cap': 'butt', 'line-join': 'round', 'line-sort-key': roadSortKey },
        paint: { 'line-color': majorCase, 'line-width': 0.8, 'line-gap-width': majorWidth } },
      { id: 'vias-principais', type: 'line', source: SOURCE, 'source-layer': 'transportation', minzoom: 6, filter: ['all', isLine, notTunnel, cls(...MAJOR)],
        layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': roadSortKey },
        paint: { 'line-color': majorColor, 'line-width': majorWidth } },
      { id: 'nome-agua', type: 'symbol', source: SOURCE, 'source-layer': 'water_name', filter: ['match', ['geometry-type'], ['MultiPoint', 'Point'], true, false],
        layout: { 'text-field': name, 'text-font': ['Noto Sans Italic'], 'text-size': zoomRamp(1, [[10, 11], [15, 14]]), 'text-letter-spacing': 0.18, 'text-max-width': 8 },
        paint: { 'text-color': C.waterLabel } },
      { id: 'nome-vias', type: 'symbol', source: SOURCE, 'source-layer': 'transportation_name', minzoom: 13.5, filter: ['all', isLine, cls(...MAJOR, 'minor')],
        layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': zoomRamp(1, [[14, 10.5], [18, 13]]), 'text-letter-spacing': 0.02, 'symbol-spacing': 320 },
        paint: { 'text-color': C.inkSoft, ...halo } },
      { id: 'nome-bairros', type: 'symbol', source: SOURCE, 'source-layer': 'place', minzoom: 11, filter: cls('suburb', 'neighbourhood', 'quarter', 'hamlet', 'isolated_dwelling', 'locality'),
        layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': zoomRamp(1, [[11, 11], [16, 14]]), 'text-max-width': 9, ...pill },
        paint: { 'text-color': C.ink } },
      { id: 'nome-vilas', type: 'symbol', source: SOURCE, 'source-layer': 'place', minzoom: 9, filter: cls('village', 'town'),
        layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': zoomRamp(1, [[9, 11], [14, 14]]), 'text-max-width': 9, ...pill },
        paint: { 'text-color': C.ink } },
      { id: 'nome-cidade-baia', type: 'symbol', source: 'cidade', minzoom: 11.5, maxzoom: 15,
        layout: { 'text-field': ['format', 'FLORIANÓPOLIS', {}, '\nSC', { 'font-scale': 0.7 }], 'text-font': ['Noto Sans Regular'], 'text-size': 13, 'text-letter-spacing': 0.36, 'text-line-height': 1.5, 'text-max-width': 40 },
        paint: { 'text-color': C.waterLabel } },
      { id: 'nome-cidades', type: 'symbol', source: SOURCE, 'source-layer': 'place', minzoom: 11.5, filter: ['all', cls('city'), ['!=', name, 'Florianópolis']],
        layout: { 'text-field': ['upcase', name], 'text-font': ['Noto Sans Regular'], 'text-size': 13, 'text-letter-spacing': 0.3, 'text-max-width': 10 },
        paint: { 'text-color': C.ink, ...halo } },
      { id: 'nome-cidades-longe', type: 'symbol', source: SOURCE, 'source-layer': 'place', minzoom: 4, maxzoom: 11.5, filter: cls('city'),
        layout: { 'text-field': ['upcase', name], 'text-font': ['Noto Sans Bold'], 'text-size': zoomRamp(1, [[4, 11], [10, 15], [14, 19]]), 'text-letter-spacing': 0.32, 'text-max-width': 10 },
        paint: { 'text-color': C.ink, ...halo } }
    ]
  };
})();
