import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

function readScript(name) {
  return readFileSync(new URL('../mapa-imoveis/' + name, import.meta.url), 'utf8');
}

// A seção final inicia o mapa e a interface assim que o navegador carrega o script.
const source = readScript('app.js');
const boot = source.indexOf('/* === SECTION: BOOT === */');
assert.ok(boot > 0, 'Não foi possível separar a inicialização do mapa');
const app = { Blob, atob, window: { matchMedia() {}, addEventListener() {} } };
runInNewContext(source.slice(0, boot), app, { filename: 'app.js' });

async function importBackup(payload) {
  const result = {};
  app.confirmDialog = ({ message }) => {
    result.message = message;
    return true;
  };
  app.dbPutMany = (condos, properties) => Object.assign(result, { condos, properties });
  app.loadAllProperties = () => {};
  app.toast = () => {};
  await app.importBackup(new Blob([JSON.stringify(payload)]));
  return result;
}

test('Backup v1 aceita campos ausentes e ignora a foto vazia do condomínio sem avisar perda', async () => {
  const { condos, properties, message } = await importBackup({
    version: 1,
    condos: [{ id: 'c_1', photos: [{}] }],
    properties: [{ id: 'p_1', condoId: 'c_1' }]
  });
  assert.equal(condos[0].id, 'c_1');
  assert.equal(condos[0].photos.length, 0);
  assert.equal(properties[0].id, 'p_1');
  assert.equal(properties[0].condoId, 'c_1');
  assert.equal(properties[0].photos.length, 0);
  assert.doesNotMatch(message, /Atenção|ilegível|ilegíveis/);
});

test('Backup v2 mantém os bons, conta nulos e repetidos e descarta só as fotos ilegíveis', async () => {
  const photo = 'data:image/png;base64,iVBORw0KGgo=';
  const { condos, properties, message } = await importBackup({
    version: 2,
    condos: [null, { id: 'c_1', photos: [{}] }, { id: 'c_1' }],
    properties: [
      { id: 'p_1', photos: ['data:image/png;base64,A', photo] },
      null, { id: 'p_1' }, { id: 'p_2' }
    ]
  });
  assert.deepEqual(Array.from(condos, c => c.id), ['c_1']);
  assert.deepEqual(Array.from(properties, p => p.id), ['p_1', 'p_2']);
  assert.equal(properties[0].photos.length, 1);
  assert.equal(properties[0].photos[0].size, 8);
  assert.match(message, /4 registros ilegíveis ou repetidos e 2 fotos ilegíveis/);
});

test('Cadastro antigo preserva código, nome e endereço ao normalizar números e coordenadas inválidas', () => {
  const property = app.normalizeProperty({
    id: 'p_7', label: 'Casa azul', rooms: '3', salePrice: 'a consultar',
    coordinates: [91, -48], address: { street: 'Rua Azul', number: 12, city: 'Cidade' }
  });
  assert.equal(property.id, 'p_7');
  assert.equal(property.label, 'Casa azul');
  assert.deepEqual({ ...property.address }, {
    street: 'Rua Azul', number: '12', city: 'Cidade', neighborhood: '', complement: ''
  });
  assert.equal(property.rooms, 3);
  assert.equal(property.salePrice, 0);
  assert.equal(property.coordinates, null);
  assert.equal(property.photos.length, 0);
});

test('Filtro de preço ignora valores antigos e aceita os dois preços quando há venda e aluguel', () => {
  const rent = { dealType: 'ambos', priceMax: 2500 };
  const sale = { dealType: 'ambos', priceMin: 250000 };
  for (const [dealType, byRent, bySale] of [
    ['venda', false, true],
    ['aluguel', true, false],
    ['venda_e_aluguel', true, true]
  ]) {
    const property = { dealType, salePrice: 300000, rentPrice: 2000 };
    assert.equal(app.matchesFilters(property, {}, rent), byRent, dealType);
    assert.equal(app.matchesFilters(property, {}, sale), bySale, dealType);
  }
});

test('Texto do cadastro escapa tags HTML, aspas e o símbolo &', () => {
  assert.equal(app.escapeHtml(`<b title="A&B">'Casa'</b>`),
    '&lt;b title=&quot;A&amp;B&quot;&gt;&#39;Casa&#39;&lt;/b&gt;');
});

const financing = readScript('financiamento.js');

function simulate(values) {
  const types = { parcelas_obra: 'int', risco_max: 'pct' };
  const fields = Object.entries(values).map(([field, value]) => ({
    dataset: { field, type: types[field] || 'money' }, value
  }));
  const outputs = ['VI_top', 'total_pago', 'checksum_note'].map(out => ({
    dataset: { out }, querySelector: () => null
  }));
  const badge = { classList: { toggle() {} } };
  const listeners = {};
  const document = {
    addEventListener(event, handler) { listeners[event] = handler; },
    getElementById: () => ({ addEventListener() {} }),
    querySelectorAll: selector => ({
      'input[data-field]': fields, '[data-out]': outputs, '[data-badge]': [badge]
    })[selector] || [],
    querySelector: selector => outputs.find(el => selector === `[data-out="${el.dataset.out}"]`)
  };
  const window = { addEventListener() {} };
  window.parent = window;
  runInNewContext(financing, { document, window, URLSearchParams, location: { search: '' } },
    { filename: 'financiamento.js' });
  for (const target of fields) listeners.input({ target });
  const [price, total, note] = outputs.map(el => el.textContent.replaceAll('\u00a0', ' '));
  return { price, total, note, risk: badge.textContent };
}

test('Financiamento lê 300.000, 300.000,00 e 300000 como trezentos mil reais', () => {
  for (const VI of ['300.000', '300.000,00', '300000']) {
    assert.equal(simulate({ VI }).price, 'R$ 300.000,00', VI);
  }
});

test('Proposta fecha quando financiamento, entrada e parcelas somam o valor do imóvel', () => {
  const result = simulate({ VI: '300000', financiamento: '240000', ato: '30000', parcelas_obra: '10' });
  assert.equal(result.total, 'R$ 300.000,00');
  assert.match(result.note, /Fecha exatamente/);
});

test('Um centavo de arredondamento das parcelas não exige revisar a proposta', () => {
  const result = simulate({ VI: '300000', financiamento: '200000', parcelas_obra: '3' });
  assert.equal(result.total, 'R$ 299.999,99');
  assert.match(result.note, /0,01 de arredondamento/);
  assert.doesNotMatch(result.note, /revisar/i);
});

test('Diferença real no pagamento exige revisar a proposta', () => {
  const result = simulate({ VI: '300000', financiamento: '299900' });
  assert.match(result.note, /100,00.*revisar/i);
});

test('Risco máximo de 0% alerta mesmo quando o risco está abaixo do limite padrão', () => {
  const values = { VI: '300000', financiamento: '270000', parcelas_obra: '10' };
  assert.equal(simulate(values).risk, 'RISCO OK');
  assert.match(simulate({ ...values, risco_max: '0' }).risk, /AUMENTAR ATO/);
});
