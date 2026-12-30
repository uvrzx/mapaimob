'use strict';
/*
 * Bailiot MDI · mapa de imóveis
 * Script clássico (não módulo), sem dependência além do Leaflet.
 * Carregado depois do Leaflet, no fim do <body>.
 *
 * Regra de segurança: todo dado de imóvel/condomínio pode vir de um backup importado,
 * então NADA de registro entra em innerHTML sem escapeHtml(), e nenhum handler é inline:
 * ações usam data-action + delegação (ver SECTION: AÇÕES).
 */

/* === SECTION: CONFIG === */
const $ = (id) => document.getElementById(id);
const MAP_CENTER = [-27.5950, -48.5760]; // as duas margens, com as pontes no meio
const MAP_ZOOM = 13;
const DEFAULT_CITY = 'Florianópolis';
const MAX_PHOTOS = 20;
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
// cores de status da marca (design.md): vendido fica neutro para não competir com o laranja de destaque
const STATUS_COLORS = { disponivel: '#3E9A62', reservado: '#E2A33A', vendido: '#8A8276', alugado: '#4C7FAF' };
const STATUS_TEXT_COLORS = { disponivel: '#1F6B3F', reservado: '#7A4E06', vendido: '#5A544A', alugado: '#2D5A85' };
const ICONS = {
  bed: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18v2M21 18v2M3 12V8a2 2 0 0 1 2-2h4M3 12h18"/></svg>',
  bath: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16a1 1 0 0 1 1 1v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2a1 1 0 0 1 1-1z"/><path d="M7 12V6a2 2 0 0 1 2-2c1 0 1.5.5 2 1M4 20v1M18 20v1"/></svg>',
  area: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h6M3 3v6M21 3h-6M21 3v6M3 21h6M3 21v-6M21 21h-6M21 21v-6"/></svg>',
  car: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 17h14M5 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 17l1.5-5h11L19 17M6.5 12l1-3h9l1 3"/></svg>',
  house: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11.5h13V9"/><path d="M10 20.5v-5.5h4v5.5"/></svg>',
  building: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20.5V3.5h10v17"/><path d="M15 9h4v11.5"/><path d="M3.5 20.5h17"/><path d="M8.5 7.5h3M8.5 11h3M8.5 14.5h3"/></svg>',
  store: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12.5v8h13v-8"/><path d="M10 20.5V16h4v4.5"/></svg>',
  sobrado: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10 12 3.5 20.5 10"/><path d="M5.5 8.5v12h13v-12"/><path d="M5.5 14.5h13"/><path d="M8.5 11.5h2M13.5 11.5h2"/><path d="M10.5 20.5v-3.5h3v3.5"/></svg>',
  cobertura: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20.5V8.5h12v12"/><path d="M4 8.5h16"/><path d="M8.5 8.5v-4h7v4"/><path d="M9 12h2M13 12h2M9 15.5h2M13 15.5h2"/><path d="M3.5 20.5h17"/></svg>',
  plot: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 19.5h17"/><path d="M5 19.5v-6M19 19.5v-6M5 15.5h14"/><path d="M12 15.5v-11"/><path d="M12 4.5h5.5l-1.5 2 1.5 2H12"/></svg>'
};
const STATUS_LABELS = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido', alugado: 'Alugado' };
const STATUS_PLURAL_LABELS = { disponivel: 'Disponíveis', reservado: 'Reservados', vendido: 'Vendidos', alugado: 'Alugados' };
const STATUS_OPTIONS = ['disponivel', 'reservado', 'vendido', 'alugado'];
const UNIT_TYPES = ['casa', 'apartamento', 'comercial', 'terreno', 'cobertura', 'sobrado'];
const UNIT_TYPE_LABELS = { casa: 'Casa', apartamento: 'Apartamento', comercial: 'Comercial', terreno: 'Terreno', cobertura: 'Cobertura', sobrado: 'Sobrado' };
const DEAL_TYPES = ['venda', 'aluguel', 'venda_e_aluguel'];
const DEAL_LABELS = { venda: 'Venda', aluguel: 'Aluguel', venda_e_aluguel: 'Venda e aluguel' };
const FURNISHED_OPTIONS = ['não', 'sim', 'parcial'];
const FURNISHED_LABELS = { 'não': 'Não', sim: 'Sim', parcial: 'Parcial' };
const TYPE_ICONS = {
  casa: ICONS.house, sobrado: ICONS.sobrado,
  apartamento: ICONS.building, cobertura: ICONS.cobertura,
  comercial: ICONS.store, terreno: ICONS.plot
};
const AMENITY_CHECK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';
const AMENITY_LABELS = {
  pool: 'Piscina', gym: 'Academia', partyRoom: 'Salão de festas', playground: 'Playground',
  petArea: 'Área pet', security24h: 'Portaria 24h', elevator: 'Elevador', gatedCommunity: 'Condomínio fechado'
};
const CONDO_AMENITIES = Object.keys(AMENITY_LABELS);

/* categorias de POI (amenidades reais no mapa, via Overpass/OSM) */
const AMENITY_POI_CATEGORIES = [
  { key: 'mercados', label: 'Mercados', color: '#E2A33A', osmKey: 'shop', osmValue: 'supermarket' },
  { key: 'padarias', label: 'Padarias', color: '#C9844A', osmKey: 'shop', osmValue: 'bakery' },
  { key: 'escolas', label: 'Escolas', color: '#4C7FAF', osmKey: 'amenity', osmValue: 'school' },
  { key: 'academias', label: 'Academias', color: '#D45A2A', osmKey: 'leisure', osmValue: 'fitness_centre' },
  { key: 'hospitais', label: 'Hospitais', color: '#B5413A', osmKey: 'amenity', osmValue: 'hospital' },
  { key: 'farmacias', label: 'Farmácias', color: '#3E9A62', osmKey: 'amenity', osmValue: 'pharmacy' },
  { key: 'restaurantes', label: 'Restaurantes', color: '#9B6FA8', osmKey: 'amenity', osmValue: 'restaurant' },
  { key: 'parques', label: 'Parques', color: '#5E9C8F', osmKey: 'leisure', osmValue: 'park' }
];
const POI_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const POI_MIN_ZOOM = 14;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const narrowMq = window.matchMedia('(max-width: 899px)');
const coarsePointer = window.matchMedia('(pointer: coarse)'); // no toque, focar um campo abre o teclado por cima

/* === SECTION: UTIL === */
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function escapeHtml(value) {
  return value == null ? '' : String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

// busca sem acento e sem caixa: "joao" acha "João", "florianopolis" acha "Florianópolis"
function normalizeText(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function toNumberOrNull(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatCurrency(value) {
  if (value == null || isNaN(value)) return 'R$ 0,00';
  return 'R$ ' + Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// preço de vitrine: sem centavos quando inteiro; "-" quando não informado
function formatPrice(value) {
  const n = Number(value);
  if (!(n > 0)) return '-';
  const digits = Number.isInteger(n) ? 0 : 2;
  return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// total do painel: mesmo formato da vitrine, mas zero aparece como valor (não como "-")
function formatTotal(value) {
  return Number(value) > 0 ? formatPrice(value) : 'R$ 0';
}

const compactNumber = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
function formatCompactPrice(value) {
  const n = Number(value);
  return n > 0 ? 'R$ ' + compactNumber.format(n) : '-';
}

function formatArea(value) {
  const n = Number(value);
  return n > 0 ? `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m²` : '-';
}

function formatDate(ts) {
  return ts ? new Date(ts).toLocaleDateString('pt-BR') : '-';
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

function priceLabelFor(property) {
  const sale = formatPrice(property.salePrice);
  const rent = formatPrice(property.rentPrice);
  if (property.dealType === 'aluguel') return rent === '-' ? '-' : `${rent}/mês`;
  if (property.dealType === 'venda_e_aluguel' && rent !== '-') return sale === '-' ? `${rent}/mês` : `${sale} · ${rent}/mês`;
  return sale;
}

function compactPriceFor(property) {
  if (property.dealType === 'aluguel') return property.rentPrice > 0 ? `${formatCompactPrice(property.rentPrice)}/mês` : '-';
  return formatCompactPrice(property.salePrice);
}

function formatAddress(addr, { withCity = false } = {}) {
  const a = addr || {};
  let streetLine = [a.street, a.number].filter(Boolean).join(', ');
  if (a.complement) streetLine += ` (${a.complement})`;
  const rest = [a.neighborhood, withCity ? a.city : ''].filter(Boolean).join(', ');
  return [streetLine, rest].filter(Boolean).join(' - ') || '-';
}

function debounce(fn, ms) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function userError(message) {
  const err = new Error(message);
  err.userMessage = message;
  return err;
}

// no programa Windows a foto salva é um arquivo ({ file, type }), servido em fotos/<arquivo>; na web é sempre Blob
const desktop = window.mapaDesktop || null;
const PHOTO_FILE_RE = /^[0-9a-f]{64}\.(jpg|png|webp|gif)$/;
function isPhotoFile(photo) {
  return !!desktop && !!photo && !(photo instanceof Blob) && PHOTO_FILE_RE.test(photo.file);
}

// uma URL por Blob (antes cada render criava URLs novas e nunca revogava: vazamento de memória)
const blobUrls = new WeakMap();
function blobUrl(blob) {
  if (isPhotoFile(blob)) return `fotos/${blob.file}`;
  if (!(blob instanceof Blob)) return null;
  let url = blobUrls.get(blob);
  if (!url) { url = URL.createObjectURL(blob); blobUrls.set(blob, url); }
  return url;
}

function photoUrls(record) {
  return (record.photos || []).map(blobUrl).filter(Boolean);
}

function statusPillStyle(status) {
  const bg = STATUS_COLORS[status] || '#8A8276';
  const fg = STATUS_TEXT_COLORS[status] || '#5A544A';
  return `background:${bg}22;color:${fg};`;
}

function statusPillHtml(status, className) {
  return `<span class="${className}" style="${statusPillStyle(status)}">${escapeHtml(STATUS_LABELS[status] || status)}</span>`;
}

function specsHtml(property, keys, { long = false } = {}) {
  const defs = {
    rooms: [ICONS.bed, long ? (n) => plural(n, 'quarto', 'quartos') : String],
    suites: [ICONS.bed, long ? (n) => plural(n, 'suíte', 'suítes') : String],
    bathrooms: [ICONS.bath, long ? (n) => plural(n, 'banheiro', 'banheiros') : String],
    parkingSpaces: [ICONS.car, long ? (n) => plural(n, 'vaga', 'vagas') : String],
    constructedArea: [ICONS.area, formatArea]
  };
  return keys
    .filter((k) => Number(property[k]) > 0)
    .map((k) => `<span>${defs[k][0]}${escapeHtml(defs[k][1](Number(property[k])))}</span>`)
    .join('');
}

(function selfCheckUtil() {
  console.assert(escapeHtml(`<img src=x onerror="a('b')">&`) === '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;', 'ASSERT FAIL: escapeHtml');
  console.assert(escapeHtml(null) === '' && escapeHtml(0) === '0', 'ASSERT FAIL: escapeHtml null/0');
  console.assert(normalizeText('  Florianópolis JOÃO ') === 'florianopolis joao', 'ASSERT FAIL: normalizeText');
  console.assert(toNumberOrNull('') === null && toNumberOrNull('12') === 12 && toNumberOrNull('x') === null, 'ASSERT FAIL: toNumberOrNull');
  console.assert(formatPrice(850000) === 'R$ 850.000' && formatPrice(0) === '-' && formatPrice(2500.5) === 'R$ 2.500,50', 'ASSERT FAIL: formatPrice');
  console.assert(priceLabelFor({ dealType: 'venda_e_aluguel', salePrice: 500000, rentPrice: 2500 }) === 'R$ 500.000 · R$ 2.500/mês', 'ASSERT FAIL: priceLabelFor venda_e_aluguel');
  console.assert(priceLabelFor({ dealType: 'aluguel', rentPrice: 0 }) === '-', 'ASSERT FAIL: priceLabelFor sem preço');
  console.assert(formatAddress({ street: 'Rua Alfa', number: '296', neighborhood: 'Capoeiras', city: 'Florianópolis' }, { withCity: true }) === 'Rua Alfa, 296 - Capoeiras, Florianópolis', 'ASSERT FAIL: formatAddress');
  console.log('[self-check] Utilitários OK');
})();

/* === SECTION: ARMAZENAMENTO ===
   Web: IndexedDB. Programa Windows: arquivo no computador, pela ponte window.mapaDesktop (programa/src/dados.js).
   O resto do app só usa dbPut, dbAdd, dbPutMany, dbGetAll e dbDelete. */
const DB_NAME = 'mapaImoveisDB';
const DB_VERSION = 2;
let dbInstance = null;

function dbOpen() {
  return new Promise((resolve, reject) => {
    if (dbInstance) return resolve(dbInstance);
    if (!window.indexedDB) return reject(new Error('IndexedDB não suportado neste navegador.'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('properties')) db.createObjectStore('properties', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('condos')) db.createObjectStore('condos', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('_selfcheck')) db.createObjectStore('_selfcheck', { keyPath: 'id' });
      if (e.oldVersion < 2) {
        // migração: versões antigas gravavam o registro de self-check direto em 'properties'
        e.target.transaction.objectStore('properties').delete('__selfcheck__');
      }
    };
    req.onsuccess = (e) => { dbInstance = e.target.result; resolve(dbInstance); };
    req.onerror = (e) => reject(e.target.error);
  });
}

function txDone(tx, value) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(value);
    tx.onerror = (e) => reject(e.target.error);
    tx.onabort = (e) => reject(e.target.error || new Error('Transação abortada'));
  });
}

// foto nova vira arquivo antes de o registro ser gravado; foto que já é arquivo passa direto
async function photosToFiles(record) {
  const photos = [];
  for (const photo of record.photos || []) {
    photos.push(photo instanceof Blob ? await desktop.gravarFoto(photo.type, new Uint8Array(await photo.arrayBuffer())) : photo);
  }
  return { ...record, photos };
}

async function desktopSave(condos, properties, options = {}) {
  const change = { ...options, condos: [], properties: [] };
  for (const condo of condos) change.condos.push(await photosToFiles(condo));
  for (const property of properties) change.properties.push(await photosToFiles(property));
  return desktop.gravar(change);
}

async function dbPut(storeName, record) {
  if (desktop) { await desktopSave(storeName === 'condos' ? [record] : [], storeName === 'properties' ? [record] : []); return record; }
  const db = await dbOpen();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).put(record);
  return txDone(tx, record);
}

// falha se o id já existir: desfazer exclusão não pode passar por cima de um imóvel recriado
async function dbAdd(property) {
  if (desktop) return desktopSave([], [property], { soNovos: true });
  const db = await dbOpen();
  const tx = db.transaction('properties', 'readwrite');
  tx.objectStore('properties').add(property);
  return txDone(tx);
}

async function dbPutMany(condos, properties, legacy = false) {
  if (desktop) {
    if (!legacy) return desktopSave(condos, properties);
    const [saved] = await dbGetAll();
    return desktopSave(condos.map((c) => (c.photos.length ? c : { ...c, photos: cleanPhotos(saved.find((old) => old.id === c.id)?.photos) })), properties);
  }
  const db = await dbOpen();
  const tx = db.transaction(['condos', 'properties'], 'readwrite');
  const store = tx.objectStore('condos');
  try {
    for (const condo of condos) {
      if (legacy && !condo.photos.length) {
        // A versão 1 não serializava as fotos do condomínio.
        const req = store.get(condo.id);
        req.onsuccess = () => store.put({ ...condo, photos: cleanPhotos(req.result?.photos) });
      } else store.put(condo);
    }
    for (const property of properties) tx.objectStore('properties').put(property);
  } catch (err) {
    tx.abort();
    throw err;
  }
  return txDone(tx);
}

async function dbGet(storeName, id) {
  const db = await dbOpen();
  return new Promise((resolve, reject) => {
    const req = db.transaction(storeName, 'readonly').objectStore(storeName).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function dbGetAll() {
  if (desktop) {
    const { condos, properties } = await desktop.carregar();
    return [condos, properties];
  }
  const db = await dbOpen();
  const tx = db.transaction(['condos', 'properties'], 'readonly');
  const condos = tx.objectStore('condos').getAll();
  const properties = tx.objectStore('properties').getAll();
  await txDone(tx);
  return [condos.result, properties.result];
}

async function dbDelete(storeName, id) {
  if (desktop) return desktop.gravar({ remover: { [storeName]: [id] } });
  const db = await dbOpen();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).delete(id);
  return txDone(tx);
}

(async function selfCheckDb() {
  if (desktop) return; // coberto por programa/testes
  try {
    await dbPut('_selfcheck', { id: '__selfcheck__', value: 42 });
    const read = await dbGet('_selfcheck', '__selfcheck__');
    console.assert(read && read.value === 42, 'ASSERT FAIL: dbPut/dbGet roundtrip');
    await dbDelete('_selfcheck', '__selfcheck__');
    console.assert(await dbGet('_selfcheck', '__selfcheck__') === null, 'ASSERT FAIL: dbDelete não removeu o registro');
    console.log('[self-check] IndexedDB OK');
  } catch (err) {
    console.error('[self-check] IndexedDB FAILED', err);
  }
})();

/* === SECTION: DADOS (normalização) ===
   Todo registro que entra no app (IndexedDB ou backup importado) passa por aqui:
   ids no formato esperado, enums da lista permitida, números finitos, fotos só Blob. */
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const isValidId = (value) => typeof value === 'string' && ID_RE.test(value);

function cleanString(value, max = 300) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cleanNumber(value, { min = 0, max = 1e12, int = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  const clamped = Math.min(max, Math.max(min, n));
  return int ? Math.round(clamped) : clamped;
}

function cleanEnum(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function cleanCoords(value) {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [lat, lng] = value.map((v) => typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

function cleanTimestamp(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function cleanPhotos(value) {
  return Array.isArray(value) ? value.filter((b) => b instanceof Blob || isPhotoFile(b)) : [];
}

function normalizeAddress(raw) {
  const a = raw && typeof raw === 'object' ? raw : {};
  return {
    street: cleanString(a.street, 200),
    number: cleanString(a.number, 20),
    neighborhood: cleanString(a.neighborhood, 120),
    city: cleanString(a.city, 120),
    complement: cleanString(a.complement, 120)
  };
}

function normalizeProperty(raw) {
  if (!raw || typeof raw !== 'object' || !isValidId(raw.id)) return null;
  const now = Date.now();
  const isLaunch = raw.isLaunch === true;
  const totalUnits = isLaunch ? cleanNumber(raw.totalUnits, { int: true, max: 100000 }) : 0;
  const floor = toNumberOrNull(raw.floor);
  const createdAt = cleanTimestamp(raw.createdAt, now);
  const updatedAt = cleanTimestamp(raw.updatedAt, createdAt);
  return {
    id: raw.id,
    label: cleanString(raw.label, 120),
    status: cleanEnum(raw.status, STATUS_OPTIONS, 'disponivel'),
    dealType: cleanEnum(raw.dealType, DEAL_TYPES, 'venda'),
    unitType: cleanEnum(raw.unitType, UNIT_TYPES, 'casa'),
    salePrice: cleanNumber(raw.salePrice),
    rentPrice: cleanNumber(raw.rentPrice),
    constructedArea: cleanNumber(raw.constructedArea, { max: 1e7 }),
    landArea: cleanNumber(raw.landArea, { max: 1e8 }),
    rooms: cleanNumber(raw.rooms, { int: true, max: 999 }),
    suites: cleanNumber(raw.suites, { int: true, max: 999 }),
    bathrooms: cleanNumber(raw.bathrooms, { int: true, max: 999 }),
    parkingSpaces: cleanNumber(raw.parkingSpaces, { int: true, max: 999 }),
    floor: floor === null ? null : Math.round(Math.min(300, Math.max(-20, floor))),
    furnished: cleanEnum(raw.furnished, FURNISHED_OPTIONS, 'não'),
    petsAllowed: raw.petsAllowed === true || raw.petsAllowed === 'true',
    isLaunch,
    totalUnits,
    availableUnits: isLaunch ? Math.min(totalUnits, cleanNumber(raw.availableUnits, { int: true, max: 100000 })) : 0,
    address: normalizeAddress(raw.address),
    coordinates: cleanCoords(raw.coordinates),
    agentResponsible: cleanString(raw.agentResponsible, 120),
    condoId: isValidId(raw.condoId) ? raw.condoId : null,
    notes: cleanString(raw.notes, 5000),
    photos: cleanPhotos(raw.photos),
    createdAt,
    updatedAt,
    statusChangedAt: cleanTimestamp(raw.statusChangedAt, updatedAt)
  };
}

function normalizeCondo(raw) {
  if (!raw || typeof raw !== 'object' || !isValidId(raw.id)) return null;
  const condo = {
    id: raw.id,
    name: cleanString(raw.name, 120) || 'Condomínio sem nome',
    address: normalizeAddress(raw.address),
    coordinates: cleanCoords(raw.coordinates),
    description: cleanString(raw.description, 2000),
    photos: cleanPhotos(raw.photos),
    monthlyFee: cleanNumber(raw.monthlyFee),
    agencyRequestedAt: cleanTimestamp(raw.agencyRequestedAt, null)
  };
  CONDO_AMENITIES.forEach((k) => { condo[k] = raw[k] === true; });
  return condo;
}

(function selfCheckNormalize() {
  console.assert(normalizeProperty({ id: "x'); alert(1);//" }) === null, 'ASSERT FAIL: normalizeProperty deveria recusar id com aspas');
  const p = normalizeProperty({ id: 'p_1', status: '<b>', dealType: 'aluguel', rooms: '3', salePrice: 'abc', coordinates: ['-27.6', -48.6], photos: [{}], petsAllowed: 'true' });
  console.assert(p.status === 'disponivel' && p.dealType === 'aluguel', 'ASSERT FAIL: normalizeProperty enums');
  console.assert(p.rooms === 3 && p.salePrice === 0, 'ASSERT FAIL: normalizeProperty números');
  console.assert(p.coordinates[0] === -27.6 && p.photos.length === 0 && p.petsAllowed === true, 'ASSERT FAIL: normalizeProperty coords/fotos/pet');
  console.assert(cleanCoords([null, 1]) === null && cleanCoords([95, 0]) === null, 'ASSERT FAIL: cleanCoords');
  const c = normalizeCondo({ id: 'c_1', name: '', pool: 'yes', gym: true });
  console.assert(c.name === 'Condomínio sem nome' && c.pool === false && c.gym === true, 'ASSERT FAIL: normalizeCondo');
  console.log('[self-check] Normalização OK');
})();

/* === SECTION: LOGIC === */
function validateProperty(property) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  if (!property.unitType) add('unitType', 'Escolha o tipo de imóvel.');
  if (!property.dealType) add('dealType', 'Escolha o negócio (venda ou aluguel).');
  if (property.dealType !== 'aluguel' && !(property.salePrice > 0)) add('salePrice', 'Informe o preço de venda.');
  if (property.dealType !== 'venda' && !(property.rentPrice > 0)) add('rentPrice', 'Informe o preço de aluguel.');
  if (!property.address || !property.address.street) add('street', 'Informe a rua.');
  if (!cleanCoords(property.coordinates)) add('coordinates', 'Defina a posição: clique no mapa ou use "Localizar endereço no mapa".');
  if (property.isLaunch && !(property.totalUnits > 0)) add('totalUnits', 'Lançamento precisa de total de unidades maior que zero.');
  if (property.isLaunch && (property.availableUnits < 0 || property.availableUnits > property.totalUnits)) add('availableUnits', 'Unidades disponíveis deve ficar entre 0 e o total.');
  return errors;
}

function defaultFilters() {
  return {
    dealType: 'ambos', unitTypes: [], status: [],
    priceMin: null, priceMax: null,
    roomsMin: null, suitesMin: null, bathroomsMin: null, parkingMin: null,
    areaMin: null, areaMax: null,
    furnished: 'qualquer', petsAllowed: 'qualquer',
    neighborhood: '', agentResponsible: '', amenities: [], query: ''
  };
}

const NUMERIC_FILTERS = ['priceMin', 'priceMax', 'roomsMin', 'suitesMin', 'bathroomsMin', 'parkingMin', 'areaMin', 'areaMax'];

// campo numérico apagado chega como ''; '' virava 0 nas comparações e
// "preço máx" vazio escondia todos os imóveis. Aqui vazio/ inválido vira null (= sem filtro).
function cleanFilters(raw) {
  const out = { ...defaultFilters(), ...(raw || {}) };
  NUMERIC_FILTERS.forEach((k) => { out[k] = toNumberOrNull(out[k]); });
  ['neighborhood', 'agentResponsible', 'query'].forEach((k) => { out[k] = typeof out[k] === 'string' ? out[k].trim() : ''; });
  ['unitTypes', 'status', 'amenities'].forEach((k) => { out[k] = Array.isArray(out[k]) ? [...out[k]] : []; });
  return out;
}

function queryTokens(query) {
  return normalizeText(query).split(/\s+/).filter(Boolean);
}

function propertySearchText(property, condosById) {
  const addr = property.address || {};
  const condo = property.condoId ? condosById[property.condoId] : null;
  return normalizeText([
    property.label, addr.street, addr.number, addr.neighborhood, addr.city, addr.complement,
    property.agentResponsible, UNIT_TYPE_LABELS[property.unitType], condo && condo.name
  ].filter(Boolean).join(' '));
}

function matchesFilters(property, condosById, rawFilters) {
  const filters = cleanFilters(rawFilters);
  if (filters.dealType !== 'ambos' && property.dealType !== 'venda_e_aluguel' && property.dealType !== filters.dealType) return false;
  if (filters.unitTypes.length && !filters.unitTypes.includes(property.unitType)) return false;
  if (filters.status.length && !filters.status.includes(property.status)) return false;
  if (filters.priceMin != null || filters.priceMax != null) {
    const inRange = (price) => price > 0 && (filters.priceMin == null || price >= filters.priceMin) && (filters.priceMax == null || price <= filters.priceMax);
    const deal = filters.dealType === 'ambos' ? property.dealType : filters.dealType;
    const relevantPrices = deal === 'aluguel' ? [property.rentPrice]
      : deal === 'venda' ? [property.salePrice]
      : [property.salePrice, property.rentPrice];
    if (!relevantPrices.some(inRange)) return false;
  }
  if (filters.roomsMin != null && (property.rooms || 0) < filters.roomsMin) return false;
  if (filters.suitesMin != null && (property.suites || 0) < filters.suitesMin) return false;
  if (filters.bathroomsMin != null && (property.bathrooms || 0) < filters.bathroomsMin) return false;
  if (filters.parkingMin != null && (property.parkingSpaces || 0) < filters.parkingMin) return false;
  if (filters.areaMin != null && (property.constructedArea || 0) < filters.areaMin) return false;
  if (filters.areaMax != null && (property.constructedArea || 0) > filters.areaMax) return false;
  if (filters.furnished !== 'qualquer' && property.furnished !== filters.furnished) return false;
  if (filters.petsAllowed !== 'qualquer' && String(property.petsAllowed) !== filters.petsAllowed) return false;
  const addr = property.address || {};
  if (filters.neighborhood && !normalizeText(addr.neighborhood).includes(normalizeText(filters.neighborhood))) return false;
  if (filters.agentResponsible && !normalizeText(property.agentResponsible).includes(normalizeText(filters.agentResponsible))) return false;
  const tokens = queryTokens(filters.query);
  if (tokens.length) {
    const haystack = propertySearchText(property, condosById);
    if (!tokens.every((t) => haystack.includes(t))) return false;
  }
  if (filters.amenities.length) {
    const condo = property.condoId ? condosById[property.condoId] : null;
    if (!condo) return false;
    if (!filters.amenities.every((amenity) => condo[amenity])) return false;
  }
  return true;
}

(function selfCheckLogic() {
  console.assert(formatCurrency(1200000) === 'R$ 1.200.000,00', 'ASSERT FAIL: formatCurrency básico');
  console.assert(formatCurrency(null) === 'R$ 0,00', 'ASSERT FAIL: formatCurrency null');

  const okProp = { unitType: 'casa', dealType: 'venda', salePrice: 500000, address: { street: 'Rua X' }, coordinates: [-27.6, -48.6] };
  console.assert(validateProperty(okProp).length === 0, 'ASSERT FAIL: validateProperty deveria aceitar imóvel válido');
  const badProp = { unitType: '', dealType: '', salePrice: 0, address: {}, coordinates: null };
  console.assert(validateProperty(badProp).length === 6, 'ASSERT FAIL: validateProperty deveria acusar 6 erros, achou ' + validateProperty(badProp).length);
  console.assert(validateProperty({ ...okProp, coordinates: [NaN, NaN] }).some((e) => e.field === 'coordinates'), 'ASSERT FAIL: validateProperty deveria recusar coordenadas NaN');

  const launchPropOk = { ...okProp, isLaunch: true, totalUnits: 40, availableUnits: 40 };
  console.assert(validateProperty(launchPropOk).length === 0, 'ASSERT FAIL: validateProperty deveria aceitar lançamento válido');
  const launchPropBadTotal = { ...okProp, isLaunch: true, totalUnits: 0, availableUnits: 0 };
  console.assert(validateProperty(launchPropBadTotal).length === 1, 'ASSERT FAIL: validateProperty deveria rejeitar lançamento sem total de unidades');
  const launchPropBadAvailable = { ...okProp, isLaunch: true, totalUnits: 10, availableUnits: 15 };
  console.assert(validateProperty(launchPropBadAvailable).length === 1, 'ASSERT FAIL: validateProperty deveria rejeitar disponíveis maior que o total');

  const baseFilters = defaultFilters();
  const propA = { dealType: 'venda', unitType: 'casa', status: 'disponivel', salePrice: 500000, rentPrice: 0, rooms: 3, suites: 1, bathrooms: 2, parkingSpaces: 2, constructedArea: 120, furnished: 'não', petsAllowed: true, address: { neighborhood: 'Capoeiras' }, agentResponsible: 'Ana', condoId: null };
  console.assert(matchesFilters(propA, {}, baseFilters) === true, 'ASSERT FAIL: matchesFilters deveria aceitar sem filtros ativos');
  console.assert(matchesFilters(propA, {}, { ...baseFilters, unitTypes: ['apartamento'] }) === false, 'ASSERT FAIL: matchesFilters deveria rejeitar tipo diferente');
  console.assert(matchesFilters(propA, {}, { ...baseFilters, priceMin: 600000 }) === false, 'ASSERT FAIL: matchesFilters deveria rejeitar preço abaixo do mínimo');
  console.assert(matchesFilters(propA, {}, { ...baseFilters, roomsMin: 2 }) === true, 'ASSERT FAIL: matchesFilters deveria aceitar quartos suficientes');
  console.assert(matchesFilters(propA, {}, { ...baseFilters, priceMax: '', areaMax: '' }) === true, 'ASSERT FAIL: campo numérico apagado (\'\') não pode filtrar');

  const propRental = { ...propA, dealType: 'aluguel', salePrice: 0, rentPrice: 2500 };
  console.assert(!matchesFilters({ ...propA, rentPrice: 2500 }, {}, { priceMax: 3000 }), 'ASSERT FAIL: venda exclusiva não deve casar pelo aluguel antigo');
  console.assert(!matchesFilters({ ...propRental, salePrice: 500000 }, {}, { priceMin: 400000 }), 'ASSERT FAIL: aluguel exclusivo não deve casar pelo preço de venda antigo');
  console.assert(matchesFilters(propRental, {}, { ...baseFilters, priceMin: 2000, priceMax: 3000 }) === true, 'ASSERT FAIL: matchesFilters (ambos) deveria aceitar aluguel dentro da faixa de preço via rentPrice');
  console.assert(matchesFilters(propRental, {}, { ...baseFilters, priceMin: 2000, priceMax: 3000, dealType: 'venda' }) === false, 'ASSERT FAIL: matchesFilters (venda) não deveria considerar rentPrice');
  const propAgent = { ...propA, agentResponsible: 'Ana Paula' };
  console.assert(matchesFilters(propAgent, {}, { ...baseFilters, agentResponsible: 'ana' }) === true, 'ASSERT FAIL: matchesFilters agentResponsible deveria ser case-insensitive e parcial');

  const propQuery = { ...propA, label: 'Casa dos Sonhos', address: { neighborhood: 'Coqueiros', street: 'Rua João Alfa', city: 'Florianópolis' } };
  console.assert(matchesFilters(propQuery, {}, { ...baseFilters, query: 'sonhos' }) === true, 'ASSERT FAIL: matchesFilters query deveria achar por apelido');
  console.assert(matchesFilters(propQuery, {}, { ...baseFilters, query: 'joao alfa' }) === true, 'ASSERT FAIL: matchesFilters query deveria ignorar acento');
  console.assert(matchesFilters(propQuery, {}, { ...baseFilters, query: 'coqueiros casa' }) === true, 'ASSERT FAIL: matchesFilters query deveria casar várias palavras em qualquer ordem');
  console.assert(matchesFilters(propQuery, {}, { ...baseFilters, query: 'inexistente' }) === false, 'ASSERT FAIL: matchesFilters query não deveria achar termo ausente');

  const condosById = { condo1: { name: 'Ed. Atlântico', pool: true, gym: false } };
  const propB = { ...propA, condoId: 'condo1' };
  console.assert(matchesFilters(propB, condosById, { ...baseFilters, amenities: ['pool'] }) === true, 'ASSERT FAIL: matchesFilters deveria aceitar amenidade presente');
  console.assert(matchesFilters(propB, condosById, { ...baseFilters, amenities: ['gym'] }) === false, 'ASSERT FAIL: matchesFilters deveria rejeitar amenidade ausente');
  console.assert(matchesFilters(propB, condosById, { ...baseFilters, query: 'atlantico' }) === true, 'ASSERT FAIL: matchesFilters query deveria achar pelo nome do condomínio');

  console.assert(UNIT_TYPES.every((t) => typeof TYPE_ICONS[t] === 'string' && TYPE_ICONS[t].length > 0), 'ASSERT FAIL: TYPE_ICONS deveria ter ícone para todos os UNIT_TYPES');
  console.assert(new Set(UNIT_TYPES.map((t) => TYPE_ICONS[t])).size === UNIT_TYPES.length, 'ASSERT FAIL: TYPE_ICONS deveria ter ícone distinto por tipo (achou duplicata)');

  console.log('[self-check] Lógica de negócio OK');
})();

/* === SECTION: UI (avisos e confirmação) === */
// substitui alert(): aviso não bloqueante, com ação opcional (ex.: Desfazer)
function toast(message, { type = 'info', action = null, duration = 5000 } = {}) {
  const host = $('toaster');
  if (!host) { console.warn(message); return () => {}; }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  if (type === 'error') el.setAttribute('role', 'alert');
  const text = document.createElement('span');
  text.className = 'toast-text';
  text.textContent = message;
  el.append(text);
  let timer;
  const dismiss = () => {
    clearTimeout(timer);
    if (!el.isConnected) return;
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 180);
  };
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { dismiss(); action.onClick(); });
    el.append(btn);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', 'Fechar aviso');
  close.textContent = '×';
  close.addEventListener('click', dismiss);
  el.append(close);
  host.append(el);
  while (host.children.length > 3) host.firstElementChild.remove();
  timer = setTimeout(dismiss, duration);
  el.addEventListener('mouseenter', () => clearTimeout(timer));
  el.addEventListener('mouseleave', () => { timer = setTimeout(dismiss, 2500); });
  return dismiss;
}

// substitui confirm(): <dialog> nativo, Esc cancela, devolve Promise<boolean>
function confirmDialog({ title, message = '', confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false }) {
  const dlg = $('confirmDialog');
  if (!dlg || typeof dlg.showModal !== 'function') return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  $('confirmTitle').textContent = title;
  $('confirmMessage').textContent = message;
  $('confirmMessage').hidden = !message;
  $('confirmOk').textContent = confirmLabel;
  $('confirmCancel').textContent = cancelLabel;
  $('confirmOk').classList.toggle('danger', danger);
  dlg.returnValue = '';
  return new Promise((resolve) => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    dlg.showModal();
    $('confirmCancel').focus();
  });
}

/* === SECTION: STATE === */
const appState = { properties: [], condos: [], condosById: {}, addMode: false, editingPropertyId: null, mapMode: 'unidade', loaded: false };
let lastFilters = defaultFilters();

function findProperty(id) {
  return appState.properties.find((p) => p.id === id) || null;
}

function notifyPropertiesUpdated() {
  window.dispatchEvent(new CustomEvent('properties-updated'));
}

// preferências de interface (não dados): largura da lateral, modo do mapa, posição, camadas
const PREFS_KEY = 'mapaImoveis:prefs';
const prefs = (() => {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
})();

function savePrefs(patch) {
  Object.assign(prefs, patch);
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* navegação privada: segue sem guardar */ }
}

/* === SECTION: MAP === */
// folga para o popup não abrir por baixo do zoom (inferior direito)
const POPUP_OPTIONS = { autoPanPaddingTopLeft: [16, 16], autoPanPaddingBottomRight: [64, 16] };
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const BASE_LAYER_NAMES = { vetorial: 'Mapa Bailiot', osm: 'OpenStreetMap' };
const VECTOR_LOAD_TIMEOUT_MS = 8000;
let map, markersLayer, condoMarkersLayer;
const markersById = Object.create(null);
const condoMarkersById = Object.create(null);

function initialMapView() {
  const v = prefs.mapView;
  if (v && Number.isFinite(v.lat) && Number.isFinite(v.lng) && Number.isFinite(v.zoom)) {
    return [[v.lat, v.lng], Math.min(19, Math.max(3, v.zoom))];
  }
  return [MAP_CENTER, MAP_ZOOM];
}

function supportsWebGl() {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch { return false; }
}

// mapa vetorial no estilo da marca (mapa-estilo.js + MapLibre); null se o navegador não der conta
function createVectorBase() {
  if (typeof MAP_STYLE === 'undefined' || !window.maplibregl || typeof L.maplibreGL !== 'function' || !supportsWebGl()) return null;
  try {
    return L.maplibreGL({ style: MAP_STYLE });
  } catch (err) {
    console.warn('[mapa] vetorial indisponível, usando OpenStreetMap', err);
    return null;
  }
}

// etiqueta creme atrás dos nomes de bairro: o meio estica com o texto, os cantos ficam
function addLabelPill(gl) {
  const size = 40;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = 'rgba(240, 230, 216, .94)';
  ctx.beginPath();
  ctx.roundRect(1, 1, size - 2, size - 2, 14);
  ctx.fill();
  const middle = [[16, 24]];
  gl.addImage('etiqueta', ctx.getImageData(0, 0, size, size), { pixelRatio: 2, stretchX: middle, stretchY: middle, content: [6, 6, 34, 34] });
}

// se nenhum tile vetorial chegar (servidor fora, rede bloqueada, GPU recusada), troca pelo OSM raster
function watchVectorBase(vectorLayer, onFail) {
  const gl = vectorLayer.getMaplibreMap && vectorLayer.getMaplibreMap();
  if (!gl) { onFail('sem contexto do MapLibre'); return; }
  gl.on('styleimagemissing', (e) => { if (e.id === 'etiqueta' && !gl.hasImage('etiqueta')) addLabelPill(gl); });
  let tileSeen = false;
  let failed = false;
  let timer = null;
  const fail = (reason) => {
    if (tileSeen || failed) return;
    failed = true;
    clearTimeout(timer);
    onFail(reason);
  };
  timer = setTimeout(() => fail('tempo esgotado'), VECTOR_LOAD_TIMEOUT_MS);
  gl.on('sourcedata', (e) => { if (e.tile && !tileSeen) { tileSeen = true; clearTimeout(timer); } });
  gl.on('error', (e) => fail(e && e.error ? e.error.message : 'erro'));
}

let vectorBaseWorks = false; // o mapa do cadastro usa a mesma base que deu certo no principal

function createRasterBase() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: OSM_ATTRIBUTION, maxZoom: 19, className: 'osm-tiles' });
}

function swapToRaster(target, vectorLayer, rasterLayer) {
  if (!target.hasLayer(vectorLayer)) return;
  rasterLayer.addTo(target);
  // o plugin pode ter um redesenho agendado para o próximo quadro: para de ouvir o mapa e só sai depois dele
  target.off(vectorLayer.getEvents(), vectorLayer);
  requestAnimationFrame(() => requestAnimationFrame(() => target.removeLayer(vectorLayer)));
}

function initBaseLayers() {
  const rasterLayer = createRasterBase();
  const satelliteLayer = L.tileLayer.wms('https://geofloripa.pmf.sc.gov.br/geoserver/Geoportal/ows', {
    layers: '201601MUN',
    format: 'image/png',
    transparent: true,
    version: '1.3.0',
    attribution: 'Ortomosaico 2016 &copy; IPUF/PMF Florianópolis',
    maxZoom: 19
  });
  const vectorLayer = createVectorBase();
  const bases = vectorLayer
    ? { [BASE_LAYER_NAMES.vetorial]: vectorLayer, [BASE_LAYER_NAMES.osm]: rasterLayer }
    : { [BASE_LAYER_NAMES.osm]: rasterLayer };
  const control = L.control.layers(bases, { 'Satélite (2016)': satelliteLayer }).addTo(map);
  $('layersSlot').append(control.getContainer()); // fica na barra do cartão, não em cima do mapa
  const startOnVector = vectorLayer && prefs.baseLayer !== 'osm';
  const fallBack = (reason) => {
    console.warn(`[mapa] vetorial falhou (${reason}); usando OpenStreetMap`);
    control.removeLayer(vectorLayer);
    vectorBaseWorks = false;
    swapToRaster(map, vectorLayer, rasterLayer);
  };
  vectorBaseWorks = !!startOnVector;
  if (startOnVector) {
    vectorLayer.addTo(map);
    watchVectorBase(vectorLayer, fallBack);
  } else {
    rasterLayer.addTo(map);
  }
  map.on('baselayerchange', (e) => {
    vectorBaseWorks = e.layer === vectorLayer;
    savePrefs({ baseLayer: e.layer === rasterLayer ? 'osm' : 'vetorial' });
    if (e.layer === vectorLayer) watchVectorBase(vectorLayer, fallBack);
  });
}

function initMap() {
  const [center, zoom] = initialMapView();
  // camada vetorial não é GridLayer e não informa zoom máximo ao Leaflet: limite explícito
  map = L.map('map', { zoomControl: false, minZoom: 3, maxZoom: 19 }).setView(center, zoom);
  // popup nunca mais alto que o mapa (celular baixo: botões ficavam fora da tela); sobra rola por dentro
  map.on('popupopen', (e) => {
    const maxHeight = Math.max(160, map.getSize().y - 70);
    if (e.popup.options.maxHeight !== maxHeight) { e.popup.options.maxHeight = maxHeight; e.popup.update(); }
  });
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
  initBaseLayers();
  markersLayer = L.layerGroup().addTo(map);
  condoMarkersLayer = L.layerGroup();
  map.on('moveend', debounce(() => {
    const c = map.getCenter();
    savePrefs({ mapView: { lat: Number(c.lat.toFixed(5)), lng: Number(c.lng.toFixed(5)), zoom: map.getZoom() } });
  }, 500));
}

function flyTo(latlng, zoom) {
  if (reduceMotion.matches) map.setView(latlng, zoom);
  else map.flyTo(latlng, zoom, { duration: 0.6 });
}

// abre o popup depois do voo; se o mapa já está lá, moveend não dispara, então abre direto
function focusMarker(marker, zoom = 16) {
  const target = marker.getLatLng();
  if (map.getZoom() === zoom && map.getCenter().distanceTo(target) < 5) { marker.openPopup(); return; }
  map.once('moveend', () => marker.openPopup());
  flyTo(target, zoom);
}

/* === SECTION: POI (amenidades OSM) === */
const poiLayersByCategory = {};
const poiEnabled = Object.fromEntries(AMENITY_POI_CATEGORIES.map((c) => [c.key, !(prefs.poiDisabled || []).includes(c.key)]));
let lastPoiBounds = null;
let poiFetchTimer = null;
let poiController = null;

function initPoiLayers() {
  AMENITY_POI_CATEGORIES.forEach((c) => { poiLayersByCategory[c.key] = L.layerGroup(); });
}

function buildPoiQuery(bbox) {
  const clauses = AMENITY_POI_CATEGORIES.map((c) =>
    `node["${c.osmKey}"="${c.osmValue}"](${bbox});way["${c.osmKey}"="${c.osmValue}"](${bbox});`
  ).join('');
  return `[out:json][timeout:25];(${clauses});out center tags;`;
}

function categoryForTags(tags) {
  return AMENITY_POI_CATEGORIES.find((c) => tags && tags[c.osmKey] === c.osmValue) || null;
}

function renderPoiElements(elements) {
  AMENITY_POI_CATEGORIES.forEach((c) => poiLayersByCategory[c.key].clearLayers());
  elements.forEach((el) => {
    const cat = categoryForTags(el.tags);
    if (!cat) return;
    const lat = el.lat ?? (el.center && el.center.lat);
    const lon = el.lon ?? (el.center && el.center.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const marker = L.circleMarker([lat, lon], { radius: 6, color: '#fff', weight: 2, fillColor: cat.color, fillOpacity: 1 });
    if (el.tags.name) marker.bindTooltip(escapeHtml(el.tags.name));
    marker.addTo(poiLayersByCategory[cat.key]);
  });
}

// camada aparece só se a categoria está ligada E o zoom permite. Antes, afastar o zoom
// apagava os pontos e o cache de área impedia de buscar de novo: amenidades sumiam de vez.
function syncPoiLayers() {
  const zoomOk = map.getZoom() >= POI_MIN_ZOOM;
  AMENITY_POI_CATEGORIES.forEach((c) => {
    const layer = poiLayersByCategory[c.key];
    const want = zoomOk && poiEnabled[c.key];
    if (want && !map.hasLayer(layer)) layer.addTo(map);
    if (!want && map.hasLayer(layer)) layer.remove();
  });
}

function setPoiStatus(status) {
  const el = $('amenityStatus');
  const messages = {
    zoom: 'Aproxime o mapa para ver os pontos de interesse.',
    loading: 'Buscando pontos de interesse na área...',
    error: 'Não foi possível carregar os pontos de interesse. Mova o mapa para tentar de novo.'
  };
  el.textContent = messages[status] || '';
  el.hidden = !messages[status];
  el.classList.toggle('is-error', status === 'error');
}

async function fetchAndRenderPois() {
  syncPoiLayers();
  if (poiController) { poiController.abort(); poiController = null; }
  if (map.getZoom() < POI_MIN_ZOOM) {
    setPoiStatus('zoom');
    return;
  }
  const bounds = map.getBounds();
  if (lastPoiBounds && lastPoiBounds.contains(bounds)) { setPoiStatus('idle'); return; }
  poiController = new AbortController();
  const { signal } = poiController;
  const padded = bounds.pad(0.3);
  const bbox = `${padded.getSouth()},${padded.getWest()},${padded.getNorth()},${padded.getEast()}`;
  setPoiStatus('loading');
  try {
    const res = await fetch(POI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(buildPoiQuery(bbox)),
      signal
    });
    if (!res.ok) throw new Error('Overpass HTTP ' + res.status);
    const data = await res.json();
    if (signal.aborted) return;
    if (data.remark || !Array.isArray(data.elements)) throw new Error('Resposta incompleta do Overpass');
    renderPoiElements(data.elements);
    lastPoiBounds = padded;
    setPoiStatus('idle');
  } catch (err) {
    if (signal.aborted) return;
    console.error('[POI] falha ao buscar amenidades', err);
    setPoiStatus('error');
  }
}

function renderAmenityLegend() {
  $('amenityItems').innerHTML = AMENITY_POI_CATEGORIES.map((c) => `
    <button type="button" class="amenity-legend-item${poiEnabled[c.key] ? '' : ' off'}" data-key="${escapeHtml(c.key)}" aria-pressed="${poiEnabled[c.key]}">
      <span class="amenity-legend-dot" style="background:${escapeHtml(c.color)};"></span>${escapeHtml(c.label)}
    </button>`).join('');
}

function togglePoiCategory(key) {
  if (!(key in poiEnabled)) return;
  poiEnabled[key] = !poiEnabled[key];
  syncPoiLayers();
  savePrefs({ poiDisabled: Object.keys(poiEnabled).filter((k) => !poiEnabled[k]) });
}

(function selfCheckPoi() {
  console.assert(AMENITY_POI_CATEGORIES.length === 8, 'ASSERT FAIL: deveria ter 8 categorias de amenidade');
  console.assert(new Set(AMENITY_POI_CATEGORIES.map((c) => c.key)).size === 8, 'ASSERT FAIL: chaves de categoria deveriam ser únicas');
  const q = buildPoiQuery('1,2,3,4');
  console.assert(q.includes('node["shop"="supermarket"](1,2,3,4)'), 'ASSERT FAIL: buildPoiQuery deveria montar cláusula de mercado');
  console.assert(q.includes('way["leisure"="park"](1,2,3,4)'), 'ASSERT FAIL: buildPoiQuery deveria incluir way de parque');
  console.assert(categoryForTags({ amenity: 'pharmacy' }).key === 'farmacias', 'ASSERT FAIL: categoryForTags deveria achar farmácia');
  console.assert(categoryForTags({ shop: 'bakery' }).key === 'padarias', 'ASSERT FAIL: categoryForTags deveria achar padaria');
  console.assert(categoryForTags({ amenity: 'bogus' }) === null, 'ASSERT FAIL: categoryForTags deveria retornar null pra tag desconhecida');
  console.assert(categoryForTags(null) === null, 'ASSERT FAIL: categoryForTags deveria aceitar tags undefined sem lançar erro');
  console.log('[self-check] Amenidades (POI) OK');
})();

/* === SECTION: CONDOS (mapa por prédio) === */
function condoFillPercent(condoId, properties) {
  const linked = properties.filter((p) => p.condoId === condoId);
  if (!linked.length) return null;
  const filled = linked.filter((p) => p.status === 'vendido' || p.status === 'alugado').length;
  return Math.round((filled / linked.length) * 100);
}

function fillBadgeColor(pct) {
  if (pct < 34) return 'var(--warn-fg)';
  if (pct < 67) return 'var(--mid-fg)';
  return 'var(--ok-fg)';
}

function condoMatchesFilters(condo, rawFilters) {
  const filters = cleanFilters(rawFilters);
  const addr = condo.address || {};
  if (filters.neighborhood && !normalizeText(addr.neighborhood).includes(normalizeText(filters.neighborhood))) return false;
  if (filters.amenities.length && !filters.amenities.every((amenity) => condo[amenity])) return false;
  const tokens = queryTokens(filters.query);
  if (tokens.length) {
    const haystack = normalizeText([condo.name, addr.street, addr.number, addr.neighborhood, addr.city].filter(Boolean).join(' '));
    if (!tokens.every((t) => haystack.includes(t))) return false;
  }
  return true;
}

function buildCondoMarkerIcon(condo, pct) {
  const photo = photoUrls(condo)[0];
  const photoHtml = photo
    ? `<img src="${escapeHtml(photo)}" class="condo-pin-photo" alt="">`
    : `<div class="condo-pin-photo condo-pin-photo-empty">${ICONS.building}</div>`;
  const html = `<div class="condo-pin">
      <span class="condo-pin-badge" style="background:${fillBadgeColor(pct)};">${Number(pct)}%</span>
      ${photoHtml}
    </div>`;
  return L.divIcon({ className: 'condo-pin-wrap', html, iconSize: [52, 64], iconAnchor: [26, 60], popupAnchor: [0, -56] });
}

function buildCondoPopupHtml(condo) {
  const urls = photoUrls(condo);
  const activeAmenities = CONDO_AMENITIES.filter((k) => condo[k]);
  const units = appState.properties.filter((p) => p.condoId === condo.id);
  const galleryHtml = urls.length
    ? `<div class="condo-popup-gallery" data-idx="0">
        <img src="${escapeHtml(urls[0])}" class="condo-popup-photo" alt="Foto do prédio ${escapeHtml(condo.name)}">
        ${urls.length > 1 ? `
          <button type="button" class="condo-popup-gallery-prev" data-action="condo-gallery" data-delta="-1" aria-label="Foto anterior">‹</button>
          <button type="button" class="condo-popup-gallery-next" data-action="condo-gallery" data-delta="1" aria-label="Próxima foto">›</button>` : ''}
      </div>`
    : `<div class="condo-popup-photo condo-popup-photo-empty">${ICONS.building}</div>`;
  const amenitiesHtml = activeAmenities.length
    ? `<div class="condo-popup-section"><h4>Condomínio</h4><div class="condo-popup-amenities">${activeAmenities.map((k) => `<span>${AMENITY_CHECK_ICON}${escapeHtml(AMENITY_LABELS[k])}</span>`).join('')}</div></div>`
    : '';
  const unitsHtml = `<div class="condo-popup-section"><h4>Unidades agenciadas</h4>${
    units.length
      ? `<div class="condo-popup-units">${units.map((u) => `
          <div class="condo-popup-unit">
            <button type="button" class="condo-popup-unit-info" data-action="detail" data-id="${escapeHtml(u.id)}">
              <strong>${escapeHtml(priceLabelFor(u))}</strong>
              <span>${escapeHtml(UNIT_TYPE_LABELS[u.unitType] || u.unitType)}${u.rooms ? ` · ${Number(u.rooms)}q` : ''} · ${escapeHtml(STATUS_LABELS[u.status] || u.status)}</span>
            </button>
            ${u.salePrice > 0 ? `<button type="button" class="condo-popup-unit-sim" data-action="simulate" data-id="${escapeHtml(u.id)}" title="Simular financiamento" aria-label="Simular financiamento">R$</button>` : ''}
          </div>`).join('')}</div>`
      : '<p class="condo-popup-empty">Nenhuma unidade agenciada neste prédio.</p>'
  }</div>`;
  const agencyNote = condo.agencyRequestedAt
    ? `<p class="condo-popup-note">Agenciamento registrado em ${escapeHtml(formatDate(condo.agencyRequestedAt))}.</p>`
    : '';
  return `
    <div class="condo-popup" data-condo-id="${escapeHtml(condo.id)}">
      ${galleryHtml}
      <div class="condo-popup-body">
        <strong class="condo-popup-name">${escapeHtml(condo.name)}</strong>
        <div class="condo-popup-addr">${escapeHtml(formatAddress(condo.address))}</div>
        ${condo.monthlyFee > 0 ? `<div class="condo-popup-addr">Condomínio ${escapeHtml(formatPrice(condo.monthlyFee))}/mês</div>` : ''}
        ${condo.description ? `<div class="condo-popup-section"><h4>Sobre o prédio</h4><p>${escapeHtml(condo.description)}</p></div>` : ''}
        ${amenitiesHtml}
        ${unitsHtml}
        ${agencyNote}
        <button type="button" class="condo-popup-agenciar" data-action="agenciar" data-id="${escapeHtml(condo.id)}">Agenciar</button>
      </div>
    </div>`;
}

function condoGalleryStep(btn, delta) {
  const wrap = btn.closest('.condo-popup-gallery');
  const popup = btn.closest('.condo-popup');
  const condo = popup && appState.condosById[popup.dataset.condoId];
  if (!wrap || !condo) return;
  const urls = photoUrls(condo);
  if (!urls.length) return;
  const idx = (Number(wrap.dataset.idx) + delta + urls.length) % urls.length;
  wrap.dataset.idx = idx;
  wrap.querySelector('img').src = urls[idx];
}

async function registerAgencyRequest(condoId) {
  const condo = appState.condosById[condoId];
  if (!condo) return;
  const previous = condo.agencyRequestedAt;
  condo.agencyRequestedAt = Date.now();
  try {
    await dbPut('condos', condo);
    toast(`Agenciamento registrado para ${condo.name}.`, { type: 'ok' });
    const marker = condoMarkersById[condo.id];
    if (marker && marker.isPopupOpen()) marker.setPopupContent(buildCondoPopupHtml(condo));
  } catch (err) {
    condo.agencyRequestedAt = previous;
    console.error(err);
    toast('Não foi possível registrar o agenciamento. Tente de novo.', { type: 'error' });
  }
}

function upsertCondoMarker(condo) {
  const pct = condoFillPercent(condo.id, appState.properties);
  if (pct === null || !Array.isArray(condo.coordinates)) { removeCondoMarker(condo.id); return; }
  const existing = condoMarkersById[condo.id];
  if (existing) condoMarkersLayer.removeLayer(existing);
  const marker = L.marker(condo.coordinates, { icon: buildCondoMarkerIcon(condo, pct), title: condo.name });
  marker.bindPopup(() => buildCondoPopupHtml(condo), POPUP_OPTIONS);
  marker.addTo(condoMarkersLayer);
  condoMarkersById[condo.id] = marker;
}

function removeCondoMarker(id) {
  const marker = condoMarkersById[id];
  if (marker) { condoMarkersLayer.removeLayer(marker); delete condoMarkersById[id]; }
}

// preço, status, quartos etc. são da unidade: o prédio fica se tiver ao menos uma que passe
function condoHasMatchingUnit(condo) {
  const unitFilters = { ...lastFilters, query: '', neighborhood: '', amenities: [] };
  return appState.properties.some((p) => p.condoId === condo.id && matchesFilters(p, appState.condosById, unitFilters));
}

function renderCondoMarkers() {
  appState.condos.forEach((condo) => {
    if (!condoMatchesFilters(condo, lastFilters) || !condoHasMatchingUnit(condo)) { removeCondoMarker(condo.id); return; }
    upsertCondoMarker(condo);
  });
  Object.keys(condoMarkersById).forEach((id) => { if (!appState.condosById[id]) removeCondoMarker(id); });
}

function setMapMode(mode, { persist = true } = {}) {
  const next = mode === 'condominio' ? 'condominio' : 'unidade';
  appState.mapMode = next;
  $('mapModeToggle').querySelectorAll('button[data-mode]').forEach((b) => {
    const active = b.dataset.mode === next;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  if (next === 'condominio') {
    markersLayer.remove();
    renderCondoMarkers();
    condoMarkersLayer.addTo(map);
  } else {
    condoMarkersLayer.remove();
    markersLayer.addTo(map);
  }
  applyFilters(lastFilters); // a lista e a contagem acompanham o modo
  if (persist) savePrefs({ mapMode: next });
}

(function selfCheckCondoMarkers() {
  const props = [
    { condoId: 'c1', status: 'vendido' }, { condoId: 'c1', status: 'disponivel' },
    { condoId: 'c2', status: 'reservado' }
  ];
  console.assert(condoFillPercent('c1', props) === 50, 'ASSERT FAIL: condoFillPercent deveria calcular 50%');
  console.assert(condoFillPercent('c2', props) === 0, 'ASSERT FAIL: condoFillPercent deveria calcular 0% sem vendido/alugado');
  console.assert(condoFillPercent('c3', props) === null, 'ASSERT FAIL: condoFillPercent deveria retornar null sem unidades vinculadas');
  console.assert(fillBadgeColor(10) === 'var(--warn-fg)', 'ASSERT FAIL: fillBadgeColor baixo deveria ser warn');
  console.assert(fillBadgeColor(50) === 'var(--mid-fg)', 'ASSERT FAIL: fillBadgeColor médio deveria ser mid-fg');
  console.assert(fillBadgeColor(90) === 'var(--ok-fg)', 'ASSERT FAIL: fillBadgeColor alto deveria ser ok');
  const condoNoFilter = { name: 'Ed. Teste', address: { neighborhood: 'Centro' }, pool: true };
  console.assert(condoMatchesFilters(condoNoFilter, defaultFilters()) === true, 'ASSERT FAIL: condoMatchesFilters deveria aceitar sem filtros ativos');
  console.assert(condoMatchesFilters(condoNoFilter, { ...defaultFilters(), neighborhood: 'centro' }) === true, 'ASSERT FAIL: condoMatchesFilters neighborhood deveria ser case-insensitive e parcial');
  console.assert(condoMatchesFilters(condoNoFilter, { ...defaultFilters(), neighborhood: 'norte' }) === false, 'ASSERT FAIL: condoMatchesFilters deveria rejeitar bairro diferente');
  console.assert(condoMatchesFilters(condoNoFilter, { ...defaultFilters(), amenities: ['pool'] }) === true, 'ASSERT FAIL: condoMatchesFilters deveria aceitar amenidade presente');
  console.assert(condoMatchesFilters(condoNoFilter, { ...defaultFilters(), amenities: ['gym'] }) === false, 'ASSERT FAIL: condoMatchesFilters deveria rejeitar amenidade ausente');
  console.log('[self-check] Condomínio no mapa OK');
})();

/* === SECTION: ROUTES ===
   #/mapa · #/imoveis (o mesmo cartão, em grade) · #/painel · #/financiamento · #/imovel/<id>
   Recarregar mantém a tela; o botão Voltar do navegador funciona. */
const VIEW_IDS = { mapa: 'mapView', imoveis: 'mapView', painel: 'dashboardView', financiamento: 'financingView', imovel: 'detailView' };
const TAB_FOR_VIEW = { mapa: 'tabMap', imoveis: 'tabList', painel: 'tabDashboard', financiamento: 'tabFinancing' };
let currentRoute = { view: 'mapa', id: null };
let navigatedInApp = false;

function parseRoute(hash) {
  const m = /^#\/(mapa|imoveis|painel|financiamento|imovel)(?:\/([A-Za-z0-9_-]{1,80}))?$/.exec(hash || '');
  if (!m || (m[1] === 'imovel' && !m[2])) return { view: 'mapa', id: null };
  return { view: m[1], id: m[2] || null };
}

// troca a tela já (sem esperar o hashchange assíncrono) e registra no histórico
function navigate(hash) {
  navigatedInApp = true;
  // pushState marca a entrada como "do app": o Voltar só usa history.back() se a anterior também for
  if (location.hash !== hash) history.pushState({ inApp: true }, '', hash);
  renderRoute();
}

function onHashChange() {
  const route = parseRoute(location.hash);
  if (route.view !== currentRoute.view || route.id !== currentRoute.id) renderRoute();
}

function showView(view) {
  $('shell').dataset.view = view;
  new Set(Object.values(VIEW_IDS)).forEach((id) => { $(id).hidden = id !== VIEW_IDS[view]; });
  const markCurrent = (el, active) => {
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  };
  Object.entries(TAB_FOR_VIEW).forEach(([name, tabId]) => markCurrent($(tabId), name === view));
  document.querySelectorAll('.explore-item').forEach((el) => markCurrent(el, el.dataset.view === view));
  if (view === 'mapa') requestAnimationFrame(() => map.invalidateSize());
  else { setDrawer(false); setAddMode(false); }
  if (view === 'financiamento') ensureFinancingFrame();
  if (appState.loaded && VIEW_IDS[view] === 'mapView') applyFilters(lastFilters); // "Imóveis" lista sempre unidades
}

function renderRoute() {
  const route = parseRoute(location.hash);
  if (route.view === 'imovel') {
    if (!appState.loaded) return; // o boot chama de novo depois de carregar os dados
    const property = findProperty(route.id);
    if (!property) {
      toast('Imóvel não encontrado. Ele pode ter sido excluído.', { type: 'error' });
      history.replaceState(null, '', '#/mapa');
      currentRoute = { view: 'mapa', id: null };
      showView('mapa');
      return;
    }
    renderDetail(property);
  }
  const viewChanged = currentRoute.view !== route.view || currentRoute.id !== route.id;
  currentRoute = route;
  showView(route.view);
  if (route.view === 'imovel' && viewChanged) {
    $('detailView').scrollTop = 0;
    $('detailTitle').focus({ preventScroll: true });
  }
}

function leaveDetail() {
  if (navigatedInApp && history.state && history.state.inApp) history.back();
  else navigate('#/mapa');
}

function openPropertyDetail(id) {
  if (findProperty(id)) navigate(`#/imovel/${id}`);
}

/* === SECTION: FINANCING (iframe) === */
let financingReady = false;
let pendingFinancingVi = null;

function ensureFinancingFrame(vi = null) {
  const frame = $('financingFrame');
  if (!frame.getAttribute('src')) {
    frame.src = 'financiamento.html' + (vi > 0 ? `?vi=${encodeURIComponent(vi)}` : '');
    return;
  }
  if (!(vi > 0)) return;
  // já carregado: manda só o valor, sem recarregar (antes recarregava e apagava renda, FGTS etc.)
  if (financingReady) frame.contentWindow.postMessage({ type: 'set-vi', vi }, location.origin);
  else pendingFinancingVi = vi;
}

window.addEventListener('message', (e) => {
  const frame = $('financingFrame');
  if (e.origin !== location.origin || !frame || e.source !== frame.contentWindow) return;
  if (e.data && e.data.type === 'financing-ready') {
    financingReady = true;
    if (pendingFinancingVi) {
      frame.contentWindow.postMessage({ type: 'set-vi', vi: pendingFinancingVi }, location.origin);
      pendingFinancingVi = null;
    }
  }
});

function simulateFinancing(property) {
  if (!(property.salePrice > 0)) {
    toast('Este imóvel não tem preço de venda para simular.', { type: 'error' });
    return;
  }
  ensureFinancingFrame(property.salePrice);
  navigate('#/financiamento');
}

/* === SECTION: DETAIL === */
let detailPhotoIdx = 0;
let detailPhotoFor = null;

function factsRows(property) {
  const condo = property.condoId ? appState.condosById[property.condoId] : null;
  const rows = [
    ['Negócio', DEAL_LABELS[property.dealType]],
    ['Tipo', UNIT_TYPE_LABELS[property.unitType]],
    ['Preço de venda', property.salePrice > 0 ? formatPrice(property.salePrice) : ''],
    ['Aluguel', property.rentPrice > 0 ? `${formatPrice(property.rentPrice)}/mês` : ''],
    ['Área construída', property.constructedArea > 0 ? formatArea(property.constructedArea) : ''],
    ['Área do lote', property.landArea > 0 ? formatArea(property.landArea) : ''],
    ['Quartos', property.rooms || ''],
    ['Suítes', property.suites || ''],
    ['Banheiros', property.bathrooms || ''],
    ['Vagas', property.parkingSpaces || ''],
    ['Andar', property.floor != null ? (property.floor === 0 ? 'Térreo' : `${property.floor}º`) : ''],
    ['Mobiliado', FURNISHED_LABELS[property.furnished]],
    ['Aceita pet', property.petsAllowed ? 'Sim' : 'Não'],
    ['Corretor', property.agentResponsible],
    ['Condomínio', condo ? condo.name : ''],
    ['Taxa de condomínio', condo && condo.monthlyFee > 0 ? `${formatPrice(condo.monthlyFee)}/mês` : ''],
    ['Cadastrado em', formatDate(property.createdAt)]
  ];
  return rows.filter(([, v]) => v !== '' && v != null);
}

function renderDetailGallery(property) {
  const urls = photoUrls(property);
  if (detailPhotoFor !== property.id || detailPhotoIdx >= urls.length) { detailPhotoIdx = 0; detailPhotoFor = property.id; }
  if (!urls.length) {
    $('detailGallery').innerHTML = `<div class="detail-hero detail-hero-empty">${TYPE_ICONS[property.unitType] || ICONS.house}<span>Sem fotos</span></div>`;
    return;
  }
  const thumbs = urls.length > 1
    ? `<div class="detail-thumbs">${urls.map((u, i) => `
        <button type="button" class="detail-thumb${i === detailPhotoIdx ? ' active' : ''}" data-action="detail-photo" data-idx="${i}" aria-label="Foto ${i + 1} de ${urls.length}" aria-pressed="${i === detailPhotoIdx}">
          <img src="${escapeHtml(u)}" alt="">
        </button>`).join('')}</div>`
    : '';
  $('detailGallery').innerHTML = `<img src="${escapeHtml(urls[detailPhotoIdx])}" class="detail-hero" alt="Foto ${detailPhotoIdx + 1} do imóvel">${thumbs}`;
}

function renderDetail(property) {
  const addr = property.address || {};
  const typeLabel = UNIT_TYPE_LABELS[property.unitType] || property.unitType;
  $('detailTitle').textContent = property.label || `${typeLabel} em ${addr.neighborhood || addr.city || 'endereço sem bairro'}`;
  $('detailAddress').textContent = formatAddress(addr, { withCity: true });
  $('detailPrice').textContent = priceLabelFor(property);
  $('detailStatus').textContent = STATUS_LABELS[property.status] || property.status;
  $('detailStatus').setAttribute('style', statusPillStyle(property.status));
  const id = escapeHtml(property.id);
  $('detailActions').innerHTML = [
    `<button type="button" data-action="edit" data-id="${id}">Editar imóvel</button>`,
    property.salePrice > 0 ? `<button type="button" class="ghost" data-action="simulate" data-id="${id}">Simular financiamento</button>` : '',
    property.coordinates ? `<button type="button" class="ghost" data-action="focus-map" data-id="${id}">Ver no mapa</button>` : ''
  ].join('');
  $('detailSpecs').innerHTML = specsHtml(property, ['rooms', 'suites', 'bathrooms', 'parkingSpaces', 'constructedArea'], { long: true });
  renderDetailGallery(property);

  const notes = property.notes || '';
  const isLongNotes = notes.length > 220;
  const condo = property.condoId ? appState.condosById[property.condoId] : null;
  const activeAmenities = condo ? CONDO_AMENITIES.filter((k) => condo[k]) : [];
  $('detailExtra').innerHTML = [
    notes ? `<section class="detail-section"><h3>Descrição</h3><p id="detailDescText" class="detail-desc"></p>${isLongNotes ? '<button type="button" class="ghost" data-action="toggle-desc" aria-expanded="false">Mostrar mais</button>' : ''}</section>` : '',
    property.isLaunch ? `<section class="detail-section"><h3>Unidades</h3>${unitStepperHtml(property)}</section>` : '',
    `<section class="detail-section"><h3>Ficha do imóvel</h3><dl class="detail-facts">${factsRows(property).map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl></section>`,
    activeAmenities.length ? `<section class="detail-section"><h3>Comodidades do condomínio</h3><div class="detail-amenities">${activeAmenities.map((k) => `<span>${AMENITY_CHECK_ICON}${escapeHtml(AMENITY_LABELS[k])}</span>`).join('')}</div></section>` : ''
  ].join('');
  if (notes) {
    const desc = $('detailDescText');
    desc.textContent = isLongNotes ? `${notes.slice(0, 220)}…` : notes;
    desc.dataset.full = isLongNotes ? '0' : '1';
  }
  $('detailFooter').innerHTML = `<button type="button" class="ghost danger-text" data-action="delete" data-id="${id}">Excluir imóvel</button>`;
}

function toggleDetailDescription(btn) {
  const property = findProperty(currentRoute.id);
  const desc = $('detailDescText');
  if (!property || !desc) return;
  const expand = desc.dataset.full !== '1';
  desc.textContent = expand ? property.notes : `${property.notes.slice(0, 220)}…`;
  desc.dataset.full = expand ? '1' : '0';
  btn.textContent = expand ? 'Mostrar menos' : 'Mostrar mais';
  btn.setAttribute('aria-expanded', String(expand));
}

function unitStepperHtml(property, { compact = false } = {}) {
  const id = escapeHtml(property.id);
  const label = compact
    ? `${Number(property.availableUnits)} de ${Number(property.totalUnits)}`
    : `${Number(property.availableUnits)} de ${Number(property.totalUnits)} disponíveis`;
  return `<div class="unit-stepper">
    <button type="button" data-action="units" data-id="${id}" data-delta="-1" aria-label="Diminuir unidades disponíveis">−</button>
    <span>${label}</span>
    <button type="button" data-action="units" data-id="${id}" data-delta="1" aria-label="Aumentar unidades disponíveis">+</button>
  </div>`;
}

/* === SECTION: DASHBOARD === */
// data da venda/locação: statusChangedAt (antes usava updatedAt e qualquer edição de um
// imóvel vendido há meses o jogava de volta no balanço do mês)
function salesBalanceFor(days) {
  const since = Date.now() - days * 86400000;
  const changedAt = (p) => p.statusChangedAt || p.updatedAt || 0;
  const sold = appState.properties.filter((p) => p.status === 'vendido' && changedAt(p) >= since);
  const rented = appState.properties.filter((p) => p.status === 'alugado' && changedAt(p) >= since);
  const soldTotal = sold.reduce((sum, p) => sum + (p.salePrice || 0), 0);
  const rentedTotal = rented.reduce((sum, p) => sum + (p.rentPrice || 0), 0);
  return { soldCount: sold.length, soldTotal, rentedCount: rented.length, rentedTotal };
}

const SALES_PERIODS = [{ days: 30, label: 'Mês' }, { days: 90, label: 'Trimestre' }, { days: 180, label: 'Semestre' }, { days: 365, label: 'Ano' }];
let dashSalesPeriodDays = 30;

function renderSalesCard() {
  const days = dashSalesPeriodDays;
  const { soldCount, soldTotal, rentedCount, rentedTotal } = salesBalanceFor(days);
  const maxVal = Math.max(soldTotal, rentedTotal, 1);
  const soldPct = Math.round((soldTotal / maxVal) * 100);
  const rentedPct = Math.round((rentedTotal / maxVal) * 100);
  $('dashSalesCard').innerHTML = `
    <section class="dash-card">
      <div class="dash-card-head">
        <h3>Balanço de vendas</h3>
        <div class="seg-group dash-period" role="group" aria-label="Período">
          ${SALES_PERIODS.map((p) => `<button type="button" class="${p.days === days ? 'active' : ''}" aria-pressed="${p.days === days}" data-action="sales-period" data-days="${p.days}">${p.label}</button>`).join('')}
        </div>
      </div>
      <div class="dash-bar-row"><span>Vendido (${soldCount})</span><div class="dash-bar"><div class="dash-bar-fill" style="width:${soldPct}%;background:var(--accent);"></div></div><strong class="num">${escapeHtml(formatTotal(soldTotal))}</strong></div>
      <div class="dash-bar-row"><span>Alugado (${rentedCount})</span><div class="dash-bar"><div class="dash-bar-fill" style="width:${rentedPct}%;background:var(--ok-fg);"></div></div><strong class="num">${escapeHtml(formatTotal(rentedTotal))}</strong></div>
      <span class="dash-bar-caption">Conta imóveis que mudaram para vendido ou alugado no período.</span>
    </section>`;
}

function renderLaunchCard() {
  const launches = appState.properties.filter((p) => p.isLaunch);
  if (!launches.length) { $('dashLaunchCard').innerHTML = ''; return; }
  const totalUnits = launches.reduce((s, p) => s + (p.totalUnits || 0), 0);
  const availableUnits = launches.reduce((s, p) => s + (p.availableUnits || 0), 0);
  const soldUnits = totalUnits - availableUnits;
  const pct = totalUnits > 0 ? Math.round((soldUnits / totalUnits) * 100) : 0;
  $('dashLaunchCard').innerHTML = `
    <section class="dash-card">
      <h3>Unidades de lançamento</h3>
      <p>${availableUnits} de ${totalUnits} disponíveis em ${plural(launches.length, 'lançamento', 'lançamentos')}</p>
      <div class="dash-bar"><div class="dash-bar-fill" style="width:${pct}%;background:var(--accent);"></div></div>
      <span class="dash-bar-caption">${plural(soldUnits, 'unidade vendida', 'unidades vendidas')} (${pct}%)</span>
    </section>`;
}

function renderFeaturedProperty() {
  const featured = [...appState.properties].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
  if (!featured) { $('dashFeatured').innerHTML = ''; return; }
  const photo = photoUrls(featured)[0];
  const photoHtml = photo
    ? `<img src="${escapeHtml(photo)}" class="dash-featured-photo" alt="">`
    : `<div class="dash-featured-photo">${TYPE_ICONS[featured.unitType] || ICONS.house}</div>`;
  $('dashFeatured').innerHTML = `
    <section class="dash-card">
      <h3>Último imóvel adicionado</h3>
      ${photoHtml}
      <strong class="dash-featured-price">${escapeHtml(priceLabelFor(featured))}</strong>
      <span class="dash-featured-addr">${escapeHtml(UNIT_TYPE_LABELS[featured.unitType])} · ${escapeHtml(featured.address.neighborhood || '-')}</span>
      <div class="dash-featured-specs">${specsHtml(featured, ['rooms', 'bathrooms', 'constructedArea'])}</div>
      <button type="button" data-action="detail" data-id="${escapeHtml(featured.id)}">Ver detalhes</button>
    </section>`;
}

function renderRecentTable() {
  const recent = [...appState.properties].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 10);
  if (!recent.length) { $('dashTableWrap').innerHTML = ''; return; }
  $('dashTableWrap').innerHTML = `
    <section class="dash-card">
      <h3>Imóveis recentes</h3>
      <div class="dash-table-scroll">
        <table class="dash-table">
          <thead><tr><th scope="col">Imóvel</th><th scope="col">Tipo</th><th scope="col">Corretor</th><th scope="col" class="num">Preço</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
          <tbody>${recent.map((p) => `
            <tr class="dash-row" data-action="detail" data-id="${escapeHtml(p.id)}">
              <td>${escapeHtml(p.label || p.address.street || '-')}</td>
              <td>${escapeHtml(UNIT_TYPE_LABELS[p.unitType] || p.unitType)}</td>
              <td>${escapeHtml(p.agentResponsible || '-')}</td>
              <td class="num">${escapeHtml(priceLabelFor(p))}</td>
              <td>${statusPillHtml(p.status, 'list-item-status')}</td>
              <td><button type="button" class="ghost" data-action="detail" data-id="${escapeHtml(p.id)}">Ver</button></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    </section>`;
}

/* cards de resumo (KPIs): faixa sob o mapa e topo do painel. A arte de cada um está em arte/card-*.webp */
function kpiCardHtml(k, { action, title, extraClass = '', pressed = null }) {
  const kind = k.status || 'all';
  const pressedAttr = pressed === null ? '' : ` aria-pressed="${pressed}"`;
  const dot = k.status ? `<span class="dot" style="background:${STATUS_COLORS[k.status]};"></span>` : '';
  return `<button type="button" class="kpi-card${extraClass}${pressed ? ' active' : ''}" data-action="${action}" data-status="${escapeHtml(k.status)}" title="${escapeHtml(title)}"${pressedAttr}>
      <span class="kpi-value">${Number(k.value).toLocaleString('pt-BR')}</span>
      <span class="kpi-label">${dot}${escapeHtml(k.label)}</span>
      <span class="kpi-art" data-kind="${kind}"></span>
    </button>`;
}

// faixa sob o mapa: 1º card = o que o mapa mostra agora; os de status contam dentro dos outros filtros,
// então o número do card é o que aparece no mapa ao clicar nele
function renderMapKpis(filteredCount) {
  const wrap = $('mapKpis');
  if (!wrap) return;
  const sameButStatus = { ...lastFilters, status: [] };
  const pool = appState.properties.filter((p) => matchesFilters(p, appState.condosById, sameButStatus));
  const active = lastFilters.status.length === 1 ? lastFilters.status[0] : '';
  const kpis = [{ status: '', label: 'Imóveis no mapa', value: filteredCount }]
    .concat(STATUS_OPTIONS.map((s) => ({ status: s, label: STATUS_PLURAL_LABELS[s], value: pool.filter((p) => p.status === s).length })));
  // re-render troca os botões: guarda qual card tinha o foco do teclado e devolve depois
  const focused = wrap.contains(document.activeElement) ? document.activeElement.dataset.status : null;
  wrap.innerHTML = kpis.map((k) => {
    const pressed = k.status ? active === k.status : lastFilters.status.length === 0;
    const title = k.status
      ? (pressed ? 'Mostrar todos os status' : `Mostrar só ${STATUS_PLURAL_LABELS[k.status].toLowerCase()} no mapa`)
      : 'Mostrar todos os status';
    return kpiCardHtml(k, { action: 'map-kpi', title, pressed });
  }).join('');
  if (focused != null) {
    const again = [...wrap.querySelectorAll('[data-status]')].find((el) => el.dataset.status === focused);
    if (again) again.focus();
  }
}

function renderLaunches() {
  const launches = appState.properties.filter((p) => p.isLaunch);
  $('dashLaunches').innerHTML = launches.length ? `<section class="launches">
      <h2 class="launches-head">Lançamentos</h2>
      <div class="launch-grid">${launches.map((p, i) => {
    const photo = photoUrls(p)[0];
    const total = Number(p.totalUnits) || 0;
    const available = Number(p.availableUnits) || 0;
    return `<button type="button" class="launch-item" data-action="detail" data-id="${escapeHtml(p.id)}">
          ${photo ? `<img class="launch-photo" src="${escapeHtml(photo)}" alt="" loading="lazy">` : `<span class="launch-photo list-item-photo-empty">${ICONS.building}</span>`}
          <span class="launch-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <strong>${escapeHtml(p.label || (p.address && p.address.neighborhood) || 'Lançamento')}</strong>
          <span>${available} de ${total} disponíveis · ${escapeHtml(priceLabelFor(p))}</span>
          <progress value="${available}" max="${Math.max(1, total)}" aria-label="Unidades disponíveis"></progress>
        </button>`;
  }).join('')}</div>
    </section>` : '';
}

function renderDashboard() {
  const props = appState.properties;
  const countByStatus = (s) => props.filter((p) => p.status === s).length;
  const kpis = [{ status: '', label: 'Total de imóveis', value: props.length }]
    .concat(STATUS_OPTIONS.map((s) => ({ status: s, label: STATUS_PLURAL_LABELS[s], value: countByStatus(s) })));
  $('dashKpis').innerHTML = kpis.map((k) => kpiCardHtml(k, { action: 'kpi', title: 'Ver no mapa', extraClass: ' dash-kpi' })).join('');
  const empty = props.length === 0;
  $('dashEmpty').hidden = !empty;
  $('dashGrid').hidden = empty;
  renderLaunches();
  if (empty) return;
  renderSalesCard();
  renderLaunchCard();
  renderFeaturedProperty();
  renderRecentTable();
}

/* === SECTION: MARKERS & POPUP === */
function buildMarkerIcon(status, unitType) {
  const color = STATUS_COLORS[status] || '#8A8276';
  const typeIcon = TYPE_ICONS[unitType] || ICONS.house;
  // gota na cor do status, contorno creme (destaca sobre o mapa bege) e miolo azul-noite com o ícone outline do tipo
  const svg = `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M16 1C7.7 1 1 7.7 1 16c0 11 15 25 15 25s15-14 15-25C31 7.7 24.3 1 16 1z" fill="${color}" stroke="#F5F2EB" stroke-width="1.5"/>
      <circle cx="16" cy="16" r="10" fill="#0D1B2A"/>
      <g transform="translate(8,8)" color="${color}">${typeIcon}</g>
    </svg>`;
  return L.divIcon({ className: 'property-pin', html: svg, iconSize: [32, 42], iconAnchor: [16, 41], popupAnchor: [0, -37], tooltipAnchor: [0, -35] });
}

function buildPopupHtml(property) {
  const id = escapeHtml(property.id);
  const photo = photoUrls(property)[0];
  const specs = specsHtml(property, ['rooms', 'bathrooms', 'parkingSpaces', 'constructedArea']);
  return `
    <div class="property-popup">
      ${photo ? `<img src="${escapeHtml(photo)}" class="property-popup-photo" alt="">` : `<div class="property-popup-photo property-popup-photo-empty">${TYPE_ICONS[property.unitType] || ICONS.house}</div>`}
      <div class="property-popup-body">
        <div class="property-popup-top">
          <strong class="property-popup-price">${escapeHtml(priceLabelFor(property))}</strong>
          ${statusPillHtml(property.status, 'property-popup-status')}
        </div>
        <div class="property-popup-type">${escapeHtml(property.label || UNIT_TYPE_LABELS[property.unitType] || property.unitType)}</div>
        <div class="property-popup-addr">${escapeHtml(formatAddress(property.address))}</div>
        ${specs ? `<div class="property-popup-specs">${specs}</div>` : ''}
        ${property.isLaunch ? unitStepperHtml(property) : ''}
        <div class="property-popup-actions">
          <button type="button" data-action="detail" data-id="${id}">Ver detalhes</button>
          <button type="button" class="ghost" data-action="edit" data-id="${id}">Editar</button>
          <button type="button" class="ghost" data-action="delete" data-id="${id}">Excluir</button>
        </div>
      </div>
    </div>`;
}

function markerLabel(property) {
  return `${UNIT_TYPE_LABELS[property.unitType] || 'Imóvel'} ${STATUS_LABELS[property.status] || ''}, ${priceLabelFor(property)}`;
}

function upsertMarker(property) {
  removeMarker(property.id);
  if (!property.coordinates) return;
  const marker = L.marker(property.coordinates, { draggable: true, autoPan: true, icon: buildMarkerIcon(property.status, property.unitType) });
  marker.bindPopup(() => buildPopupHtml(findProperty(property.id) || property), POPUP_OPTIONS);
  marker.bindTooltip(() => escapeHtml(compactPriceFor(findProperty(property.id) || property)), { direction: 'top', className: 'price-tooltip' });
  marker.on('popupopen', () => marker.closeTooltip());
  marker.on('add', () => {
    const el = marker.getElement();
    if (el) el.setAttribute('aria-label', markerLabel(findProperty(property.id) || property));
  });
  marker.on('dragstart', () => marker.closeTooltip());
  marker.on('dragend', () => saveMarkerPosition(marker, property.id));
  marker.addTo(markersLayer);
  markersById[property.id] = marker;
}

// arrastar salva na hora; o aviso traz Desfazer (arrasto sem querer no celular era perda silenciosa)
async function saveMarkerPosition(marker, id) {
  const property = findProperty(id);
  if (!property) return;
  const previous = property.coordinates;
  const pos = marker.getLatLng().wrap();
  const moved = [pos.lat, pos.lng];
  property.coordinates = moved;
  try {
    await dbPut('properties', property);
  } catch (err) {
    console.error(err);
    property.coordinates = previous;
    marker.setLatLng(previous);
    toast('Não foi possível salvar a nova posição. O pino voltou ao lugar.', { type: 'error' });
    return;
  }
  toast('Posição do imóvel atualizada.', {
    action: {
      label: 'Desfazer',
      onClick: async () => {
        const current = findProperty(id);
        if (current?.coordinates !== moved) return;
        try { await dbPut('properties', { ...current, coordinates: previous }); } catch (err) { console.error(err); toast('Não foi possível desfazer.', { type: 'error' }); return; }
        current.coordinates = previous;
        upsertMarker(current); // o marker capturado pode ter sido recriado desde o arraste
        notifyPropertiesUpdated();
      }
    }
  });
}

function removeMarker(id) {
  const marker = markersById[id];
  if (marker) { markersLayer.removeLayer(marker); delete markersById[id]; }
}

async function deleteProperty(id) {
  const property = findProperty(id);
  if (!property) return false;
  try {
    await dbDelete('properties', id);
  } catch (err) {
    console.error(err);
    toast('Não foi possível excluir o imóvel. Tente de novo.', { type: 'error' });
    return false;
  }
  if (currentRoute.view === 'imovel' && currentRoute.id === id) leaveDetail();
  map.closePopup();
  appState.properties = appState.properties.filter((p) => p.id !== id);
  removeMarker(id);
  notifyPropertiesUpdated();
  toast(`${property.label || UNIT_TYPE_LABELS[property.unitType] || 'Imóvel'} excluído.`, {
    duration: 8000,
    action: {
      label: 'Desfazer',
      onClick: async () => {
        try {
          await dbAdd(property);
        } catch (err) {
          console.error(err);
          toast('Não foi possível restaurar o imóvel.', { type: 'error' });
          return;
        }
        if (!findProperty(property.id)) appState.properties.push(property);
        upsertMarker(property);
        notifyPropertiesUpdated();
        toast('Imóvel restaurado.', { type: 'ok' });
      }
    }
  });
  return true;
}

async function adjustAvailableUnits(id, delta) {
  const property = findProperty(id);
  if (!property || !property.isLaunch) return;
  const next = Math.max(0, Math.min(property.totalUnits, property.availableUnits + delta));
  if (next === property.availableUnits) return;
  const previous = property.availableUnits;
  property.availableUnits = next;
  try {
    await dbPut('properties', property);
  } catch (err) {
    console.error(err);
    property.availableUnits = previous;
    toast('Não foi possível salvar o ajuste de unidades.', { type: 'error' });
    return;
  }
  const marker = markersById[id];
  if (marker && marker.isPopupOpen()) marker.setPopupContent(buildPopupHtml(property));
  notifyPropertiesUpdated();
}

function focusPropertyOnMap(id) {
  const property = findProperty(id);
  if (!property || !property.coordinates) return;
  if (currentRoute.view !== 'mapa') navigate('#/mapa');
  if (appState.mapMode !== 'unidade') setMapMode('unidade');
  // garante o pino visível mesmo se o filtro atual o esconde
  const marker = markersById[id];
  if (!marker) return;
  if (!markersLayer.hasLayer(marker)) marker.addTo(markersLayer);
  requestAnimationFrame(() => { map.invalidateSize(); focusMarker(marker); });
}

async function loadAllProperties() {
  const [rawCondos, rawProperties] = await dbGetAll();
  appState.condos = rawCondos.map(normalizeCondo).filter(Boolean);
  appState.condosById = Object.create(null);
  appState.condos.forEach((c) => { appState.condosById[c.id] = c; });
  appState.properties = rawProperties.map(normalizeProperty).filter(Boolean);
  const skipped = rawProperties.length - appState.properties.length;
  if (skipped) console.warn(`[dados] ${skipped} registro(s) de imóvel ignorado(s) por formato inválido`);
  Object.keys(markersById).forEach(removeMarker);
  appState.properties.forEach(upsertMarker);
  refreshCondoSelect();
  notifyPropertiesUpdated();
}

/* === SECTION: FORM === */
let formSnapshot = '';
let formBusy = false;
let condoFormMode = null; // null | 'new' | 'edit'
let editingCondoId = null;
let geocodePreviewMarker = null;
let formSession = 0;
let pendingPhotos = 0;

function serializeForm() {
  const values = Array.from($('propertyForm').querySelectorAll('input:not([type=file]), select, textarea'))
    .map((el) => (el.type === 'checkbox' ? el.checked : el.value));
  return JSON.stringify([values, formPhotos.map(blobUrl), condoFormPhotos.map(blobUrl), condoFormMode, pendingPhotos]);
}

function isFormDirty() {
  return $('propertyForm').classList.contains('open') && serializeForm() !== formSnapshot;
}

function updateCoordsHint() {
  const has = $('f_lat').value !== '' && $('f_lng').value !== '';
  $('coordsHint').textContent = has
    ? 'Posição definida. Arraste o pino no mapa para ajustar.'
    : 'Sem posição ainda: use "Localizar endereço no mapa".';
  $('coordsHint').classList.toggle('is-missing', !has);
  syncFormMap();
}

/* cadastro em 4 etapas; na 1ª, um mapa ao lado mostra e ajusta a posição */
const FORM_STEPS = 4;
let formStep = 0;
let formMap = null;
let formPin = null;

function goToFormStep(step, { focus = false } = {}) {
  if (formBusy) return;
  formStep = Math.min(FORM_STEPS - 1, Math.max(0, step));
  const last = formStep === FORM_STEPS - 1;
  const editing = !!appState.editingPropertyId;
  $('propertyForm').dataset.step = String(formStep);
  $('formStepText').textContent = `Etapa ${formStep + 1} de ${FORM_STEPS}`;
  $('propertyFormEl').querySelectorAll('.form-section').forEach((el) => { el.hidden = Number(el.dataset.step) !== formStep; });
  $('formSteps').querySelectorAll('button').forEach((el) => {
    if (Number(el.dataset.step) === formStep) el.setAttribute('aria-current', 'step');
    else el.removeAttribute('aria-current');
  });
  $('formMapAside').hidden = formStep !== 0;
  $('btnStepBack').hidden = formStep === 0;
  $('btnStepNext').hidden = last;
  $('btnStepNext').classList.toggle('ghost', editing);
  $('btnSaveForm').hidden = !last && !editing; // quem edita salva de qualquer etapa
  $('propertyFormEl').scrollTop = 0;
  syncFormMap();
  if (focus && !coarsePointer.matches) {
    const first = $('propertyFormEl').querySelector('.form-section:not([hidden]) :is(input, select, textarea):not([type=hidden], :disabled)');
    if (first) first.focus({ preventScroll: true });
  }
}

function setFormPosition({ lat, lng }) {
  $('f_lat').value = lat.toFixed(7);
  $('f_lng').value = lng.toFixed(7);
  clearFieldError('coordinates');
  updateCoordsHint();
}

function initFormMap() {
  formMap = L.map('formMap', { minZoom: 3, maxZoom: 19 });
  const raster = createRasterBase();
  const vector = vectorBaseWorks ? createVectorBase() : null;
  formMap.setView(map.getCenter(), map.getZoom());
  if (vector) {
    vector.addTo(formMap);
    watchVectorBase(vector, () => swapToRaster(formMap, vector, raster));
  } else raster.addTo(formMap);
  formMap.on('click', (e) => {
    const point = e.latlng.wrap();
    setFormPosition(point);
    prefillAddressFromCoords(point.lat, point.lng); // só preenche o que estiver em branco
  });
  new ResizeObserver(() => formMap.invalidateSize()).observe($('formMap'));
}

function syncFormMap() {
  if (formStep !== 0 || !$('propertyForm').classList.contains('open')) return;
  if (!formMap) initFormMap();
  formMap.invalidateSize({ animate: false });
  const coords = cleanCoords([$('f_lat').value, $('f_lng').value]);
  if (formPin) { formPin.remove(); formPin = null; }
  if (!coords) { formMap.setView(map.getCenter(), map.getZoom(), { animate: false }); return; }
  formPin = L.marker(coords, { draggable: true, icon: buildMarkerIcon($('f_status').value, $('f_unitType').value), alt: 'Posição do imóvel' })
    .on('dragend', () => setFormPosition(formPin.getLatLng().wrap()))
    .addTo(formMap);
  if (!formMap.getBounds().pad(-0.1).contains(coords) || formMap.getZoom() < 15) formMap.setView(coords, 16, { animate: false });
}

function openPropertyForm(coords, existingProperty) {
  formSession += 1;
  appState.editingPropertyId = existingProperty ? existingProperty.id : null;
  $('formTitle').textContent = existingProperty ? 'Editar imóvel' : 'Novo imóvel';
  const p = existingProperty || {
    address: {}, status: 'disponivel', dealType: 'venda', unitType: 'casa',
    furnished: 'não', petsAllowed: false, coordinates: coords || null
  };
  const addr = p.address || {};
  const coordinates = cleanCoords(p.coordinates);
  $('f_lat').value = coordinates ? coordinates[0] : '';
  $('f_lng').value = coordinates ? coordinates[1] : '';
  $('f_label').value = p.label || '';
  $('f_status').value = p.status;
  $('f_dealType').value = p.dealType;
  $('f_unitType').value = p.unitType;
  $('f_salePrice').value = p.salePrice || '';
  $('f_rentPrice').value = p.rentPrice || '';
  $('f_constructedArea').value = p.constructedArea || '';
  $('f_landArea').value = p.landArea || '';
  $('f_rooms').value = p.rooms || '';
  $('f_suites').value = p.suites || '';
  $('f_bathrooms').value = p.bathrooms || '';
  $('f_parkingSpaces').value = p.parkingSpaces || '';
  $('f_floor').value = p.floor ?? '';
  $('f_furnished').value = p.furnished || 'não';
  $('f_petsAllowed').value = String(!!p.petsAllowed);
  $('f_isLaunch').checked = !!p.isLaunch;
  $('f_totalUnits').value = p.isLaunch ? p.totalUnits ?? '' : '';
  $('f_availableUnits').value = p.isLaunch ? p.availableUnits ?? '' : '';
  $('launchUnitsFields').hidden = !p.isLaunch;
  $('f_street').value = addr.street || '';
  $('f_number').value = addr.number || '';
  $('f_neighborhood').value = addr.neighborhood || '';
  $('f_city').value = addr.city || DEFAULT_CITY;
  $('f_complement').value = addr.complement || '';
  $('f_agentResponsible').value = p.agentResponsible || '';
  refreshCondoSelect();
  $('f_condoId').value = p.condoId && appState.condosById[p.condoId] ? p.condoId : '';
  $('f_notes').value = p.notes || '';
  closeCondoFields();
  syncCondoButtons();
  clearFormErrors();
  formPhotos = p.photos ? p.photos.slice() : [];
  renderFormPhotoThumbs();
  syncPriceFields();
  updateCoordsHint();
  $('propertyForm').classList.add('open');
  $('propertyForm').setAttribute('aria-hidden', 'false');
  $('propertyForm').inert = false;
  $('formBackdrop').classList.add('show');
  goToFormStep(0);
  formSnapshot = serializeForm();
  setTimeout(() => { if (formStep === 0) $('f_street').focus({ preventScroll: true }); }, 260);
}

function closePropertyForm() {
  $('propertyForm').classList.remove('open');
  $('propertyForm').setAttribute('aria-hidden', 'true');
  $('propertyForm').inert = true; // fora da tela: tira do Tab e do leitor de tela
  $('formBackdrop').classList.remove('show');
  appState.editingPropertyId = null;
  formSession += 1;
  clearGeocodePreview();
  closeCondoFields();
  formSnapshot = '';
}

async function requestCloseForm() {
  if (formBusy) return;
  if (!$('propertyForm').classList.contains('open')) return;
  if (isFormDirty()) {
    const discard = await confirmDialog({
      title: 'Descartar alterações?',
      message: 'O que você preencheu neste imóvel ainda não foi salvo.',
      confirmLabel: 'Descartar',
      cancelLabel: 'Continuar editando',
      danger: true
    });
    if (!discard) return;
  }
  closePropertyForm();
}

// campo de preço que não se aplica ao negócio fica desabilitado (evita salvar aluguel em imóvel de venda)
function syncPriceFields() {
  const deal = $('f_dealType').value;
  $('f_salePrice').disabled = deal === 'aluguel';
  $('f_rentPrice').disabled = deal === 'venda';
}

function clearGeocodePreview() {
  if (geocodePreviewMarker) { geocodePreviewMarker.remove(); geocodePreviewMarker = null; }
}

const GEOCODE_CONFIG = {
  f: { btn: 'btnGeocodeAddress', preview: true },
  c: { btn: 'btnGeocodeCondo', preview: false }
};

async function geocodeAddress(prefix) {
  const session = formSession;
  const condoSession = condoFormPhotos;
  const address = () => ['street', 'number', 'neighborhood', 'city'].map((key) => $(`${prefix}_${key}`).value);
  const original = address();
  const street = $(`${prefix}_street`).value.trim();
  const number = $(`${prefix}_number`).value.trim();
  const neighborhood = $(`${prefix}_neighborhood`).value.trim();
  const city = $(`${prefix}_city`).value.trim() || DEFAULT_CITY;
  if (!street) {
    showFormErrors([{ field: prefix === 'f' ? 'street' : null, message: 'Preencha ao menos a rua antes de localizar.' }]);
    if (prefix === 'c') $('c_street').focus();
    return;
  }
  const query = [street, number, neighborhood, city, 'SC', 'Brasil'].filter(Boolean).join(', ');
  const { btn: btnId, preview } = GEOCODE_CONFIG[prefix];
  const btn = $(btnId);
  const originalLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Buscando...';
  try {
    const url = `${NOMINATIM_URL}/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' }, signal: AbortSignal.timeout?.(15000) });
    if (!res.ok) throw new Error('Nominatim HTTP ' + res.status);
    const results = await res.json();
    if (session !== formSession || (prefix === 'c' && condoSession !== condoFormPhotos)
        || address().some((v, i) => v !== original[i])) return;
    const coords = cleanCoords([results[0]?.lat, results[0]?.lon]);
    if (!coords) {
      toast(prefix === 'c'
        ? 'Endereço do prédio não encontrado. Ele vai usar a posição do imóvel.'
        : 'Endereço não encontrado. Confira a rua e o número, ou clique no mapa.', { type: 'error' });
      return;
    }
    const [lat, lng] = coords;
    $(`${prefix}_lat`).value = lat;
    $(`${prefix}_lng`).value = lng;
    flyTo([lat, lng], 17);
    if (preview) {
      clearGeocodePreview();
      geocodePreviewMarker = L.marker([lat, lng], { icon: buildMarkerIcon('disponivel', $('f_unitType').value), interactive: false }).addTo(map);
      updateCoordsHint();
      clearFieldError('coordinates');
    }
    toast('Endereço localizado no mapa.', { type: 'ok', duration: 2500 });
  } catch (err) {
    console.error(err);
    toast('Não foi possível buscar o endereço agora. Tente de novo.', { type: 'error' });
  } finally {
    btn.disabled = false;
    btn.textContent = originalLabel;
  }
}

// clique no mapa em modo "adicionar": tenta pré-preencher rua/bairro/cidade (só campos vazios)
async function prefillAddressFromCoords(lat, lng) {
  const session = formSession;
  const street = $('f_street');
  const originalPlaceholder = street.placeholder;
  street.placeholder = 'Buscando endereço...';
  try {
    const url = `${NOMINATIM_URL}/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } });
    if (!res.ok) throw new Error('Nominatim HTTP ' + res.status);
    const data = await res.json();
    if (session !== formSession || !data || !data.address) return;
    const a = data.address;
    const wasClean = serializeForm() === formSnapshot;
    const fill = (id, value, replaceable = []) => {
      const el = $(id);
      const v = cleanString(value, el.maxLength);
      if (v && (el.value.trim() === '' || replaceable.includes(el.value.trim()))) el.value = v;
    };
    fill('f_street', a.road || a.pedestrian || a.residential || a.footway);
    fill('f_number', a.house_number);
    fill('f_neighborhood', a.suburb || a.neighbourhood || a.quarter || a.city_district);
    fill('f_city', a.city || a.town || a.municipality || a.village, [DEFAULT_CITY]);
    if (wasClean) formSnapshot = serializeForm(); // preenchimento automático não conta como edição
  } catch (err) {
    console.warn('[endereço] busca reversa falhou', err);
  } finally {
    street.placeholder = originalPlaceholder;
  }
}

function resetCondoFields() {
  ['c_name', 'c_street', 'c_number', 'c_neighborhood', 'c_description', 'c_lat', 'c_lng', 'c_monthlyFee'].forEach((id) => { $(id).value = ''; });
  $('c_city').value = DEFAULT_CITY;
  CONDO_AMENITIES.forEach((k) => { $(`c_${k}`).checked = false; });
  condoFormPhotos = [];
  renderCondoPhotoThumbs();
}

function openCondoFields(mode) {
  condoFormMode = mode;
  editingCondoId = mode === 'edit' ? $('f_condoId').value || null : null;
  resetCondoFields();
  const condo = editingCondoId ? appState.condosById[editingCondoId] : null;
  if (condo) {
    const a = condo.address || {};
    $('c_name').value = condo.name;
    $('c_street').value = a.street || '';
    $('c_number').value = a.number || '';
    $('c_neighborhood').value = a.neighborhood || '';
    $('c_city').value = a.city || DEFAULT_CITY;
    $('c_description').value = condo.description || '';
    $('c_monthlyFee').value = condo.monthlyFee || '';
    if (condo.coordinates) { $('c_lat').value = condo.coordinates[0]; $('c_lng').value = condo.coordinates[1]; }
    CONDO_AMENITIES.forEach((k) => { $(`c_${k}`).checked = !!condo[k]; });
    condoFormPhotos = condo.photos.slice();
    renderCondoPhotoThumbs();
  }
  $('condoFieldsTitle').textContent = mode === 'edit' ? 'Editar condomínio' : 'Novo condomínio';
  $('condoFields').hidden = false;
  syncCondoButtons();
  $('c_name').focus();
}

function closeCondoFields() {
  condoFormMode = null;
  editingCondoId = null;
  resetCondoFields();
  $('condoFields').hidden = true;
  syncCondoButtons();
}

function syncCondoButtons() {
  const hasCondo = !!$('f_condoId').value;
  $('btnEditCondo').hidden = !hasCondo || condoFormMode === 'edit';
  $('btnNewCondo').hidden = condoFormMode === 'new';
}

function readCondoForm(propertyCoords) {
  if (!condoFormMode) return null;
  const name = $('c_name').value.trim();
  if (!name) {
    if (condoFormMode === 'new' && !condoFormPhotos.length && $('c_city').value === DEFAULT_CITY
        && !['c_street', 'c_number', 'c_neighborhood', 'c_description', 'c_monthlyFee', 'c_lat', 'c_lng'].some((id) => $(id).value)
        && !CONDO_AMENITIES.some((k) => $(`c_${k}`).checked)) return null;
    throw userError('Informe o nome do condomínio ou descarte o cadastro do condomínio.');
  }
  const base = condoFormMode === 'edit' ? appState.condosById[editingCondoId] : null;
  const cLat = toNumberOrNull($('c_lat').value);
  const cLng = toNumberOrNull($('c_lng').value);
  const condo = normalizeCondo({
    ...(base || {}),
    id: base ? base.id : uid('c'),
    name,
    address: {
      complement: base?.address.complement || '',
      street: $('c_street').value,
      number: $('c_number').value,
      neighborhood: $('c_neighborhood').value,
      city: $('c_city').value || DEFAULT_CITY
    },
    coordinates: cLat !== null && cLng !== null ? [cLat, cLng] : ((base && base.coordinates) || propertyCoords || null),
    description: $('c_description').value,
    photos: condoFormPhotos.slice(),
    monthlyFee: $('c_monthlyFee').value,
    ...Object.fromEntries(CONDO_AMENITIES.map((k) => [k, $(`c_${k}`).checked]))
  });
  return condo;
}

function refreshCondoSelect() {
  const select = $('f_condoId');
  const current = select.value;
  const sorted = [...appState.condos].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  select.innerHTML = '<option value="">Nenhum</option>' +
    sorted.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
  select.value = appState.condosById[current] ? current : '';
}

function readPropertyForm() {
  const existing = appState.editingPropertyId ? findProperty(appState.editingPropertyId) : null;
  const lat = toNumberOrNull($('f_lat').value);
  const lng = toNumberOrNull($('f_lng').value);
  const isLaunch = $('f_isLaunch').checked;
  const dealType = $('f_dealType').value;
  const now = Date.now();
  return {
    ...(existing || {}),
    id: existing ? existing.id : uid('p'),
    label: $('f_label').value.trim(),
    status: $('f_status').value,
    dealType,
    unitType: $('f_unitType').value,
    salePrice: dealType === 'aluguel' ? 0 : Number($('f_salePrice').value) || 0,
    rentPrice: dealType === 'venda' ? 0 : Number($('f_rentPrice').value) || 0,
    constructedArea: Number($('f_constructedArea').value) || 0,
    landArea: Number($('f_landArea').value) || 0,
    rooms: Number($('f_rooms').value) || 0,
    suites: Number($('f_suites').value) || 0,
    bathrooms: Number($('f_bathrooms').value) || 0,
    parkingSpaces: Number($('f_parkingSpaces').value) || 0,
    floor: $('f_floor').value !== '' ? Number($('f_floor').value) : null,
    furnished: $('f_furnished').value,
    petsAllowed: $('f_petsAllowed').value === 'true',
    isLaunch,
    totalUnits: isLaunch ? (Number($('f_totalUnits').value) || 0) : 0,
    availableUnits: isLaunch ? (Number($('f_availableUnits').value) || 0) : 0,
    address: {
      street: $('f_street').value.trim(),
      number: $('f_number').value.trim(),
      neighborhood: $('f_neighborhood').value.trim(),
      city: $('f_city').value.trim(),
      complement: $('f_complement').value.trim()
    },
    coordinates: lat !== null && lng !== null ? [lat, lng] : null,
    agentResponsible: $('f_agentResponsible').value.trim(),
    condoId: $('f_condoId').value || null,
    notes: $('f_notes').value.trim(),
    photos: formPhotos.slice(),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };
}

const FIELD_IDS = {
  unitType: 'f_unitType', dealType: 'f_dealType', salePrice: 'f_salePrice', rentPrice: 'f_rentPrice',
  street: 'f_street', totalUnits: 'f_totalUnits', availableUnits: 'f_availableUnits', coordinates: 'btnGeocodeAddress'
};

function clearFieldError(field) {
  const el = $(FIELD_IDS[field]);
  if (el) el.removeAttribute('aria-invalid');
}

function clearFormErrors() {
  const errorsEl = $('formErrors');
  errorsEl.textContent = '';
  errorsEl.classList.remove('show');
  Object.keys(FIELD_IDS).forEach(clearFieldError);
  $('formSteps').querySelectorAll('.has-error').forEach((el) => el.classList.remove('has-error'));
}

function showFormErrors(errors) {
  clearFormErrors();
  const errorsEl = $('formErrors');
  const list = document.createElement('ul');
  errors.forEach(({ message }) => {
    const li = document.createElement('li');
    li.textContent = message;
    list.append(li);
  });
  errorsEl.append(list);
  errorsEl.classList.add('show');
  let first = null;
  errors.forEach(({ field }) => {
    const el = field && $(FIELD_IDS[field]);
    if (!el) return;
    el.setAttribute('aria-invalid', 'true');
    const step = el.closest('.form-section').dataset.step;
    $('formSteps').querySelector(`[data-step="${step}"]`).classList.add('has-error');
    if (!first) first = el;
  });
  if (first) {
    if (first.id === 'f_totalUnits' || first.id === 'f_availableUnits') $('launchUnitsFields').hidden = false;
    goToFormStep(Number(first.closest('.form-section').dataset.step));
    first.focus();
    first.scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }
}

function setFormBusy(busy) {
  formBusy = busy;
  $('propertyFormEl').inert = busy;
  const btn = $('btnSaveForm');
  btn.disabled = busy;
  btn.textContent = busy ? 'Salvando...' : 'Salvar';
}

async function savePropertyForm(event) {
  event.preventDefault();
  if (formBusy) return;
  // Enter no meio de um cadastro novo avança; salvar é só na última etapa
  if (!appState.editingPropertyId && formStep < FORM_STEPS - 1) { goToFormStep(formStep + 1, { focus: true }); return; }
  if (pendingPhotos || $('btnGeocodeAddress').disabled || $('btnGeocodeCondo').disabled) {
    showFormErrors([{ message: 'Aguarde o processamento das fotos ou a busca do endereço antes de salvar.' }]);
    return;
  }
  const property = readPropertyForm();
  const errors = validateProperty(property);
  const normalized = normalizeProperty(property);
  for (const [key, value] of Object.entries(property)) {
    const input = $('f_' + key);
    if (input?.type === 'number' && !input.disabled && (input.validity.badInput || normalized[key] !== value)) {
      errors.push({ field: key, message: 'Valor inválido em ' + input.labels[0].textContent.trim() + '.' });
    }
  }
  const fee = $('c_monthlyFee');
  if (condoFormMode && (fee.validity.badInput || cleanNumber(fee.value) !== Number(fee.value))) {
    errors.push({ message: 'Valor de condomínio inválido.' });
  }
  if (errors.length) { showFormErrors(errors); return; }
  clearFormErrors();
  const existing = findProperty(property.id);
  setFormBusy(true);
  try {
    const condo = readCondoForm(property.coordinates);
    if (condo) property.condoId = condo.id;
    property.statusChangedAt = existing && existing.status === property.status
      ? (existing.statusChangedAt || existing.updatedAt || property.updatedAt)
      : property.updatedAt;
    await dbPutMany(condo ? [condo] : [], [property]);
    if (condo) {
      const idx = appState.condos.findIndex((c) => c.id === condo.id);
      if (idx >= 0) appState.condos[idx] = condo; else appState.condos.push(condo);
      appState.condosById[condo.id] = condo;
    }
  } catch (err) {
    console.error(err);
    showFormErrors([{ field: null, message: err.userMessage || 'Não foi possível salvar o imóvel. Tente de novo.' }]);
    return;
  } finally {
    setFormBusy(false);
  }
  const idx = appState.properties.findIndex((p) => p.id === property.id);
  if (idx >= 0) appState.properties[idx] = property; else appState.properties.push(property);
  upsertMarker(property);
  if (appState.mapMode === 'condominio') renderCondoMarkers();
  notifyPropertiesUpdated();
  closePropertyForm();
  toast(existing ? 'Alterações salvas.' : 'Imóvel salvo.', {
    type: 'ok',
    action: existing ? null : { label: 'Ver detalhes', onClick: () => openPropertyDetail(property.id) }
  });
}

/* === SECTION: ADD MODE === */
function setAddMode(on) {
  appState.addMode = on;
  if (on) map.closePopup(); // popup aberto engolia o toque que marca o ponto
  $('mapWrap').classList.toggle('adding', on);
  $('btnAddProperty').classList.toggle('active', on);
  $('btnAddProperty').setAttribute('aria-pressed', String(on));
  $('map').classList.toggle('add-mode', on);
  $('addHint').hidden = !on;
}

function startAddMode() {
  if (currentRoute.view !== 'mapa') navigate('#/mapa');
  if (appState.mapMode !== 'unidade') setMapMode('unidade');
  setDrawer(false);
  setAddMode(!appState.addMode);
}

/* === SECTION: PHOTOS === */
let formPhotos = [];
let condoFormPhotos = [];

async function resizeImageToBlob(file, maxWidth) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Imagem ilegível'));
      image.src = url;
    });
    const scale = Math.min(1, maxWidth / img.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao gerar imagem'))), 'image/jpeg', 0.85);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

// reencoda em JPEG pelo canvas (descarta metadados/conteúdo que não seja pixel)
async function addPhotos(fileList, target) {
  const all = Array.from(fileList || []);
  let failed = 0;
  let overLimit = 0;
  for (const file of all) {
    if (target.length >= MAX_PHOTOS) { overLimit += 1; continue; }
    if (!file.type.startsWith('image/')) { failed += 1; continue; }
    try {
      pendingPhotos += 1;
      const blob = await resizeImageToBlob(file, 1600);
      if (target.length < MAX_PHOTOS) target.push(blob);
      else overLimit += 1;
    } catch (err) {
      console.warn('[fotos]', file.name, err);
      failed += 1;
    } finally {
      pendingPhotos -= 1;
    }
  }
  if (failed) toast(`Não foi possível ler ${failed === 1 ? '1 arquivo' : `${failed} arquivos`}. Use fotos JPG, PNG ou WebP.`, { type: 'error' });
  if (overLimit) toast(`Limite de ${MAX_PHOTOS} fotos por cadastro. ${plural(overLimit, 'foto ficou', 'fotos ficaram')} de fora.`, { type: 'error' });
}

function renderPhotoThumbnails(photos, wrapId, onRemove) {
  const wrap = $(wrapId);
  wrap.innerHTML = '';
  photos.forEach((blob, idx) => {
    const thumb = document.createElement('div');
    thumb.className = 'photo-thumb';
    const img = document.createElement('img');
    img.src = blobUrl(blob);
    img.alt = `Foto ${idx + 1}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'photo-thumb-remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remover foto ${idx + 1}`);
    remove.addEventListener('click', () => onRemove(idx));
    thumb.append(img, remove);
    wrap.append(thumb);
  });
}

function renderFormPhotoThumbs() {
  renderPhotoThumbnails(formPhotos, 'photoThumbs', (idx) => { formPhotos.splice(idx, 1); renderFormPhotoThumbs(); });
}

function renderCondoPhotoThumbs() {
  renderPhotoThumbnails(condoFormPhotos, 'condoPhotoThumbs', (idx) => { condoFormPhotos.splice(idx, 1); renderCondoPhotoThumbs(); });
}

/* === SECTION: FILTERS === */
// UI dos filtros em JS puro. Antes era Alpine, que avalia expressões com eval e obrigava
// 'unsafe-eval' na CSP. O filtro em si roda em applyFilters(); aqui só estado + botões + campos.
const COUNT_OPTIONS = (allLabel) => [['', allLabel], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4+']];
const FILTER_GROUPS = {
  dealType: { kind: 'single', options: [['ambos', 'Ambos'], ['venda', 'Comprar'], ['aluguel', 'Alugar']] },
  unitTypes: { kind: 'toggle', className: 'type-btn', icons: true, options: UNIT_TYPES.map((v) => [v, UNIT_TYPE_LABELS[v]]) },
  status: { kind: 'toggle', className: 'chip', options: STATUS_OPTIONS.map((v) => [v, STATUS_LABELS[v]]) },
  roomsMin: { kind: 'count', className: 'chip', options: COUNT_OPTIONS('Todos') },
  bathroomsMin: { kind: 'count', className: 'chip', options: COUNT_OPTIONS('Todos') },
  parkingMin: { kind: 'count', className: 'chip', options: COUNT_OPTIONS('Todas') },
  furnished: { kind: 'single', options: [['qualquer', 'Qualquer'], ['sim', 'Sim'], ['não', 'Não'], ['parcial', 'Parcial']] },
  petsAllowed: { kind: 'single', options: [['qualquer', 'Qualquer'], ['true', 'Sim'], ['false', 'Não']] },
  amenities: { kind: 'toggle', className: 'chip', options: Object.entries(AMENITY_LABELS) }
};

let filterState = defaultFilters();

// valor do botão (sempre string no data-attribute) -> valor do estado
function filterValueFromRaw(kind, raw) {
  if (kind === 'count') return raw === '' ? null : Number(raw);
  return raw;
}

function isFilterOptionActive(state, key, raw) {
  const group = FILTER_GROUPS[key];
  if (!group) return false;
  if (group.kind === 'toggle') return Array.isArray(state[key]) && state[key].includes(raw);
  return (state[key] ?? null) === filterValueFromRaw(group.kind, raw);
}

// estado novo a partir de um clique (não muta o anterior)
function nextFilterState(state, key, raw) {
  const group = FILTER_GROUPS[key];
  if (!group) return state;
  if (group.kind === 'toggle') {
    const list = Array.isArray(state[key]) ? state[key] : [];
    return { ...state, [key]: list.includes(raw) ? list.filter((v) => v !== raw) : [...list, raw] };
  }
  return { ...state, [key]: filterValueFromRaw(group.kind, raw) };
}

function hasActiveFilters(state) {
  return JSON.stringify(cleanFilters(state)) !== JSON.stringify(defaultFilters());
}

(function selfCheckFilterUi() {
  const d = defaultFilters();
  console.assert(isFilterOptionActive(d, 'roomsMin', '') && !isFilterOptionActive(d, 'roomsMin', '2'), 'ASSERT FAIL: "Todos" deveria vir ativo');
  const s1 = nextFilterState(d, 'roomsMin', '3');
  console.assert(s1.roomsMin === 3 && d.roomsMin === null, 'ASSERT FAIL: nextFilterState count (sem mutar)');
  const s2 = nextFilterState(nextFilterState(d, 'status', 'vendido'), 'status', 'alugado');
  console.assert(s2.status.join() === 'vendido,alugado' && nextFilterState(s2, 'status', 'vendido').status.join() === 'alugado', 'ASSERT FAIL: nextFilterState toggle');
  console.assert(isFilterOptionActive(nextFilterState(d, 'petsAllowed', 'false'), 'petsAllowed', 'false'), 'ASSERT FAIL: single');
  console.assert(!hasActiveFilters({ ...d, priceMax: '', query: '  ' }) && hasActiveFilters(s1), 'ASSERT FAIL: hasActiveFilters');
  console.log('[self-check] UI de filtros OK');
})();

function renderFilterControls() {
  document.querySelectorAll('[data-filter-group]').forEach((wrap) => {
    const key = wrap.dataset.filterGroup;
    const group = FILTER_GROUPS[key];
    if (!group) return;
    wrap.innerHTML = group.options.map(([raw, label]) => {
      const cls = group.className ? ` class="${group.className}"` : '';
      const inner = group.icons
        ? `<span aria-hidden="true">${TYPE_ICONS[raw] || ''}</span><span>${escapeHtml(label)}</span>`
        : escapeHtml(label);
      return `<button type="button"${cls} data-filter-key="${escapeHtml(key)}" data-filter-value="${escapeHtml(raw)}" aria-pressed="false">${inner}</button>`;
    }).join('');
  });
}

function syncFilterUi() {
  document.querySelectorAll('[data-filter-key]').forEach((btn) => {
    const active = isFilterOptionActive(filterState, btn.dataset.filterKey, btn.dataset.filterValue);
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-filter-input]').forEach((input) => {
    const value = filterState[input.dataset.filterInput];
    const want = value == null ? '' : String(value);
    if (input.value !== want) input.value = want; // estado veio do próprio campo: igual, não mexe no cursor
  });
  const active = hasActiveFilters(filterState);
  document.querySelectorAll('.reset-link[data-action="reset-filters"]').forEach((el) => { el.hidden = !active; });
  syncQuickFilters();
  const advCount = advancedFiltersActiveCount(filterState);
  $('advCount').hidden = advCount === 0;
  $('advCount').textContent = String(advCount);
  const count = activeFilterCount(filterState);
  $('filterCount').hidden = count === 0;
  $('filterCount').textContent = String(count);
}

// a lateral de filtros começa recolhida: o número no botão "Filtrar" avisa o que está ativo lá dentro
function activeFilterCount(state) {
  const f = cleanFilters(state);
  return advancedFiltersActiveCount(f) + [
    f.dealType !== 'ambos', f.unitTypes.length > 0, f.status.length > 0, f.priceMin != null || f.priceMax != null, f.roomsMin != null
  ].filter(Boolean).length;
}

function syncQuickFilters() {
  const { dealType, status, priceMax } = cleanFilters(filterState);
  const price = priceMax == null ? '' : String(priceMax);
  $('quickDeal').value = dealType;
  $('quickStatus').value = status.length > 1 ? 'varios' : status[0] || '';
  $('quickPrice').value = [...$('quickPrice').options].some((o) => o.value === price) ? price : 'outro';
  $('quickDeal').classList.toggle('on', dealType !== 'ambos');
  $('quickStatus').classList.toggle('on', status.length > 0);
  $('quickPrice').classList.toggle('on', priceMax != null);
}

function initQuickFilters() {
  const bind = (id, patch) => $(id).addEventListener('change', (e) => {
    filterState = { ...filterState, ...patch(e.target.value) };
    commitFilters();
  });
  bind('quickDeal', (v) => ({ dealType: v }));
  bind('quickStatus', (v) => ({ status: v ? [v] : [] }));
  bind('quickPrice', (v) => ({ priceMax: v }));
}

function commitFilters() {
  syncFilterUi();
  applyFilters(filterState);
}

// usado pelos KPIs do painel e pelos botões "Limpar"
function setFilters(partial = {}) {
  filterState = { ...defaultFilters(), ...partial };
  commitFilters();
}

function initFilterUi() {
  renderFilterControls();
  initQuickFilters();
  $('filterPanel').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter-key]');
    if (!btn) return;
    filterState = nextFilterState(filterState, btn.dataset.filterKey, btn.dataset.filterValue);
    commitFilters();
  });
  document.addEventListener('input', (e) => {
    const input = e.target.closest && e.target.closest('[data-filter-input]');
    if (!input) return;
    filterState = { ...filterState, [input.dataset.filterInput]: input.value };
    commitFilters();
  });
  syncFilterUi();
}

// Filtros que ficam atrás de "Mais filtros"; o badge no <summary> evita filtro oculto ativo sem aviso.
function advancedFiltersActiveCount(f) {
  const set = (v) => v != null && v !== '';
  return [
    set(f.bathroomsMin), set(f.parkingMin), set(f.suitesMin), set(f.areaMin) || set(f.areaMax),
    f.furnished !== 'qualquer', f.petsAllowed !== 'qualquer',
    f.neighborhood.trim() !== '', f.agentResponsible.trim() !== '', f.amenities.length > 0
  ].filter(Boolean).length;
}

(function selfCheckAdvancedFilters() {
  console.assert(advancedFiltersActiveCount(defaultFilters()) === 0, 'ASSERT FAIL: advancedFiltersActiveCount deveria ser 0 sem filtros');
  console.assert(advancedFiltersActiveCount({ ...defaultFilters(), bathroomsMin: 2, areaMax: 90, areaMin: 50, amenities: ['pool', 'gym'], neighborhood: ' ', priceMin: 1 }) === 3, 'ASSERT FAIL: advancedFiltersActiveCount deveria contar banheiros+área+amenidades e ignorar básicos/vazios');
  console.assert(JSON.stringify(cleanFilters({ ...defaultFilters(), priceMax: '' })) === JSON.stringify(defaultFilters()), 'ASSERT FAIL: cleanFilters deveria tratar campo apagado como sem filtro');
  console.log('[self-check] Filtros avançados OK');
})();

function applyFilters(rawFilters) {
  lastFilters = cleanFilters(rawFilters);
  const filtered = appState.properties.filter((p) => matchesFilters(p, appState.condosById, lastFilters));
  const filteredIds = new Set(filtered.map((p) => p.id));
  Object.entries(markersById).forEach(([id, marker]) => {
    const shouldShow = filteredIds.has(id);
    const isShown = markersLayer.hasLayer(marker);
    if (shouldShow && !isShown) marker.addTo(markersLayer);
    if (!shouldShow && isShown) markersLayer.removeLayer(marker);
  });
  const count = filtered.length.toLocaleString('pt-BR');
  $('resultCount').textContent = filtered.length === 1 ? '1 imóvel encontrado' : `${count} imóveis encontrados`;
  if (appState.mapMode === 'condominio') {
    renderCondoMarkers();
    if ($('shell').dataset.view === 'mapa') { renderCondoList(); renderMapKpis(filtered.length); return; }
  }
  renderList(filtered);
  renderMapKpis(filtered.length);
}

/* === SECTION: LIST === */
// item da lista e pino abertos andam juntos: clicar em um marca o outro
let selectedListId = null;

function markListSelection(id, { scroll = false } = {}) {
  selectedListId = id;
  $('listItems').querySelectorAll('.list-item').forEach((el) => {
    const selected = el.dataset.id === id;
    el.classList.toggle('selected', selected);
    if (selected && scroll) el.scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  });
}

function renderCondoList() {
  const condos = appState.condos.filter((c) => condoMarkersById[c.id]);
  $('resultCount').textContent = plural(condos.length, 'condomínio', 'condomínios');
  $('listItems').innerHTML = condos.map((c) => {
    const units = appState.properties.filter((p) => p.condoId === c.id);
    const available = units.filter((p) => p.status === 'disponivel').length;
    const photo = photoUrls(c)[0] || units.map((p) => photoUrls(p)[0]).find(Boolean);
    return `<article class="list-item" data-action="focus-condo" data-id="${escapeHtml(c.id)}">
      ${photo
        ? `<img src="${escapeHtml(photo)}" class="list-item-photo" alt="" loading="lazy">`
        : `<div class="list-item-photo list-item-photo-empty">${ICONS.building}</div>`}
      <div class="list-item-body">
        <button type="button" class="list-item-title" data-action="focus-condo" data-id="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>
        <div class="list-item-addr">${escapeHtml(c.address.neighborhood || c.address.city || '-')}</div>
        <div class="list-item-specs">${available} de ${units.length} disponíveis</div>
        <span class="list-item-more">Ver unidades</span>
      </div>
    </article>`;
  }).join('') || `<div class="list-empty">
      <p>${hasActiveFilters(lastFilters) ? 'Nenhum condomínio com esses filtros.' : 'Nenhum condomínio com unidade cadastrada ainda.'}</p>
      ${hasActiveFilters(lastFilters) ? '<button type="button" class="ghost" data-action="reset-filters">Limpar filtros</button>' : ''}
    </div>`;
  markListSelection(selectedListId);
}

function renderList(properties) {
  const wrap = $('listItems');
  if (!properties.length) {
    const none = appState.properties.length === 0;
    wrap.innerHTML = `<div class="list-empty">
      <p>${none ? 'Nenhum imóvel cadastrado ainda.' : 'Nenhum imóvel com esses filtros.'}</p>
      ${none
        ? '<button type="button" data-action="start-add">Adicionar imóvel</button>'
        : '<button type="button" class="ghost" data-action="reset-filters">Limpar filtros</button>'}
    </div>`;
    return;
  }
  wrap.innerHTML = properties.map((p) => {
    const id = escapeHtml(p.id);
    const addr = p.address || {};
    const photo = photoUrls(p)[0];
    const specs = specsHtml(p, ['rooms', 'bathrooms', 'constructedArea']);
    return `<article class="list-item" data-action="focus-map" data-id="${id}">
      ${photo
        ? `<img src="${escapeHtml(photo)}" class="list-item-photo" alt="" loading="lazy">`
        : `<div class="list-item-photo list-item-photo-empty">${TYPE_ICONS[p.unitType] || ICONS.house}</div>`}
      <div class="list-item-body">
        <div class="list-item-top">
          <button type="button" class="list-item-title" data-action="detail" data-id="${id}">${escapeHtml(priceLabelFor(p))}</button>
          ${statusPillHtml(p.status, 'list-item-status')}
        </div>
        <div class="list-item-addr">${escapeHtml(p.label || UNIT_TYPE_LABELS[p.unitType] || p.unitType)} · ${escapeHtml(addr.neighborhood || '-')}</div>
        ${specs ? `<div class="list-item-specs">${specs}</div>` : ''}
        ${p.isLaunch ? unitStepperHtml(p, { compact: true }) : ''}
      </div>
    </article>`;
  }).join('');
}

/* === SECTION: BACKUP === */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// só aceita data: URL de imagem (antes era fetch(dataUrl): uma URL http no backup virava requisição de rede)
const DATA_URL_RE = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/;
function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length > 20000000) return null;
  const m = DATA_URL_RE.exec(dataUrl);
  if (!m) return null;
  try {
    if (Uint8Array.fromBase64) return new Blob([Uint8Array.fromBase64(m[2])], { type: m[1] }); // bem mais rápido com muitas fotos
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1] });
  } catch {
    return null;
  }
}

(function selfCheckBackup() {
  console.assert(dataUrlToBlob('https://exemplo.com/x.png') === null, 'ASSERT FAIL: dataUrlToBlob deveria recusar URL http');
  console.assert(dataUrlToBlob('data:text/html;base64,PGI+') === null, 'ASSERT FAIL: dataUrlToBlob deveria recusar tipo não imagem');
  const blob = dataUrlToBlob('data:image/png;base64,iVBORw0KGgo=');
  console.assert(blob instanceof Blob && blob.size === 8 && blob.type === 'image/png', 'ASSERT FAIL: dataUrlToBlob deveria decodificar PNG');
  console.log('[self-check] Backup OK');
})();

async function photosToBase64(record) {
  const photos = [];
  for (const photo of record.photos || []) {
    photos.push(await blobToBase64(photo instanceof Blob ? photo : await (await fetch(blobUrl(photo))).blob()));
  }
  return { ...record, photos };
}

async function exportBackup() {
  const btn = $('btnExport');
  btn.disabled = true;
  try {
    const [rawCondos, rawProperties] = await dbGetAll();
    const properties = rawProperties.map(normalizeProperty).filter(Boolean);
    const condos = rawCondos.map(normalizeCondo).filter(Boolean);
    const skipped = rawProperties.length + rawCondos.length - properties.length - condos.length;
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      properties: await Promise.all(properties.map(photosToBase64)),
      condos: await Promise.all(condos.map(photosToBase64)) // v1 perdia as fotos dos prédios
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mapa-imoveis-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000); // no programa, a janela "Salvar como" pode ficar aberta um tempo
    toast(`Backup exportado: ${plural(properties.length, 'imóvel', 'imóveis')} e ${plural(condos.length, 'condomínio', 'condomínios')}.${skipped ? ` Atenção: ${plural(skipped, 'registro ilegível ficou', 'registros ilegíveis ficaram')} de fora.` : ''}`, skipped ? { type: 'error', duration: 10000 } : { type: 'ok' });
  } catch (err) {
    console.error(err);
    toast('Não foi possível exportar o backup.', { type: 'error' });
  } finally {
    btn.disabled = false;
  }
}

// Aproveita tudo que dá para ler e conta o que ficaria de fora: um registro ruim não pode impedir a restauração do resto
function decodeRecords(records, normalize, legacy = false) {
  const ids = new Set();
  const out = { records: [], skipped: 0, lostPhotos: 0 };
  for (const record of records) {
    const raw = record && Array.isArray(record.photos) ? record.photos : [];
    // a versão 1 exportava foto de condomínio como {}: não é foto perdida neste arquivo
    const encoded = raw.filter((p) => !(legacy && p && p.constructor === Object && !Object.keys(p).length));
    const photos = encoded.map(dataUrlToBlob).filter(Boolean);
    const result = record && !ids.has(record.id) ? normalize({ ...record, photos }) : null;
    if (!result) { out.skipped += 1; continue; }
    ids.add(result.id);
    out.lostPhotos += encoded.length - photos.length;
    out.records.push(result);
  }
  return out;
}

async function importBackup(file) {
  if (file.size > 300 * 1024 * 1024) { toast('Arquivo grande demais para importar (máx. 300 MB).', { type: 'error' }); return; }
  let payload;
  try {
    payload = JSON.parse(await file.text());
  } catch (err) {
    console.error(err);
    toast('Arquivo de backup inválido ou corrompido.', { type: 'error' });
    return;
  }
  if (!payload || !Array.isArray(payload.properties) || !Array.isArray(payload.condos)) {
    toast('Esse arquivo não é um backup do mapa (faltam imóveis/condomínios).', { type: 'error' });
    return;
  }
  if (payload.version > 2) {
    toast('Este backup é de uma versão mais nova do mapa. Recarregue a página e tente de novo.', { type: 'error' });
    return;
  }
  const legacy = payload.version !== 2;
  const decodedCondos = decodeRecords(payload.condos, normalizeCondo, legacy);
  const decodedProperties = decodeRecords(payload.properties, normalizeProperty);
  const condos = decodedCondos.records;
  const properties = decodedProperties.records;
  const skipped = decodedCondos.skipped + decodedProperties.skipped;
  const lostPhotos = decodedCondos.lostPhotos + decodedProperties.lostPhotos;
  const losses = [skipped && plural(skipped, 'registro ilegível ou repetido', 'registros ilegíveis ou repetidos'),
    lostPhotos && plural(lostPhotos, 'foto ilegível', 'fotos ilegíveis')].filter(Boolean).join(' e ');
  const ok = await confirmDialog({
    title: 'Importar backup?',
    message: `${plural(properties.length, 'imóvel', 'imóveis')} e ${plural(condos.length, 'condomínio', 'condomínios')}. Registros com o mesmo código serão substituídos; os demais continuam como estão.${losses ? ` Atenção: vai ficar de fora ${losses}.` : ''}`,
    confirmLabel: 'Importar'
  });
  if (!ok) return;
  try {
    await dbPutMany(condos, properties, legacy);
  } catch (err) {
    console.error(err);
    toast('Erro ao importar o backup. Nada foi alterado.', { type: 'error' });
    return;
  }
  try {
    await loadAllProperties();
    if (appState.mapMode === 'condominio') renderCondoMarkers();
    toast(`Importação concluída: ${plural(properties.length, 'imóvel', 'imóveis')} e ${plural(condos.length, 'condomínio', 'condomínios')}.`, { type: 'ok', duration: 7000 });
  } catch (err) {
    console.error(err);
    toast('Backup salvo. Falha ao atualizar a tela. Recarregue a página.', { type: 'error' });
  }
}

/* === SECTION: LAYOUT === */
function setDrawer(open) {
  $('sidebar').classList.toggle('open', open);
  $('drawerBackdrop').classList.toggle('show', open);
  $('btnHudFilter').setAttribute('aria-expanded', String(open || (!narrowMq.matches && !$('sidebar').classList.contains('collapsed'))));
}

function setListHidden(hidden, { persist = false } = {}) {
  $('listPanel').classList.toggle('hidden', hidden);
  $('btnToggleList').textContent = hidden ? 'Mostrar lista' : 'Ocultar lista';
  $('btnToggleList').setAttribute('aria-expanded', String(!hidden));
  if (persist) savePrefs({ listVisible: !hidden });
}

function setSidebarCollapsed(collapsed, { persist = true } = {}) {
  // largura arrastada fica inline e venceria o .collapsed; guarda e restaura
  const sb = $('sidebar');
  if (collapsed) { if (sb.style.width) sb.dataset.w = sb.style.width; sb.style.width = ''; } else { sb.style.width = sb.dataset.w || ''; }
  sb.classList.toggle('collapsed', collapsed);
  $('btnCollapseSidebar').classList.toggle('collapsed', collapsed);
  const label = collapsed ? 'Mostrar lateral' : 'Ocultar lateral';
  $('btnCollapseSidebar').title = label;
  $('btnCollapseSidebar').setAttribute('aria-label', label);
  $('btnCollapseSidebar').setAttribute('aria-expanded', String(!collapsed));
  $('btnHudFilter').setAttribute('aria-expanded', String(!collapsed));
  if (persist) savePrefs({ sidebarCollapsed: collapsed });
}

function initSidebarResize() {
  const handle = $('sidebarResizeHandle');
  const sidebar = $('sidebar');
  let dragging = false;
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#btnCollapseSidebar') || sidebar.classList.contains('collapsed')) return;
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('dragging');
    e.preventDefault();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const left = sidebar.getBoundingClientRect().left;
    sidebar.style.width = `${Math.round(Math.min(600, Math.max(260, e.clientX - left)))}px`;
  });
  const stop = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('dragging');
    savePrefs({ sidebarWidth: parseInt(sidebar.style.width, 10) || null });
  };
  handle.addEventListener('pointerup', stop);
  handle.addEventListener('pointercancel', stop);
}

// apresentação do topo (hero): some com o botão "Ocultar" e fica oculta nas próximas visitas
function setHeroHidden(hidden, { persist = true } = {}) {
  $('shell').classList.toggle('no-hero', hidden);
  if (persist) savePrefs({ heroHidden: hidden });
  if (map) map.invalidateSize();
}

function showHero() {
  setHeroHidden(false);
  $('btnHideHero').focus({ preventScroll: true });
}

function hideHero() {
  setHeroHidden(true);
  // o botão "Ocultar" sumiu: foco passa pro botão fixo "Apresentação" (ou pro painel, se ele não couber na tela)
  const showBtn = $('btnShowHero');
  if (showBtn.offsetParent) showBtn.focus({ preventScroll: true });
  else $('contentPanel').focus({ preventScroll: true });
  toast('Apresentação oculta.', { action: { label: 'Mostrar de novo', onClick: showHero } });
}

function applyLayoutPrefs() {
  // padrão: lista ao lado do mapa, filtros e apresentação recolhidos; o que a pessoa muda fica guardado
  if (prefs.heroHidden !== false) setHeroHidden(true, { persist: false });
  const width = Number(prefs.sidebarWidth);
  if (width >= 260 && width <= 600) $('sidebar').style.width = `${width}px`;
  if (prefs.sidebarCollapsed !== false && !narrowMq.matches) setSidebarCollapsed(true, { persist: false });
  setListHidden(!(prefs.listVisible !== false && !narrowMq.matches));
}

/* === SECTION: ACTIONS (delegação) === */
const ACTIONS = {
  detail: (el) => openPropertyDetail(el.dataset.id),
  edit: (el) => { const p = findProperty(el.dataset.id); if (p) { map.closePopup(); openPropertyForm(null, p); } },
  delete: (el) => deleteProperty(el.dataset.id),
  simulate: (el) => { const p = findProperty(el.dataset.id); if (p) simulateFinancing(p); },
  units: (el) => adjustAvailableUnits(el.dataset.id, Number(el.dataset.delta) || 0),
  'focus-map': (el) => {
    if (currentRoute.view === 'imoveis') { openPropertyDetail(el.dataset.id); return; }
    focusPropertyOnMap(el.dataset.id);
    if (narrowMq.matches) setListHidden(true);
  },
  'focus-condo': (el) => {
    const marker = condoMarkersById[el.dataset.id];
    if (!marker) return;
    if (narrowMq.matches) setListHidden(true);
    focusMarker(marker);
  },
  agenciar: (el) => registerAgencyRequest(el.dataset.id),
  'condo-gallery': (el) => condoGalleryStep(el, Number(el.dataset.delta) || 0),
  'detail-photo': (el) => {
    const p = findProperty(currentRoute.id);
    if (!p) return;
    detailPhotoIdx = Number(el.dataset.idx) || 0;
    renderDetailGallery(p);
  },
  'toggle-desc': (el) => toggleDetailDescription(el),
  'sales-period': (el) => { dashSalesPeriodDays = Number(el.dataset.days) || 30; renderSalesCard(); },
  kpi: (el) => {
    setFilters(el.dataset.status ? { status: [el.dataset.status] } : {});
    navigate('#/mapa');
    setListHidden(false);
  },
  // card de status sob o mapa: liga/desliga filtro só daquele status e mantém os demais filtros
  'map-kpi': (el) => {
    const s = el.dataset.status;
    const isOnlyThis = filterState.status.length === 1 && filterState.status[0] === s;
    filterState = { ...filterState, status: !s || isOnlyThis ? [] : [s] };
    commitFilters();
  },
  'reset-filters': () => setFilters({}),
  'start-add': () => startAddMode()
};

function isTypingTarget(el) {
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

function initActions() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const handler = ACTIONS[el.dataset.action];
    if (!handler) return;
    e.preventDefault();
    handler(el);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.querySelector('dialog[open]')) return; // o próprio <dialog> trata
      if ($('propertyForm').classList.contains('open')) {
        // sem preventDefault, o mesmo Esc vira "close request" e fecha na hora o <dialog> de confirmação recém-aberto
        e.preventDefault();
        requestCloseForm();
        return;
      }
      if (appState.addMode) { setAddMode(false); return; }
      if ($('sidebar').classList.contains('open')) setDrawer(false);
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target) && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      $('quickSearch').focus();
      $('quickSearch').select();
    }
  });
}

function bindUi() {
  // mapa e amenidades
  $('amenityItems').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-key]');
    if (!btn) return;
    togglePoiCategory(btn.dataset.key);
    btn.classList.toggle('off', !poiEnabled[btn.dataset.key]);
    btn.setAttribute('aria-pressed', String(poiEnabled[btn.dataset.key]));
  });
  map.on('popupopen popupclose', (e) => {
    const content = e.popup.getElement();
    const record = content && content.querySelector('[data-condo-id], [data-id]');
    if (!record) return;
    markListSelection(e.type === 'popupopen' ? record.dataset.condoId || record.dataset.id : null, { scroll: true });
  });
  $('btnAmenityToggle').addEventListener('click', () => {
    $('btnAmenityToggle').setAttribute('aria-expanded', String($('amenityBox').classList.toggle('open')));
  });
  map.on('moveend', () => {
    clearTimeout(poiFetchTimer);
    poiFetchTimer = setTimeout(fetchAndRenderPois, 600);
  });
  map.on('click', (e) => {
    if (!appState.addMode) return;
    setAddMode(false);
    openPropertyForm([e.latlng.lat, e.latlng.lng], null);
    prefillAddressFromCoords(e.latlng.lat, e.latlng.lng);
  });
  new ResizeObserver(([entry]) => {
    map.invalidateSize();
    $('map').style.setProperty('--map-h', `${Math.round(entry.contentRect.height)}px`); // a foto do popup encolhe em mapa baixo
  }).observe($('map'));

  // cabeçalho e navegação
  $('tabList').addEventListener('click', () => navigate('#/imoveis'));
  $('tabMap').addEventListener('click', () => navigate('#/mapa'));
  $('tabDashboard').addEventListener('click', () => navigate('#/painel'));
  $('tabFinancing').addEventListener('click', () => navigate('#/financiamento'));
  document.querySelectorAll('.explore-item').forEach((el) => el.addEventListener('click', () => navigate(`#/${el.dataset.view}`)));
  $('btnDetailBack').addEventListener('click', leaveDetail);
  $('btnAddProperty').addEventListener('click', startAddMode);
  $('btnAddCancel').addEventListener('click', () => setAddMode(false));
  $('btnAddByAddress').addEventListener('click', () => { setAddMode(false); openPropertyForm(null, null); });
  $('quickSearch').addEventListener('input', () => { if (VIEW_IDS[currentRoute.view] !== 'mapView') navigate('#/mapa'); });
  // placeholder longo cortava no celular ("Buscar ende"); aria-label segue descrevendo o campo
  const searchPlaceholder = $('quickSearch').placeholder;
  const narrowScreen = window.matchMedia('(max-width: 599px)');
  const syncSearchPlaceholder = () => { $('quickSearch').placeholder = narrowScreen.matches ? 'Buscar' : searchPlaceholder; };
  narrowScreen.addEventListener('change', syncSearchPlaceholder);
  syncSearchPlaceholder();
  $('btnExport').addEventListener('click', exportBackup);
  $('btnImport').addEventListener('click', () => $('importFileInput').click());
  $('userMenu').addEventListener('click', (e) => { if (e.target.closest('button')) $('userMenu').hidePopover(); });
  $('importFileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) importBackup(file);
    e.target.value = '';
  });

  // formulário
  $('propertyFormEl').addEventListener('submit', savePropertyForm);
  $('btnCancelForm').addEventListener('click', requestCloseForm);
  $('btnStepBack').addEventListener('click', () => goToFormStep(formStep - 1, { focus: true }));
  $('btnStepNext').addEventListener('click', () => goToFormStep(formStep + 1, { focus: true }));
  $('formSteps').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-step]');
    if (btn) goToFormStep(Number(btn.dataset.step));
  });
  $('formBackdrop').addEventListener('click', requestCloseForm);
  $('btnGeocodeAddress').addEventListener('click', () => geocodeAddress('f'));
  $('btnGeocodeCondo').addEventListener('click', () => geocodeAddress('c'));
  $('btnNewCondo').addEventListener('click', () => { if (condoFormMode === 'new') closeCondoFields(); else openCondoFields('new'); });
  $('btnEditCondo').addEventListener('click', () => openCondoFields('edit'));
  $('btnCondoDiscard').addEventListener('click', closeCondoFields);
  $('f_condoId').addEventListener('change', () => { if (condoFormMode === 'edit') closeCondoFields(); else syncCondoButtons(); });
  $('f_dealType').addEventListener('change', syncPriceFields);
  $('f_isLaunch').addEventListener('change', () => { $('launchUnitsFields').hidden = !$('f_isLaunch').checked; });
  $('propertyFormEl').addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid');
  });
  $('f_photos').addEventListener('change', async (e) => {
    await addPhotos(e.target.files, formPhotos);
    renderFormPhotoThumbs();
    e.target.value = '';
  });
  $('c_photos').addEventListener('change', async (e) => {
    await addPhotos(e.target.files, condoFormPhotos);
    renderCondoPhotoThumbs();
    e.target.value = '';
  });

  // layout
  narrowMq.addEventListener('change', () => {
    setDrawer(false);
    if (narrowMq.matches) setListHidden(true);
  });
  $('drawerBackdrop').addEventListener('click', () => setDrawer(false));
  $('btnDrawerClose').addEventListener('click', () => setDrawer(false));
  $('btnCollapseSidebar').addEventListener('click', () => setSidebarCollapsed(!$('sidebar').classList.contains('collapsed')));
  $('btnHideHero').addEventListener('click', hideHero);
  $('btnShowHero').addEventListener('click', showHero);
  $('btnToggleList').addEventListener('click', () => setListHidden(!$('listPanel').classList.contains('hidden'), { persist: !narrowMq.matches }));
  $('mapModeToggle').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (btn && appState.mapMode !== btn.dataset.mode) setMapMode(btn.dataset.mode);
  });
  $('btnHudFilter').addEventListener('click', () => {
    if (narrowMq.matches) setDrawer(!$('sidebar').classList.contains('open'));
    else setSidebarCollapsed(!$('sidebar').classList.contains('collapsed'));
  });
  initSidebarResize();

  // dados mudaram: refiltra, redesenha painel e detalhe aberto
  window.addEventListener('properties-updated', () => {
    applyFilters(lastFilters);
    renderDashboard();
    if (currentRoute.view === 'imovel') {
      const property = findProperty(currentRoute.id);
      if (property) renderDetail(property);
    }
  });
}

function showLoadError(err) {
  console.error(err);
  const banner = document.createElement('div');
  banner.className = 'load-error';
  banner.setAttribute('role', 'alert');
  if (desktop) banner.textContent = 'Não foi possível ler o arquivo de dados. Feche o programa e abra de novo; nada foi apagado.';
  else banner.textContent = window.indexedDB
    ? 'Não foi possível carregar os dados salvos. Recarregue a página; se continuar, exporte um backup em outro navegador.'
    : 'Este navegador não tem o armazenamento necessário (IndexedDB). Use Chrome, Firefox, Edge ou Safari atualizados.';
  document.body.prepend(banner);
}

/* === SECTION: PROGRAMA WINDOWS === */
function initDesktop() {
  // cadastro pela metade segura o fechamento da janela (no programa) ou da aba (na web)
  window.addEventListener('beforeunload', (e) => {
    if (isFormDirty()) e.preventDefault();
  });
  if (!desktop) {
    $('appInfo').textContent = 'Os dados ficam só neste navegador. Exporte um backup de vez em quando.';
    return;
  }
  document.documentElement.classList.add('desktop');
  $('btnOpenFolder').hidden = false;
  $('btnOpenFolder').addEventListener('click', () => {
    desktop.abrirPasta().catch(() => toast('Não foi possível abrir a pasta dos dados.', { type: 'error' }));
  });
  desktop.info().then(({ versao }) => {
    $('appInfo').textContent = `Versão ${versao}. Os dados ficam neste computador, com uma cópia por dia.`;
  }).catch(console.error);
}

async function warnIfRecovered() {
  if (!desktop) return;
  const { recuperadoDe } = await desktop.carregar();
  if (!recuperadoDe) return;
  const day = /(\d{4})-(\d{2})-(\d{2})/.exec(recuperadoDe);
  toast(day
    ? `O arquivo de dados estava danificado. Recuperei a cópia de ${day[3]}/${day[2]}/${day[1]}; confira os cadastros mais recentes.`
    : 'O arquivo de dados estava danificado e não há cópia para recuperar. O arquivo antigo foi guardado na pasta dos dados.', { type: 'error', duration: 30000 });
}

/* === SECTION: BOOT === */
// roda já: o script fica no fim do <body>, depois do Leaflet
(function boot() {
  initMap();
  initPoiLayers();
  renderAmenityLegend();
  bindUi();
  initActions();
  initFilterUi();
  applyLayoutPrefs();
  initDesktop();
  syncPoiLayers();
  if (map.getZoom() < POI_MIN_ZOOM) setPoiStatus('zoom'); else fetchAndRenderPois();
  window.addEventListener('hashchange', onHashChange);
  window.addEventListener('popstate', onHashChange); // entradas criadas por pushState
  renderRoute();
  renderDashboard();
  applyFilters(filterState);
  loadAllProperties()
    .then(() => {
      appState.loaded = true;
      if (prefs.mapMode === 'condominio') setMapMode('condominio', { persist: false });
      renderRoute();
      return warnIfRecovered();
    })
    .catch(showLoadError);
})();
