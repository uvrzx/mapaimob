# Bailiot MDI (mapa de imóveis)

Mapa interno de uma imobiliária da Grande Florianópolis: corretores cadastram imóveis e condomínios no local exato, filtram e montam proposta de financiamento. Uma tela só, em HTML e JavaScript puros, usada em dois lugares: no site (a Vercel publica `mapa-imoveis/` a cada merge em `main`) e no programa para Windows (`programa/`, Electron). Instalação e uso no [README](README.md).

## Comandos

| Para | Rodar |
|---|---|
| abrir o site | `npx --yes http-server mapa-imoveis -c-1` |
| abrir o programa | `npm start` em `programa` (antes, `npm install`) |
| conferir sintaxe | `node --check mapa-imoveis/app.js` |
| testar a lógica | `node --test testes/logica.test.mjs` |
| testar o site em uso | `uv run --with playwright python testes/navegador.py` (Edge e internet) |
| testar o arquivo de dados | `node --test programa/testes/dados.test.js` |
| testar o programa em uso | `npm run test:e2e` em `programa` |

## Onde fica

- `mapa-imoveis/app.js`: tudo da tela, dividido por comentários `=== SECTION: ... ===`.
- `mapa-imoveis/financiamento.*`: simulador, aberto dentro do mapa em um iframe.
- `programa/src/dados.js`: arquivo de dados do programa. `programa/src/main.js`: janela e segurança.
- `design.md`: única fonte de cor, fonte e medida. Ler antes de mexer no visual.

## Cuidado

- **Os dados dos corretores existem só no computador deles.** No site, no IndexedDB (`mapaImoveisDB`); no programa, em `imoveis.json` e na pasta `fotos`. Não há cópia em servidor. Mudar formato ou `DB_VERSION` exige migração e teste com dado antigo.
- **Os dois lugares passam pelas mesmas funções:** `dbPut`, `dbAdd`, `dbPutMany`, `dbGetAll` e `dbDelete`. Mudança em gravação vale e é testada no site e no programa.
- **Gravação é tudo ou nada.** Imóvel e condomínio entram juntos, por `dbPutMany`.
- **Backup antigo precisa continuar abrindo.** A versão 1 vem com campos faltando e foto de condomínio como `{}`. Registro ruim fica de fora com aviso e não pode impedir os outros. Já quebrou uma vez.
- **Backup do site abre no programa e o contrário.** É assim que o corretor muda de um para o outro.
- **Texto de cadastro só entra em `innerHTML` por `escapeHtml()`.** Nada de handler inline.
- **A CSP de `vercel.json` vale no site e no programa:** sem `eval`, sem script inline e sem biblioteca de fora (ficam em `mapa-imoveis/vendor`). Endereço novo precisa entrar nela.
- **O programa funciona sem internet**, menos o desenho do mapa, a busca de endereço e os pontos de interesse.
- **Financiamento:** é proposta de construtora, não SAC nem Price. Centavo de arredondamento das parcelas não é erro.

## Pronto quando

- Os testes do que mudou passam. Defeito corrigido ganhou teste que falhava antes.
- Tela aberta em computador e em celular (390 px), sem erro no console.
- Mexeu em dado salvo ou backup: provado com backup da versão 1 e da 2, no site e no programa.
