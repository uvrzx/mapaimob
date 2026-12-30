import { appendFileSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, screen, session, shell } from 'electron';
import { Dados } from './dados.js';

const ORIGEM = 'app://mapa';
// a mesma tela da versão web: no instalador ela vai dentro do programa; no código, é a pasta ao lado
const RAIZ = app.isPackaged ? app.getAppPath() : join(app.getAppPath(), '..');
const TELA = join(RAIZ, app.isPackaged ? 'tela' : 'mapa-imoveis');
// uma lista só de cabeçalhos de segurança (CSP etc.) para a web e para o programa
const CABECALHOS = JSON.parse(readFileSync(join(RAIZ, 'vercel.json'), 'utf8')).headers[0].headers;
const BARRA = { color: '#0D1E2A', symbolColor: '#FFFDF8', height: 59 };

// testes automatizados usam uma pasta descartável em vez dos dados reais
if (process.env.BAILIOT_PASTA) app.setPath('userData', process.env.BAILIOT_PASTA);
const PASTA = app.getPath('userData');
const PREFS = join(PASTA, 'programa.json');
const dados = new Dados(join(PASTA, 'dados'));

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
app.setAppUserModelId('com.uvrzx.bailiotmdi');
app.commandLine.appendSwitch('disk-cache-size', String(500 * 1024 * 1024)); // pedaços do mapa já vistos

let janela = null;
let saindo = false;
let prefs = {};

function anotarErro(onde, erro) {
  const linha = `${new Date().toISOString()} [${onde}] ${erro?.stack ?? erro}\n`;
  console.error(linha);
  try {
    const arquivo = join(PASTA, 'erros.log');
    const cheio = statSync(arquivo, { throwIfNoEntry: false })?.size > 1024 * 1024;
    if (cheio) writeFileSync(arquivo, linha); else appendFileSync(arquivo, linha);
  } catch { /* sem disco para o registro: segue */ }
}

function lerPrefs() {
  try { prefs = JSON.parse(readFileSync(PREFS, 'utf8')) ?? {}; } catch { prefs = {}; }
}

function gravarPrefs() {
  try { writeFileSync(PREFS, JSON.stringify(prefs)); } catch (erro) { anotarErro('preferências', erro); }
}

/** Posição da última vez, se ainda houver um monitor ali. */
function posicaoInicial() {
  const salva = prefs.posicao;
  if (![salva?.x, salva?.y, salva?.width, salva?.height].every(Number.isFinite)) return {};
  const area = screen.getDisplayMatching(salva).workArea;
  const visivel = salva.x < area.x + area.width - 80 && salva.x + salva.width > area.x + 80
    && salva.y >= area.y && salva.y < area.y + area.height - 80;
  return visivel ? salva : { width: salva.width, height: salva.height };
}

function abrirForaDoPrograma(url) {
  if (URL.parse(url)?.protocol === 'https:') shell.openExternal(url).catch((erro) => anotarErro('abrir link', erro));
}

function criarJanela() {
  janela = new BrowserWindow({
    width: 1440, height: 900, ...posicaoInicial(),
    minWidth: 720, minHeight: 560,
    show: false,
    title: 'Bailiot MDI',
    icon: join(app.getAppPath(), 'recursos/icon.png'),
    backgroundColor: '#F5F2EB',
    titleBarStyle: 'hidden',
    titleBarOverlay: BARRA,
    webPreferences: {
      preload: join(app.getAppPath(), 'src/preload.cjs'),
      sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false,
    },
  });

  janela.once('ready-to-show', () => { if (prefs.maximizada !== false) janela.maximize(); janela.show(); });
  janela.on('close', () => {
    prefs.posicao = janela.getNormalBounds();
    prefs.maximizada = janela.isMaximized();
    gravarPrefs();
  });
  janela.on('closed', () => { janela = null; });
  // a tela pede para segurar o fechamento quando há cadastro pela metade
  janela.webContents.on('will-prevent-unload', (evento) => {
    const escolha = dialog.showMessageBoxSync(janela, {
      type: 'warning', title: 'Bailiot MDI', message: 'Fechar sem salvar?', detail: 'O cadastro aberto tem alterações que ainda não foram salvas.',
      buttons: ['Continuar editando', 'Fechar sem salvar'], defaultId: 0, cancelId: 0, noLink: true,
    });
    if (escolha === 1) evento.preventDefault();
  });
  janela.webContents.on('render-process-gone', (_evento, detalhes) => {
    anotarErro('janela', `processo encerrado: ${detalhes.reason}`);
    if (detalhes.reason !== 'clean-exit') janela?.reload();
  });
  // links vão para o navegador; a janela nunca sai da tela do programa
  janela.webContents.setWindowOpenHandler(({ url }) => { abrirForaDoPrograma(url); return { action: 'deny' }; });
  janela.webContents.on('will-navigate', (evento) => {
    if (evento.url.startsWith(`${ORIGEM}/`)) return;
    evento.preventDefault();
    abrirForaDoPrograma(evento.url);
  });
  janela.loadURL(`${ORIGEM}/index.html`).catch((erro) => anotarErro('abrir janela', erro));
}

function servirTela() {
  protocol.handle('app', async (pedido) => {
    const { host, pathname } = new URL(pedido.url);
    const caminho = decodeURIComponent(pathname);
    const arquivo = caminho.startsWith('/fotos/')
      ? dados.caminhoDaFoto(caminho.slice('/fotos/'.length))
      : normalize(join(TELA, caminho));
    const permitido = host === 'mapa' && arquivo && (caminho.startsWith('/fotos/') || arquivo.startsWith(TELA + sep));
    if (!permitido) return new Response(null, { status: 404 });
    const resposta = await net.fetch(pathToFileURL(arquivo).toString()).catch(() => null);
    if (!resposta) return new Response(null, { status: 404 });
    const headers = new Headers(resposta.headers);
    for (const { key, value } of CABECALHOS) headers.set(key, value);
    return new Response(resposta.body, { status: resposta.status, headers });
  });
}

const comandos = {
  carregar: () => dados.carregar(),
  gravar: (mudanca) => dados.gravar(mudanca ?? {}),
  gravarFoto: (tipo, bytes) => dados.gravarFoto(tipo, bytes),
  info: () => ({ versao: app.getVersion(), pasta: dados.pasta }),
  abrirPasta: async () => {
    const falha = await shell.openPath(dados.pasta);
    if (falha) throw new Error(falha);
  },
};

function registrarComandos() {
  for (const [nome, comando] of Object.entries(comandos)) {
    ipcMain.handle(nome, async (evento, ...args) => {
      if (!evento.senderFrame?.url.startsWith(`${ORIGEM}/`)) throw new Error('Origem não autorizada');
      try {
        return await comando(...args);
      } catch (erro) {
        anotarErro(nome, erro);
        throw erro;
      }
    });
  }
}

/** Mantém copiar/colar, zoom, tela cheia e recarregar; a barra de menu em si não aparece. */
function criarMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'editMenu' },
    { label: 'Exibir', submenu: [
      { role: 'reload' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' },
      ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' }]),
    ] },
  ]));
}

function falhaFatal(erro) {
  anotarErro('erro fatal', erro);
  dialog.showErrorBox('O Bailiot MDI precisou fechar', `Seus dados estão salvos em ${dados.pasta}.\n\nDetalhes em ${join(PASTA, 'erros.log')}.`);
  dados.terminar().finally(() => app.exit(1));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  process.on('uncaughtException', falhaFatal);
  process.on('unhandledRejection', falhaFatal);
  app.on('second-instance', () => {
    if (!janela) return;
    if (janela.isMinimized()) janela.restore();
    janela.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', (evento) => {
    if (saindo) return;
    saindo = true;
    evento.preventDefault();
    dados.terminar().finally(() => app.exit()); // janelas já fechadas; app.quit() daqui seria ignorado
  });
  app.whenReady().then(() => {
    lerPrefs();
    session.defaultSession.setPermissionRequestHandler((_conteudo, _permissao, responder) => responder(false));
    servirTela();
    registrarComandos();
    criarMenu();
    criarJanela();
    dados.limparFotos().catch((erro) => anotarErro('limpar fotos', erro));
  }).catch(falhaFatal);
}
