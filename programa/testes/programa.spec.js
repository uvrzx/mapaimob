import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron, expect, test } from '@playwright/test';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const imovel = (id, extra = {}) => ({ id, label: id, status: 'disponivel', dealType: 'venda', unitType: 'casa', salePrice: 500000, coordinates: [-27.6, -48.55], address: { street: 'Rua A', number: '1', neighborhood: 'Centro', city: 'Florianópolis' }, photos: [], ...extra });
let programa;
let processo;
let pasta;
let erros;

async function abrir() {
  programa = await _electron.launch({
    executablePath: process.env.BAILIOT_EXE, // vazio: usa o Electron do projeto
    args: [...(process.env.BAILIOT_EXE ? [] : ['.']), '--lang=pt-BR', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
    env: { ...process.env, BAILIOT_PASTA: pasta },
  });
  processo = programa.process();
  await programa.context().route(/^https:/, (rota) => rota.abort()); // sem internet: o programa tem de funcionar igual
  const tela = await programa.firstWindow();
  tela.on('pageerror', (e) => erros.push(e.message));
  tela.on('console', (m) => { if (/ASSERT FAIL|Content Security Policy/.test(m.text())) erros.push(m.text()); });
  await tela.locator('#resultCount').waitFor();
  return tela;
}
async function fechar() {
  const fim = programa.waitForEvent('close');
  await programa.evaluate(({ app }) => app.quit());
  await fim;
  programa = null;
}
const salvo = () => JSON.parse(readFileSync(join(pasta, 'dados/imoveis.json'), 'utf8'));
async function importar(tela, conteudo) {
  await tela.setInputFiles('#importFileInput', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(conteudo)) });
  await tela.click('#confirmOk');
  await expect(tela.locator('.toast', { hasText: 'Importação concluída' })).toBeVisible();
}

test.beforeEach(() => { pasta = mkdtempSync(join(tmpdir(), 'bailiot-e2e-')); erros = []; });
test.afterEach(async () => {
  // num teste que falhou pode ter sobrado um aviso aberto segurando o fechamento: não trava os outros
  if (programa) await Promise.race([programa.close(), new Promise((pronto) => { setTimeout(pronto, 3000); })]);
  processo?.kill('SIGKILL');
  programa = null;
  rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  expect(erros).toEqual([]);
});

test('cadastra com foto, fecha, abre e continua tudo lá', async () => {
  let tela = await abrir();
  await tela.click('#btnAddProperty');
  await tela.locator('#map').click({ position: { x: 420, y: 150 } });
  await tela.fill('#f_street', 'Rua João Pio Duarte Silva');
  await tela.click('#btnStepNext');
  await tela.fill('#f_label', 'Casa da ponte');
  await tela.click('#btnStepNext');
  await tela.fill('#f_salePrice', '850000');
  await tela.click('#btnStepNext');
  await tela.setInputFiles('#f_photos', { name: 'f.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  await expect(tela.locator('#photoThumbs img')).toHaveCount(1);
  await tela.click('#btnSaveForm');
  await expect(tela.locator('#resultCount')).toHaveText('1 imóvel encontrado');
  await fechar();

  const [casa] = salvo().properties;
  expect(casa.label).toBe('Casa da ponte');
  expect(readdirSync(join(pasta, 'dados/fotos'))).toEqual([casa.photos[0].file]);

  tela = await abrir();
  await tela.click('#tabList');
  const foto = tela.locator('.list-item', { hasText: 'Casa da ponte' }).locator('img');
  await expect(foto).toBeVisible();
  expect(await foto.evaluate((i) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
});

test('importa backup da web, exclui, desfaz e exporta com as fotos', async () => {
  const tela = await abrir();
  await importar(tela, { version: 2, condos: [], properties: [imovel('p_1', { photos: [`data:image/png;base64,${PNG}`] }), imovel('p_2')] });
  await expect(tela.locator('#resultCount')).toHaveText('2 imóveis encontrados');

  await tela.click('#tabList');
  await tela.locator('.list-item[data-id="p_1"]').click();
  await tela.locator('#detailView [data-action="delete"]').click();
  await expect.poll(() => salvo().properties.map((p) => p.id)).toEqual(['p_2']);
  await tela.locator('.toast-action', { hasText: 'Desfazer' }).click();
  await expect.poll(() => salvo().properties.map((p) => p.id)).toEqual(['p_2', 'p_1']);

  const destino = join(pasta, 'exportado.json');
  await programa.evaluate(({ session }, caminho) => session.defaultSession.once('will-download', (_e, item) => item.setSavePath(caminho)), destino);
  await tela.click('#btnUserMenu');
  await expect(tela.locator('#appInfo')).toContainText('Os dados ficam neste computador');
  await tela.click('#btnExport');
  await expect(tela.locator('.toast', { hasText: 'Backup exportado' })).toBeVisible();
  await expect.poll(() => { try { return JSON.parse(readFileSync(destino, 'utf8')).properties.find((p) => p.id === 'p_1').photos[0].slice(0, 22); } catch { return null; } }).toBe('data:image/png;base64,');
});

test('arquivo estragado: avisa e abre a cópia', async () => {
  mkdirSync(join(pasta, 'dados/copias'), { recursive: true });
  writeFileSync(join(pasta, 'dados/copias/imoveis-2026-03-09.json'), JSON.stringify({ condos: [], properties: [imovel('p_1')] }));
  writeFileSync(join(pasta, 'dados/imoveis.json'), '{"condos":[');
  const tela = await abrir();
  await expect(tela.locator('.toast', { hasText: 'Recuperei a cópia de 09/03/2026' })).toBeVisible();
  await expect(tela.locator('#resultCount')).toHaveText('1 imóvel encontrado');
});

test('fechar com cadastro pela metade pergunta antes', async () => {
  const tela = await abrir();
  await tela.click('#btnAddProperty');
  await tela.click('#btnAddByAddress');
  await tela.fill('#f_street', 'Pela metade');
  await programa.evaluate(({ dialog }) => { globalThis.perguntas = 0; dialog.showMessageBoxSync = () => { globalThis.perguntas += 1; return globalThis.perguntas === 1 ? 0 : 1; }; });
  await programa.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await expect.poll(() => programa.evaluate(() => globalThis.perguntas)).toBe(1);
  await expect(tela.locator('#f_street')).toHaveValue('Pela metade'); // continuou aberto
  const fim = programa.waitForEvent('close');
  await programa.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await fim;
  programa = null;
});

test('a tela não alcança o disco nem sai do programa', async () => {
  const tela = await abrir();
  expect(await tela.evaluate(() => [typeof require, typeof process, Object.keys(window.mapaDesktop).sort().join()])).toEqual(['undefined', 'undefined', 'abrirPasta,carregar,gravar,gravarFoto,info']);
  const status = (url) => tela.evaluate((u) => fetch(u).then((r) => r.status), url);
  expect(await status('app://mapa/index.html')).toBe(200);
  for (const url of ['app://mapa/%2e%2e/vercel.json', 'app://mapa/..%2f..%2fvercel.json', 'app://mapa/fotos/..%2fimoveis.json', 'app://mapa/fotos/x.jpg']) expect(await status(url), url).toBe(404);
  expect(await tela.evaluate(() => fetch('app://mapa/index.html').then((r) => r.headers.get('content-security-policy')))).toContain("script-src 'self'");
  await programa.evaluate(({ shell }) => { globalThis.links = []; shell.openExternal = async (u) => { globalThis.links.push(u); }; });
  await tela.evaluate(() => { window.open('https://openfreemap.org/'); window.open('file:///C:/Windows'); location.href = 'https://www.openstreetmap.org/copyright'; });
  await expect.poll(() => programa.evaluate(() => globalThis.links)).toEqual(['https://openfreemap.org/', 'https://www.openstreetmap.org/copyright']);
  expect(tela.url()).toContain('app://mapa/');
});

test('fontes e bibliotecas vêm do programa; financiamento abre', async () => {
  const tela = await abrir();
  await tela.evaluate(() => document.fonts.ready);
  expect(await tela.evaluate(() => ['Inter', 'Montserrat'].every((f) => [...document.fonts].some((x) => x.family.includes(f) && x.status === 'loaded')))).toBe(true);
  await tela.click('#tabFinancing');
  await expect(tela.frameLocator('#financingFrame').getByText('Resumo em tempo real')).toBeVisible();
});
