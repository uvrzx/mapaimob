import { createHash } from 'node:crypto';
import { copyFile, mkdir, open, readFile, readdir, rename, rm, stat, utimes } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const ARQUIVO = 'imoveis.json';
const COPIAS_GUARDADAS = 30;
const COPIA_RE = /^imoveis-\d{4}-\d{2}-\d{2}\.json$/;
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const TIPOS_DE_FOTO = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const FOTO_MAX_BYTES = 25 * 1024 * 1024;
const TABELAS = ['condos', 'properties'];
export const FOTO_RE = /^[0-9a-f]{64}\.(jpg|png|webp|gif)$/;

const temCodigo = (erro, ...codigos) => codigos.includes(erro?.code);
const ehRegistro = (r) => !!r && typeof r === 'object' && !Array.isArray(r) && ID_RE.test(r.id);
const ehFoto = (f) => !!f && typeof f === 'object' && FOTO_RE.test(f.file);

function lerEstado(json) {
  try {
    const valor = JSON.parse(json);
    return TABELAS.every((t) => Array.isArray(valor?.[t])) ? valor : null;
  } catch {
    return null;
  }
}

/** Dados em um arquivo JSON, fotos em uma pasta ao lado. Gravação atômica, uma cópia por dia, recuperação automática. */
export class Dados {
  #arquivo;
  #copias;
  #fotos;
  #estado = null; // { condos: Map, properties: Map }
  #recuperadoDe = null;
  #carga = null;
  #fila = Promise.resolve();
  #diaDaCopia = '';

  constructor(pasta) {
    this.pasta = pasta;
    this.#arquivo = join(pasta, ARQUIVO);
    this.#copias = join(pasta, 'copias');
    this.#fotos = join(pasta, 'fotos');
  }

  /** Lê o disco uma vez; depois devolve o que está na memória, que é sempre o que foi gravado. */
  async carregar() {
    this.#carga ??= this.#lerDisco().catch((erro) => { this.#carga = null; throw erro; });
    await this.#carga;
    return {
      condos: [...this.#estado.condos.values()],
      properties: [...this.#estado.properties.values()],
      recuperadoDe: this.#recuperadoDe,
    };
  }

  /**
   * Aplica a mudança inteira ou nada. `soNovos` recusa id que já existe (desfazer exclusão não pode
   * passar por cima de um registro recriado).
   */
  gravar({ condos = [], properties = [], remover = {}, soNovos = false }) {
    const novos = { condos, properties };
    for (const tabela of TABELAS) {
      if (!Array.isArray(novos[tabela]) || !novos[tabela].every(ehRegistro)) return Promise.reject(new TypeError('Registro inválido'));
      if (!novos[tabela].every((r) => Array.isArray(r.photos) && r.photos.every(ehFoto))) return Promise.reject(new TypeError('Foto inválida'));
    }
    const tarefa = this.#fila.then(async () => {
      await this.carregar();
      const proximo = { condos: new Map(this.#estado.condos), properties: new Map(this.#estado.properties) };
      for (const tabela of TABELAS) {
        for (const id of remover[tabela] ?? []) proximo[tabela].delete(id);
        for (const registro of novos[tabela]) {
          if (soNovos && proximo[tabela].has(registro.id)) throw new Error('Registro já existe');
          proximo[tabela].set(registro.id, registro);
        }
      }
      await this.#copiaDoDia();
      await this.#escrever(proximo);
      this.#estado = proximo;
    });
    this.#fila = tarefa.catch(() => undefined);
    return tarefa;
  }

  /** O nome é o conteúdo (sha-256): salvar a mesma foto duas vezes não ocupa espaço duas vezes. */
  async gravarFoto(tipo, bytes) {
    const extensao = Object.hasOwn(TIPOS_DE_FOTO, tipo) ? TIPOS_DE_FOTO[tipo] : null;
    if (!extensao || !(bytes instanceof Uint8Array) || !bytes.length || bytes.length > FOTO_MAX_BYTES) throw new TypeError('Foto inválida');
    const file = `${createHash('sha256').update(bytes).digest('hex')}.${extensao}`;
    const destino = join(this.#fotos, file);
    const pronta = await stat(destino).then((s) => s.size === bytes.length, () => false);
    if (pronta) {
      await utimes(destino, new Date(), new Date()); // recém-usada: a limpeza não pode levar antes de o imóvel ser salvo
    } else {
      await mkdir(this.#fotos, { recursive: true });
      await this.#escreverAtomico(destino, bytes);
    }
    return { file, type: tipo };
  }

  caminhoDaFoto(file) {
    return FOTO_RE.test(file) ? join(this.#fotos, file) : null;
  }

  /**
   * Apaga fotos que nenhum imóvel usa, nem no arquivo atual nem em qualquer cópia guardada.
   * Se uma cópia não puder ser lida, não apaga nada.
   */
  async limparFotos(agora = Date.now()) {
    await this.carregar();
    const emUso = new Set();
    const anotar = (estado) => TABELAS.forEach((t) => estado[t].forEach((r) => (r.photos ?? []).forEach((f) => emUso.add(f?.file))));
    anotar(this.#estado);
    for (const nome of await this.#nomesDasCopias()) {
      const copia = lerEstado(await readFile(join(this.#copias, nome), 'utf8'));
      if (!copia) return 0;
      anotar(copia);
    }
    let apagadas = 0;
    for (const file of await readdir(this.#fotos).catch(() => [])) {
      if (!FOTO_RE.test(file) || emUso.has(file)) continue;
      const { mtimeMs } = await stat(join(this.#fotos, file));
      if (agora - mtimeMs < 24 * 3600 * 1000) continue; // pode ser de um cadastro que ainda não foi salvo
      await rm(join(this.#fotos, file));
      apagadas += 1;
    }
    return apagadas;
  }

  /** Espera a última gravação pedida terminar (usado ao sair). */
  terminar() {
    return this.#fila;
  }

  async #lerDisco() {
    await mkdir(this.#copias, { recursive: true });
    const json = await readFile(this.#arquivo, 'utf8').catch((erro) => {
      if (temCodigo(erro, 'ENOENT')) return null;
      throw erro;
    });
    let estado = json === null ? null : lerEstado(json);
    if (!estado) {
      // guarda o arquivo ruim em vez de apagar: pode dar para salvar algo dele à mão
      if (json !== null) await rename(this.#arquivo, join(this.pasta, `imoveis-ilegivel-${Date.now()}.json`));
      for (const nome of await this.#nomesDasCopias()) {
        estado = lerEstado(await readFile(join(this.#copias, nome), 'utf8'));
        if (estado) { this.#recuperadoDe = nome; break; }
      }
      if (!estado && json !== null) this.#recuperadoDe = 'nenhuma';
    }
    this.#estado = Object.fromEntries(TABELAS.map((t) => [t, new Map((estado?.[t] ?? []).filter(ehRegistro).map((r) => [r.id, r]))]));
    // de volta ao disco já: a pessoa pode fechar o programa sem alterar nada
    if (this.#recuperadoDe && estado) await this.#escrever(this.#estado);
  }

  #escrever(estado) {
    const json = JSON.stringify({ versao: 1, salvoEm: new Date().toISOString(), condos: [...estado.condos.values()], properties: [...estado.properties.values()] });
    return this.#escreverAtomico(this.#arquivo, json);
  }

  async #escreverAtomico(destino, conteudo) {
    const temporario = `${destino}.tmp`;
    const arquivo = await open(temporario, 'w');
    try {
      await arquivo.writeFile(conteudo);
      await arquivo.sync();
    } finally {
      await arquivo.close();
    }
    // no Windows, antivírus e indexador seguram o arquivo por instantes
    for (let tentativa = 1; ; tentativa += 1) {
      try {
        await rename(temporario, destino);
        return;
      } catch (erro) {
        if (tentativa === 5 || !temCodigo(erro, 'EPERM', 'EBUSY', 'EACCES')) throw erro;
        await sleep(tentativa * 50);
      }
    }
  }

  async #copiaDoDia() {
    const dia = new Date().toLocaleDateString('sv');
    if (dia === this.#diaDaCopia) return;
    const nomes = await this.#nomesDasCopias();
    const nome = `imoveis-${dia}.json`;
    if (!nomes.includes(nome)) {
      const copiou = await copyFile(this.#arquivo, join(this.#copias, nome)).then(() => true, (erro) => {
        if (temCodigo(erro, 'ENOENT')) return false; // primeiro uso: ainda não há o que copiar
        throw erro;
      });
      if (!copiou) return;
      await Promise.all(nomes.slice(COPIAS_GUARDADAS - 1).map((velha) => rm(join(this.#copias, velha))));
    }
    this.#diaDaCopia = dia;
  }

  async #nomesDasCopias() {
    await mkdir(this.#copias, { recursive: true });
    return (await readdir(this.#copias)).filter((nome) => COPIA_RE.test(nome)).sort().reverse();
  }
}
