# Design System — Mapa de Imóveis

Fonte única de verdade pro design system do app `mapa-imoveis`. Valores
copiados direto do `:root` e das regras de botão de
`mapa-imoveis/index.html` (Bailiot MDI: tema midnight azul + vermelho, mapa claro).
Qualquer outro arquivo do app (`financiamento.html` incluso) deve usar
esses mesmos valores — nunca aproximar.

## Fonte

Unbounded em **todo** o app (UI, títulos, filtros, botões, campos, números), via Google Fonts (Inter e Geist fora):

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@400..700&display=swap" rel="stylesheet">
```

Unbounded é fonte variável: o `<link>` pede a faixa `400..700` (um arquivo
só), então todo peso do CSS é real, sem negrito sintético. Antes o link
carregava 400/500/600 e os 23 usos de 700 eram engrossados pelo navegador.

Pesos em uso: 400 (texto corrido), 500 (títulos de seção e números grandes),
600 (labels, botões secundários), 700 (botões primários, destaques). Nada
fora de 400 a 700.

`--sans: 'Unbounded', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;` e `--display: var(--sans);`

## Cores (`:root`)

```css
color-scheme: dark;
--navy: #0C1527;
--bg: #060D1C; --panel: #0E1830; --panel-2: #1B2A4A; --line: #26324D;
--text: #F4F0E9; --muted: #A3AEC4;
--accent: #B9302A; --on-accent: #FFF8F6; --accent-text: #F59A92; --accent-tint: rgba(185,48,42,.18);
--ok-bg: #0e3a2a; --ok-fg: #15803d; --ok-text: #86efac; --ok-line: #1f6b4a;
--warn-bg: #3d1521; --warn-fg: #b91c1c; --warn-text: #fca5a5; --warn-line: #7a2a3a;
--mid-fg: #b45309;
```

Referência visual: estética arquitetônica escura (títulos largos em caixa alta, seções em blocos arredondados separados por espaço). **Azul midnight é a cor principal; vermelho (`--accent`) é o único acento**, no app inteiro. Fundo da página: `--bg` com dois brilhos radiais discretos nos cantos inferiores (vermelho à esquerda, azul à direita) em `.shell`.

**Preenchimento vermelho usa `--on-accent` (branco quente `#FFF8F6`, 5.7:1).**
`--accent-text` (vermelho claro) é a versão pra texto/ícone/traço sobre escuro.

**Mapa em tema claro (única exceção):** `#mapWrap` redefine os tokens
(`--bg #F1EDE6; --panel #FBF9F5; --panel-2 #ECE5D8; --line #E0D8CA; --text
#0C1527; --muted #55607A; --accent #0C1527; --on-accent #F4F0E9;
--accent-text #A3231C`) e tudo dentro (HUD, legenda, controles Leaflet,
popups, tooltip) herda. Tiles OSM sem filtro. Popup usa
`STATUS_TEXT_COLORS_MAP` (texto escuro nas pílulas). Popup/legenda seguem claros, mas todos os **botões do mapa** (HUD, zoom, camadas, "Amenidades", ações do popup) são midnight/vermelho: re-declaram os tokens escuros no próprio elemento, sem branco.

HUD (`#mapHud`): bloco escuro de 18px (sem borda); seletor
Unidade/Condomínio sem trilho (ativo = navy, inativo = `--muted`), "Filtrar"
em contorno. <600px alinha à esquerda pra não colidir com o controle de
camadas.

**Tema escuro (app todo, exceto o mapa):** midnight com texto bege-claro, pra reduzir luminosidade. Tipografia: **Unbounded em tudo** (`--sans` = `--display`); fonte larga, por isso o corpo é 10 a 13px e títulos em caixa alta com tracking .08em, peso máx. 600. Botões, inputs e selects herdam (`font-family: inherit`) e o `.leaflet-container` também.

Semânticas de status: `--ok-fg`/`--warn-fg`/`--mid-fg` são **fills sólidos**
(badge, botão ativo, barra) com texto branco; `--ok-text`/`--warn-text` são
as versões claras pra **texto** sobre `--ok-bg`/`--warn-bg`. As paletas de
`STATUS_COLORS`/`STATUS_TEXT_COLORS` (texto claro nas pílulas) e de
categoria de POI (JS) são semânticas próprias, fora dos tokens.

Contraste WCAG AA (≥ 4.5:1) medido: texto/panel 16.1, texto/panel-2 14.6, muted/panel 8.2, muted/panel-2 7.4, on-accent/vermelho 5.7, accent-text/panel 7.3; mapa: texto/panel 17.3, muted/panel-2 5.4, accent-text/panel 7.1, accent-text/panel-2 6.0, ok-text/ok-bg 9.0.

## Radius / Shadow

```css
--radius: 16px;
--shadow-soft: 0 12px 32px rgba(0,0,0,.45); /* no mapa: 0 1px 2px + 0 6px 20px navy a .06/.10 */
```

## Números

Valores do financiamento seguem a fonte do app (Unbounded), não monoespaçada.

## Monoespaçada (legado, sem uso)

```css
--mono: ui-monospace, "SF Mono", "Cascadia Code", Consolas, monospace;
```

## Regra de skin de botão

**Primário**: ação principal (salvar, ver detalhes, apresentar, simular):

```css
background: var(--accent);
color: var(--on-accent);
border: 0;
font-weight: 700;
cursor: pointer;
```

**CTA adicionar**: `#btnAddProperty` segue o primário (vermelho sólido, raio 12px). `.active` (modo "marcar no mapa") usa `var(--ok-fg)` + branco.

**Ghost**: ação secundária (cancelar, ocultar, excluir):

```css
background: transparent;
color: var(--muted);
border: 1px solid var(--line);
font-weight: 600;
```

`padding`, `border-radius` e `font-size` variam por contexto (botão de
header é maior/mais arredondado que botão de popup) — só o par
cor-de-fundo/cor-de-texto/peso é fixo.

Seletores que já seguem essa regra hoje em `mapa-imoveis/index.html`:

- `header button` / `header button.ghost`
- `#propertyForm button` / `#propertyForm button.ghost`
- `.property-popup-actions button` / `.property-popup-actions button.ghost`
- `.dash-main button, .dash-side button` / `.dash-main button.ghost,
  .dash-side button.ghost`
- `#detailView > button, .detail-main button` / `#detailView > button.ghost,
  .detail-main button.ghost`

**Exceção conhecida**: `.content-head button` (botão "Ocultar/Mostrar
lista") só existe na variante ghost — não tem par primário, porque não é
uma ação "principal" de tela. Não é bug, é intencional.

Qualquer botão novo do app deve usar um desses padrões (ou a exceção
ghost-only, se fizer sentido pro contexto) — nunca cor hardcoded.

## Estado ativo/toggle (chips, abas, segmented controls)

Controles de seleção (não são "botões de ação", são toggle) usam fundo
sólido `var(--accent)` + `var(--on-accent)` quando ativos: `.chip.active`,
`.seg-group button.active`, `.view-tab.active` (`.type-btn.active` também é vermelho sólido). Exceção:
`header button.active` (usado só no botão "+ Adicionar imóvel" em modo
de marcar no mapa) usa `var(--ok-fg)` (verde) em vez de `var(--accent)` —
de propósito, sinaliza "ação em andamento", não seleção normal.

## Breakpoints e layout responsivo

Um único breakpoint estrutural por faixa; sem `@media` por componente
além destes (e do `@media (max-width: 1000px)` próprio de
`financiamento.html`):

- **≥ 1200px** — sidebar de filtros 320px + mapa; a lista de imóveis
  (`#listPanel`, 320px) **começa oculta em todas as larguras** (JS no load;
  "Mostrar lista" em `#btnToggleList`).
- **900–1199px** — sidebar 280px, mesma regra da lista.

**Navegação:** o app abre na aba **Mapa**; ordem das abas: Mapa · Painel de
vendas (antigo "Dashboard") · Financiamento.
- **< 900px** — sidebar vira gaveta fixa à esquerda
  (`min(320px, 88vw)`, `translateX`, z-index 1200) com backdrop clicável
  (`#drawerBackdrop`), aberta por "Filtrar" no HUD do mapa; Esc e o "×"
  do cabeçalho de filtros também fecham. A lista vira painel sobreposto
  (z-index 1100) aberto por `#btnToggleList` e fecha ao escolher um item.
  O mapa sempre ocupa a largura inteira da área de conteúdo.
  `.dash-grid`/`.detail-grid` empilham em 1 coluna.
- **< 600px** — header compacto: sem título, abas ocupam a linha toda,
  Exportar/Importar/Adicionar viram ícones ao lado da busca. Header cabe
  em 2 linhas de 360px a 1199px.

**Header** (grid, 4 zonas no desktop ≥ 1200px): marca · abas · busca
centralizada (máx. 640px) · ações à direita (Exportar, Importar e, no
extremo direito, o CTA "+ Adicionar imóvel"). Abaixo de 1200px vira 2
linhas: marca + abas, depois busca + ações. Ações sempre alinhadas à
direita; nada de itens soltos à esquerda com vazio no resto da barra.

Regras fixas: sem scroll horizontal da página de 360px a 1920px; HUD
(`#mapHud`) e legenda de amenidades ficam dentro de `#mapWrap`; abaixo
de 900px a legenda começa recolhida atrás do chip "Amenidades".

## Filtros

`#filterPanel` mostra por padrão Negócio, Tipo de imóvel (grade de 3
colunas), Status, Preço e Quartos mín. O restante (banheiros, vagas,
suítes, área, mobiliado, pet, bairro, corretor, amenidades do condomínio)
fica num `<details>` "Mais filtros", fechado por padrão, com badge no
`<summary>` contando filtros avançados ativos
(`advancedFiltersActiveCount`). Cabeçalho "Filtros / Limpar" é sticky no
topo da sidebar. Botões dos grupos saem de `FILTER_GROUPS` em `app.js`
(`renderFilterControls`); campos usam `data-filter-input="<chave>"`. Estado
único em `filterState`; `setFilters()` serve KPIs e "Limpar".

## Forma e microcopy

Raios **concêntricos**: seção/bloco 20px (header, lateral, painel do mapa, cartões do painel e do financiamento), cartão interno 16px, botão/chip/campo 10-12px, trilho de seletor segmentado 14-16px com padding 4px e botão interno 10-12px (raio externo = interno + padding). HUD do mapa: 18px com botões de 14px. Círculo (`50%`) só em ícone/badge redondo. Sem emoji na UI
(ícones de ação usam texto, ex. "R$" no botão de simular). Sem travessão (—)
em texto visível; vazio de dado usa "-".

## Superfícies sólidas, sem contorno

Botão, chip, campo e cartão **não usam borda** pra se definir. A hierarquia é
tonal: `--bg` (página) < `--panel` (sidebar, header, cartões, formulário) <
`--panel-2` (botão secundário, chip, campo, aba). O contraste vem do texto
(`--text` sobre `--panel-2`), nunca de uma linha. Botão secundário ("ghost")
é preenchido com `--panel-2`, não transparente com contorno. Linhas só em
tabela e lista de dados (`border-bottom` de linha). Foco de teclado:
`outline: 2px solid var(--accent-text)` com `offset 2px` em todo elemento
interativo (`:focus-visible`), inclusive campos do financiamento (antes
`outline: none` sem substituto). Campo com erro de validação ganha
`aria-invalid="true"` e contorno `--warn-text`.

"Limpar" (filtros) é botão sólido (raio 10px) e só aparece quando há filtro ativo
(`hasActiveFilters()`); ao clicar zera os filtros e some.

## Separação de seções

`.shell` tem `padding: 12px; gap: 12px`: header, lateral de filtros, painel do mapa (cabeçalho + mapa) e telas (painel de vendas, financiamento) são **blocos arredondados (20px) separados por espaço**, nunca coladas. No financiamento (iframe) o cabeçalho "Proposta de Financiamento" é um bloco próprio e os blocos numerados têm 24px de intervalo.

## Camadas (z-index)

Tokens no `:root`, nunca número solto acima do Leaflet (que usa até 1000):

```css
--z-list: 1100; --z-drawer-backdrop: 1190; --z-drawer: 1200;
--z-form-backdrop: 1290; --z-form: 1300; --z-toast: 1400;
```

`<dialog>` de confirmação fica na top layer do navegador, acima de tudo.

## Feedback e confirmação

- **Toast** (`toast(msg, { type, action, duration })`): pilha centralizada
  embaixo (`.toaster`, máx. 3). `type` = `info` | `ok` | `error` (erro usa
  `role="alert"`). Ação opcional à direita (ex. "Desfazer", "Ver detalhes").
  Substitui todo `alert()`.
- **Desfazer em vez de perguntar**: excluir imóvel e arrastar pino salvam na
  hora e oferecem "Desfazer" no toast. Confirmação só para o que não volta
  (importar backup, descartar formulário editado, nova proposta).
- **Confirmação** (`confirmDialog({ title, message, confirmLabel, danger })`):
  `<dialog>` nativo (`#confirmDialog`), devolve `Promise<boolean>`, Esc
  cancela, foco começa em "Cancelar". Substitui `confirm()`. Rótulo do botão
  diz o que acontece ("Importar", "Descartar", "Limpar tudo"), nunca "OK".
- **Modo marcar no mapa**: faixa `#addHint` no topo do mapa (tokens escuros)
  com "Usar endereço" e "Cancelar"; Esc sai.
- **Estado vazio**: lista sem imóveis oferece "Adicionar imóvel"; lista
  filtrada sem resultado oferece "Limpar filtros". Painel vazio mostra
  `#dashEmpty` no lugar dos cartões.
- **Amenidades**: `#amenityStatus` diz por que não há pontos (zoom baixo,
  buscando, falha de rede).

## Navegação (rotas)

Hash router: `#/mapa` (padrão), `#/painel`, `#/financiamento`,
`#/imovel/<id>`. Recarregar a página mantém a tela; voltar do navegador
funciona. Aba ativa usa `aria-current="page"`; telas usam o atributo
`hidden` (`[hidden] { display: none !important }`).

## Painel de vendas

KPIs são **botões**: clicar em "Vendidos" abre o mapa já filtrado por esse
status, com a lista visível. Período do balanço (Mês, Trimestre, Semestre,
Ano) é seletor segmentado (`.seg-group`), não `<select>`. Balanço conta pela
data em que o status mudou (`statusChangedAt`), não pela última edição.
Valores numéricos em colunas usam `.num` (`tabular-nums`). Abaixo de 600px
os KPIs viram grade de 2 colunas com o total ocupando a linha inteira.

## Detalhe do imóvel

Ações no topo (Editar, Simular financiamento, Ver no mapa), "Excluir" no
rodapé em texto vermelho (`.danger-text`). Ficha em lista de definição
(`.detail-facts`, 2 colunas, 1 abaixo de 900px); campo sem valor não
aparece. Galeria com miniaturas clicáveis. Títulos longos quebram
(`overflow-wrap: anywhere`).

## Acessibilidade (piso)

Link "Pular para o mapa" (primeiro Tab); filtros em `role="group"` com rótulo e
`aria-pressed` nos chips; formulário lateral é `role="dialog"` e fica
`inert` quando fechado (fora do Tab); Esc fecha na ordem diálogo >
formulário > modo marcar > gaveta; `/` foca a busca;
`prefers-reduced-motion` zera animações e transições.

Celular (testado em 320, 390 e 412px): em `pointer: coarse` todo controle tem
pelo menos 36px de altura (chips, segmentos, abas, botões do topo 40px);
textos de instrução dizem "Toque" (`.txt-coarse`) em vez de "Clique"
(`.txt-fine`). Popup do mapa nunca passa da altura do mapa (`maxHeight` no
`popupopen`, rola por dentro) e esconde o zoom enquanto aberto (pinça segue).
Modo marcar fecha popup aberto e esconde a legenda de amenidades. Abaixo de
600px a aba vira "Painel" e a busca mostra só "Buscar". Financiamento abaixo
de 480px: campos em 1 coluna; modo Apresentar com valores em `clamp()` que
cabem em 320px.

## Arquivos e segurança

- `mapa-imoveis/index.html`: só marcação e CSS. Lógica em `app.js`
  (script clássico, carrega depois do Leaflet; sem outro framework).
- `mapa-imoveis/financiamento.html` + `financiamento.js`: mesma regra.
- Sem `onclick` inline: ações via `data-action` + delegação (`ACTIONS`).
- Todo dado de registro que entra em `innerHTML` passa por `escapeHtml()`.
  Backup importado é normalizado campo a campo (`normalizeProperty`,
  `normalizeCondo`); id fora de `[A-Za-z0-9_-]` é descartado; foto só entra
  como `data:image/(jpeg|png|webp|gif);base64`.
- CDN com versão fixa e `integrity` (SRI). Cabeçalhos em `vercel.json`:
  CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options SAMEORIGIN`,
  `Permissions-Policy`. Domínio novo (tiles, API) precisa entrar na CSP.
  `script-src` sem `'unsafe-eval'`: o painel de filtros era Alpine (avalia
  expressões com eval) e virou JS puro em `app.js`. Não reintroduzir lib que
  precise de eval.
- Mapa ↔ financiamento por `postMessage` só com `location.origin`.
