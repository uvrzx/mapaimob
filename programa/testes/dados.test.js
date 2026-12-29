import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, utimes, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { Dados } from '../src/dados.js';

let pasta;
const casa = (id, extra = {}) => ({ id, label: id, photos: [], ...extra });
const ids = async (d) => (await d.carregar()).properties.map((p) => p.id);
const noDisco = async () => JSON.parse(await readFile(join(pasta, 'imoveis.json'), 'utf8'));
const png = new Uint8Array([137, 80, 78, 71]);

beforeEach(async () => { pasta = await mkdtemp(join(tmpdir(), 'bailiot-')); });
afterEach(() => rm(pasta, { recursive: true, force: true }));

test('grava, lê de novo em outra abertura e remove', async () => {
  const d = new Dados(pasta);
  assert.deepEqual(await ids(d), []);
  await d.gravar({ condos: [casa('c1')], properties: [casa('p1'), casa('p2')] });
  assert.deepEqual(await ids(new Dados(pasta)), ['p1', 'p2']);
  await d.gravar({ remover: { properties: ['p1'] } });
  assert.deepEqual((await noDisco()).properties.map((p) => p.id), ['p2']);
  assert.equal((await noDisco()).condos.length, 1);
});

test('mudança inválida não altera nada', async () => {
  const d = new Dados(pasta);
  await d.gravar({ properties: [casa('p1')] });
  await assert.rejects(d.gravar({ properties: [casa('p2'), casa('../x')] }));
  await assert.rejects(d.gravar({ properties: [casa('p2', { photos: [{ file: '../../segredo.jpg' }] })] }));
  await assert.rejects(d.gravar({ properties: [casa('p1', { label: 'outro' })], soNovos: true }));
  assert.deepEqual(await ids(d), ['p1']);
  assert.equal((await noDisco()).properties[0].label, 'p1');
});

test('gravações ao mesmo tempo não se perdem', async () => {
  const d = new Dados(pasta);
  await Promise.all(Array.from({ length: 30 }, (_, i) => d.gravar({ properties: [casa(`p${i}`)] })));
  assert.equal((await noDisco()).properties.length, 30);
});

test('falha ao gravar mantém a memória igual ao disco', async () => {
  const d = new Dados(pasta);
  await d.gravar({ properties: [casa('p1')] });
  await mkdir(join(pasta, 'imoveis.json.tmp')); // impede o arquivo temporário
  await assert.rejects(d.gravar({ properties: [casa('p2')] }));
  assert.deepEqual(await ids(d), ['p1']);
  await rm(join(pasta, 'imoveis.json.tmp'), { recursive: true });
  await d.gravar({ properties: [casa('p3')] });
  assert.deepEqual(await ids(new Dados(pasta)), ['p1', 'p3']);
});

test('arquivo estragado: recupera a cópia mais nova e guarda o ruim', async () => {
  await mkdir(join(pasta, 'copias'));
  await writeFile(join(pasta, 'copias/imoveis-2026-01-01.json'), JSON.stringify({ condos: [], properties: [casa('velho')] }));
  await writeFile(join(pasta, 'copias/imoveis-2026-01-02.json'), JSON.stringify({ condos: [], properties: [casa('novo')] }));
  await writeFile(join(pasta, 'copias/imoveis-2026-01-03.json'), '{"cortado":');
  await writeFile(join(pasta, 'imoveis.json'), '{"properties":[');
  const { properties, recuperadoDe } = await new Dados(pasta).carregar();
  assert.deepEqual(properties.map((p) => p.id), ['novo']);
  assert.equal(recuperadoDe, 'imoveis-2026-01-02.json');
  assert.deepEqual((await noDisco()).properties.map((p) => p.id), ['novo']);
  assert.ok((await readdir(pasta)).some((n) => n.startsWith('imoveis-ilegivel-')));
});

test('uma cópia por dia, com no máximo 30', async () => {
  await new Dados(pasta).gravar({ properties: [casa('p1')] });
  for (let i = 1; i <= 31; i += 1) await writeFile(join(pasta, `copias/imoveis-2020-01-${String(i).padStart(2, '0')}.json`), '{"condos":[],"properties":[]}');
  const d = new Dados(pasta);
  await d.gravar({ properties: [casa('p2')] });
  await d.gravar({ properties: [casa('p3')] });
  const copias = (await readdir(join(pasta, 'copias'))).sort();
  assert.equal(copias.length, 30);
  const hoje = JSON.parse(await readFile(join(pasta, 'copias', copias.at(-1)), 'utf8'));
  assert.deepEqual(hoje.properties.map((p) => p.id), ['p1']);
});

test('fotos: conteúdo igual não duplica, tipo estranho é recusado, limpeza só leva o que sobrou', async () => {
  const d = new Dados(pasta);
  const usada = await d.gravarFoto('image/png', png);
  assert.deepEqual(await d.gravarFoto('image/png', png), usada);
  const solta = await d.gravarFoto('image/jpeg', new Uint8Array([1, 2, 3]));
  await assert.rejects(d.gravarFoto('text/html', png));
  assert.equal(d.caminhoDaFoto('../imoveis.json'), null);
  await d.gravar({ properties: [casa('p1', { photos: [usada] })] });
  assert.equal(await d.limparFotos(), 0); // recentes ficam
  const antigo = new Date(Date.now() - 48 * 3600 * 1000);
  for (const f of [usada, solta]) await utimes(join(pasta, 'fotos', f.file), antigo, antigo);
  assert.equal(await d.limparFotos(), 1);
  assert.deepEqual(await readdir(join(pasta, 'fotos')), [usada.file]);
});
