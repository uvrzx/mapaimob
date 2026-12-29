# Design System — Mapa de Imóveis (Bailiot MDI)

Fonte única de verdade pro design system do app `mapa-imoveis` (web) e do
programa Windows (`programa/`), que usam a mesma tela. Valores
copiados do `:root` e dos contextos de `mapa-imoveis/index.html`, que seguem
o brand kit Bailiot MDI. `financiamento.html` usa os mesmos valores do
contexto escuro; nunca aproximar.

## Marca

Brand kit Bailiot MDI: azul-noite como base, laranja brasa como único acento,
areia e creme como superfícies claras, traço fino (ícones outline, arcos,
linhas). Arte-assinatura: a ponte Hercílio Luz com sol laranja, morro, cidade e arcos,
em papel texturizado. Ela e as fotos dos cards saíram do próprio mockup do
brand kit (ampliadas) e ficam em `mapa-imoveis/arte/` (`hero.webp`,
`card-*.webp`, com a borda esquerda transparente pra fundir no papel).

Logo: "B" em dois traços com a fenda no meio (`.brand-mark`, SVG) + "BAILIOT
MDI" em Montserrat 700. Ícone: `arte/icone.svg` (B creme em quadrado laranja);
`programa/recursos/icon.png` é ele em 512px. `theme-color` = `#0D1B2A`.

## Fontes

Montserrat nos títulos e números de destaque, Inter no texto e na interface:

Servidas de `vendor/fontes.css` (woff2 no próprio site): abrem sem internet.

```css
--display: 'Montserrat', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--sans: 'Inter', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
```

- **Montserrat** (`--display`): título do hero (800), marca (800), números de
  KPI (800), preços de popup/lista/detalhe (700), títulos de seção em caixa
  alta espaçada (700, tracking .16–.22em: "FILTROS", "BALANÇO DE VENDAS").
- **Inter** (`--sans`): todo o resto. Corpo 14px; labels 12.5–13px; legendas 11–12px.
- Eyebrow do hero: Inter 600, 11px, caixa alta, tracking .32em, com fio
  laranja de 32×2px embaixo.

## Cores

### Primitivos (`:root`)

```css
--ink: #0D1B2A;        /* Primária */
--ink-deep: #091522;   /* fundo da página */
--ink-raised: #13263A; /* superfície elevada no escuro */
--ink-line: #263B51;   /* divisória no escuro */
--ink-control: #3B536B;/* contorno de controle no escuro */
--slate: #25425B;      /* Secundária (água do mapa, círculo do hero) */
--ember: #D45A2A;      /* Destaque: só decoração e traço (ver contraste) */
--ember-deep: #C24E20; /* preenchimento laranja com texto branco */
--ember-press: #A9421A;/* hover/pressionado */
--sand: #E6D7C3;       /* Base */
--cream: #F5F2EB;      /* Superfície */
--paper: #FBF8F2;      /* popup, cartão claro */
--stone: #8A8276;      /* Neutra (nunca texto pequeno: 3.4:1 no creme) */
--land: #EADFD0;       /* fundo do mapa antes de carregar */
--hero-paper: #F0E4D6; /* papel do hero e dos cards, sob o grão --grain */
```

### Semânticos: contexto escuro (padrão: header, filtros, cartão do mapa, painel, detalhe, formulário)

```css
--bg: var(--ink-deep); --panel: var(--ink); --panel-2: var(--ink-raised);
--line: var(--ink-line); --control-line: var(--ink-control);
--text: var(--cream); --muted: #B5AD9F;
--accent: var(--ember-deep); --accent-hover: var(--ember-press); --on-accent: #FFFFFF;
--accent-text: #EC8556; --accent-tint: rgba(212,90,42,.16); --hover-tint: rgba(245,242,235,.06);
--ok-bg: #12352A; --ok-fg: #2B7A4B; --ok-text: #8FD9AE; --mid-fg: #96600A;
--warn-bg: #3B1A1A; --warn-fg: #B3261E; --warn-text: #F4A8A0;
```

### Contexto claro (`#mapWrap`, `.surface-light`: mapa, popups, hero, cards de KPI)

```css
--bg: var(--cream); --panel: var(--paper); --panel-2: var(--sand);
--line: #DDD0BC; --control-line: #C9B79D;
--text: var(--ink); --muted: #5F584E; --accent-text: #9C3E17;
```

### Ilhas escuras sobre o mapa

Legenda de pontos de interesse, zoom, aviso do modo marcar, tooltip de preço
e setas da galeria re-declaram os tokens escuros no próprio elemento: ficam
azul-noite sobre o mapa bege, como no mockup. O botão de camadas é a exceção
clara (quadrado creme com ícone azul-noite).

### Contraste (WCAG AA ≥ 4.5:1, medido)

| Par | Razão |
| --- | --- |
| `--text` creme sobre `--panel` ink | 15.6 |
| creme sobre `--panel-2` | 13.8 |
| `--muted` sobre ink / sobre `--panel-2` | 7.8 / 6.9 |
| branco sobre `--ember-deep` (botão, chip ativo) | 4.77 |
| `--accent-text` #EC8556 sobre ink | 6.7 |
| ink sobre creme / sobre terra | 15.6 / 14.1 |
| `--muted` #5F584E sobre areia / papel | 5.0 / 6.6 |
| `--accent-text` #9C3E17 sobre areia | 4.8 |
| branco sobre `--ok-fg` / `--warn-fg` / `--mid-fg` | 5.3 / 6.5 / 5.3 |

Branco sobre `--ember` #D45A2A dá 3.97 (reprova em texto pequeno): por isso
todo preenchimento com texto usa `--ember-deep`, e `--ember` fica pra traço,
sol, fio e ícone.

### Status e pontos de interesse (JS, fora dos tokens)

Status (`STATUS_COLORS` / texto no escuro / texto no claro):

| Status | Preenchimento | Texto no escuro | Texto no claro |
| --- | --- | --- | --- |
| disponível | `#3E9A62` | `#86D6A3` | `#1F6B3F` |
| reservado | `#E2A33A` | `#F2C879` | `#7A4E06` |
| vendido | `#8A8276` | `#C9C1B5` | `#5A544A` |
| alugado | `#4C7FAF` | `#9CC2E6` | `#2D5A85` |

Vendido é neutro (pedra) de propósito: imóvel já negociado recua e não
compete com o laranja de destaque.

Pontos de interesse (`AMENITY_POI_CATEGORIES`): mercados `#E2A33A`, padarias
`#C9844A`, escolas `#4C7FAF`, academias `#D45A2A`, hospitais `#B5413A`,
farmácias `#3E9A62`, restaurantes `#9B6FA8`, parques `#5E9C8F`.

## Mapa base vetorial

`mapa-estilo.js` define `MAP_STYLE` (estilo MapLibre, esquema OpenMapTiles,
tiles da OpenFreeMap). Terra `#E8DDCD`, água `#284860`, parques e mata em
sálvia, prédios areia a partir do zoom 13, vias locais creme. Vias principais
em duas famílias, com contorno mais escuro: laranja (tronco `#E27A44`, primária
`#E88A4B`) e dourado (secundária `#EDBE6F`, terciária `#F2D7A4`). Rótulos em
Noto Sans azul-noite.

Renderização: MapLibre GL JS 5.24.2 dentro do Leaflet via
`@maplibre/maplibre-gl-leaflet` 0.1.4, embutidos em
`mapa-imoveis/vendor/`. Leaflet continua
dono de pinos, popups, POIs e controles.

Fallback: sem WebGL, sem MapLibre carregado, ou se nenhum tile vetorial
chegar em 8s (ou der erro antes), o app troca sozinho pro OSM raster
(`.osm-tiles`, leve sépia pra combinar). O controle de camadas oferece
"Mapa Bailiot" e "OpenStreetMap" como base e "Satélite (2016)" por cima; a
escolha fica em `prefs.baseLayer`.

## Ícones

Outline, traço 1.75–1.8, pontas e junções arredondadas, `stroke="currentColor"`
(`.ico` no CSS; tipos de imóvel em `ICONS` no JS). Cor vem de `color`, nunca de
`fill`. Pino: gota na cor do status com contorno creme, miolo azul-noite e o
ícone outline do tipo na cor do status.

## Raio e sombra

```css
--radius-sm: 8px; --radius: 12px; --radius-lg: 16px;
```

Cartões e painéis 16px; botões, campos e chips 9–12px; seletor segmentado com
trilho de 12px e botão interno de 9px (padding 3px). Círculo só em badge,
ponto e botão redondo. Sombras só sobre o mapa e em sobreposições (popup,
gaveta, toast); no escuro a separação é tonal + borda `--line`.

## Botões

| Tipo | Uso | Visual |
| --- | --- | --- |
| Primário | Salvar, Ver detalhes, Apresentar | `--accent` + `--on-accent`, peso 600; hover `--accent-hover` |
| Secundário (`.ghost`, `.tool-btn`) | Adicionar imóvel, Filtrar, Mostrar lista, Cancelar | transparente (`.tool-btn`: `--slate`, em pílula) + borda 1px `--control-line` + `--text`; hover `--hover-tint` |
| Terciário (`.reset-link`, `.link-btn`) | Limpar filtros, Descartar | texto `--accent-text`, sem borda; hover `--accent-tint` |

`#btnAddProperty.active` (modo marcar no mapa) usa `--ok-fg` + branco: sinaliza
ação em andamento, não seleção. No header o único preenchido é a aba ativa;
por isso "Adicionar imóvel" é contornado (no celular vira só "+", laranja).
Exportar, Importar e "Abrir pasta dos dados" ficam no menu do avatar "B"
(`#userMenu`, `popover`).

## Seleção (chips, abas, segmentos, tipos)

Inativo: contorno `--control-line`, texto `--text` (segmento e aba: texto
`--muted`, sem borda própria). Ativo: preenchimento `--accent` + branco, peso
600. Vale pra `.chip`, `.seg-group button`, `.view-tab`, `.type-btn`.
Tipos de imóvel: grade 3×2 de blocos com ícone outline em cima e rótulo
embaixo.

## Layout da tela do mapa

```
header  [B BAILIOT MDI] [Imóveis|Mapa|Financeiro|Relatórios] [busca] [+ Adicionar imóvel] [B ▾]
hero    eyebrow · título · subtítulo                          arte da ponte (≥1100×760)
corpo   EXPLORAR (Mapa, Painel de vendas, Financiamento)  | [cartão do mapa]
        FILTROS (gaveta <900)                             | [5 cards de resumo]
```

- **Tudo em uma tela**: a página não rola. Hero, menu, filtros, mapa e cards
  cabem de 1440×900 pra cima; abaixo de 980px de altura a lateral usa medidas
  mais apertadas, e em janela menor só ela rola. O estado da tela fica em
  `#shell[data-view]`.
- **Lateral** (`#sidebar`): "Explorar" aparece em todas as telas (≥900px); os
  filtros, em Mapa e Imóveis. Item ativo em degradê laranja.
- **Hero** só na tela do mapa e só em telas ≥1100px de largura e ≥760px de
  altura; altura de 26vh. "Ocultar" (`#btnHideHero`) aparece ao passar o
  mouse, esconde (`#shell.no-hero`) e grava `prefs.heroHidden`; o toast oferece
  "Mostrar de novo". Com o hero oculto, a barra do mapa ganha o botão fixo
  "Apresentação" (`#btnShowHero`; só ícone abaixo de 1360px). O foco troca
  entre os dois botões.
- **Imóveis** (`#/imoveis`): o mesmo cartão e os mesmos filtros, com os imóveis
  em grade no lugar do mapa; clicar abre a página do imóvel.
- **Cartão do mapa**: barra superior escura com `#resultCount`, seletor
  Unidade/Condomínio, "Filtrar" (ícone de controles; recolhe a lateral no
  desktop e abre a gaveta abaixo de 900px), "Mostrar lista" e o botão creme de
  camadas (`#layersSlot`, o controle do Leaflet movido pra barra).
- **Cards de resumo** (`#mapKpis`): papel texturizado, ícone outline em azul-noite
 , número em Montserrat 700, rótulo com ponto na cor do pino daquele
  status, foto à direita (`.kpi-art[data-kind]`). O 1º card mostra o que está no
  mapa; os de status contam dentro dos demais filtros, então o número do card é
  o que aparece ao clicar. Clique liga/desliga o filtro só daquele status
  (`aria-pressed`, borda laranja quando ativo) e mantém os outros filtros.
  Aparecem a partir de 900×700. O card é container: a foto encolhe em 215px e
  165px de largura e, no mapa, some em 150px, pra nunca cobrir o rótulo.
- **Mapa base** (`mapa-estilo.js`): água azul-ardósia, terra areia, vias
  principais laranja, secundárias douradas, parques sálvia. Bairros em etiqueta
  creme (`etiqueta`, desenhada por `addLabelPill`); "FLORIANÓPOLIS SC" fica na
  água da Baía Norte.
- **Popup**: a foto encolhe com a altura do mapa (`--map-h`), então os botões
  aparecem sempre.
- Painel de vendas reaproveita o mesmo card (`.kpi-card.dash-kpi`); lá o
  clique abre o mapa filtrado por aquele status, com a lista visível.

## Breakpoints

- **≥ 1200px**: header em 1 linha (marca · abas · busca · ações), 60px.
- **900–1199px**: header em 2 linhas (marca + abas + ações; busca embaixo),
  lateral 292px.
- **< 900px**: filtros viram gaveta (`min(320px, 88vw)`, backdrop, Esc e "×"
  fecham); lista vira painel sobreposto; legenda de pontos de interesse
  começa recolhida atrás do botão "Pontos de interesse".
- **< 600px**: sem marca no header, abas ocupam a linha, busca mostra só
  "Buscar", ações viram ícones; barra do mapa em 2 linhas (contagem + lista;
  seletor + Filtrar).

Sem rolagem horizontal da página de 320px a 1920px.

## Filtros

`#filterPanel` mostra Negócio, Tipo de imóvel, Status, Preço (Mínimo/Máximo)
e Quartos mín. O resto fica em "Mais filtros" (`<details>`, fechado) com
badge contando filtros avançados ativos. Botões saem de `FILTER_GROUPS` (`renderFilterControls`); campos usam
`data-filter-input`. Estado único em `filterState`; `setFilters()` serve KPIs
do painel e "Limpar".

## Microcopy

Sentence case em rótulos e botões; caixa alta espaçada só em eyebrow e
títulos de seção. Sem emoji, sem travessão em texto visível; dado vazio usa
"-". Botão diz o que faz ("Importar", "Descartar"), nunca "OK".

## Camadas (z-index)

```css
--z-list: 1100; --z-drawer-backdrop: 1190; --z-drawer: 1200;
--z-form-backdrop: 1290; --z-form: 1300; --z-toast: 1400;
```

Dentro de `#mapWrap` (`isolation: isolate`) o Leaflet usa a própria pilha
(até 1000). `<dialog>` de confirmação fica na top layer.

## Feedback e confirmação

- **Toast** (`toast(msg, { type, action, duration })`): pilha centralizada
  embaixo, máx. 3; `error` usa `role="alert"`; ação opcional ("Desfazer").
- **Desfazer em vez de perguntar**: excluir imóvel e arrastar pino salvam na
  hora e oferecem "Desfazer". Confirmação só pro que não volta (importar
  backup, descartar formulário editado, nova proposta).
- **Confirmação** (`confirmDialog`): `<dialog>` nativo, Esc cancela, foco
  começa em "Cancelar".
- **Modo marcar no mapa**: aviso escuro embaixo do mapa com "Usar endereço"
  e "Cancelar"; Esc sai; fecha popup aberto e esconde a legenda.
- **Estado vazio**: lista sem imóveis oferece "Adicionar imóvel"; filtrada
  sem resultado oferece "Limpar filtros"; painel vazio mostra `#dashEmpty`.
- **Pontos de interesse**: `#amenityStatus` diz por que não há pontos
  (zoom baixo, buscando, falha de rede).

## Navegação (rotas)

Hash router: `#/mapa` (padrão), `#/imoveis`, `#/painel`, `#/financiamento`,
`#/imovel/<id>`. No header, "Financeiro" abre o financiamento e "Relatórios",
o painel de vendas (nomes do mockup). Recarregar mantém a tela; voltar do navegador funciona. Aba
ativa usa `aria-current="page"` e o pill laranja.

## Painel de vendas

KPIs são botões (card creme). Período do balanço é seletor segmentado.
Balanço conta pela data em que o status mudou (`statusChangedAt`). Colunas
numéricas usam `.num` (`tabular-nums`). Abaixo de 600px os KPIs viram 2
colunas com o total na linha inteira.

## Detalhe do imóvel

Ações no topo (Editar, Simular financiamento, Ver no mapa), "Excluir" no
rodapé em texto vermelho. Ficha em lista de definição (2 colunas, 1 abaixo de
900px). Galeria com miniaturas. Títulos longos quebram.

## Financiamento

Mesmo contexto escuro, Montserrat nos títulos de bloco e nos valores grandes
(VI no topo, modo Apresentar), Inter no resto. Campos com contorno
`--control-line` sobre fundo transparente. Abaixo de 480px campos em 1 coluna;
modo Apresentar com valores em `clamp()` que cabem em 320px.

## Acessibilidade (piso)

Link "Pular para o mapa"; filtros em `role="group"` com `aria-pressed`;
formulário lateral `role="dialog"` e `inert` quando fechado; Esc fecha na
ordem diálogo > formulário > modo marcar > gaveta; `/` foca a busca; foco
visível `2px solid var(--accent-text)` com offset 2px; campo inválido ganha
`aria-invalid`. Hero e ilustrações são `aria-hidden`. Em `pointer: coarse`
todo controle tem ≥36px (abas e botões do topo 40px) e instruções dizem
"Toque". Popup nunca passa da altura do mapa e esconde o zoom no celular.
`prefers-reduced-motion` zera animações.

## Arquivos e segurança

- `index.html`: marcação e CSS. Lógica em `app.js`; estilo do mapa em
  `mapa-estilo.js` (carrega antes do `app.js`). Sem framework.
- `financiamento.html` + `financiamento.js`: mesma regra.
- Sem `onclick` inline: ações via `data-action` + delegação (`ACTIONS`).
- Todo dado de registro em `innerHTML` passa por `escapeHtml()`. Backup
  importado é normalizado campo a campo; foto só entra como
  `data:image/(jpeg|png|webp|gif);base64`.
- CDN com versão fixa e `integrity` (SRI): Leaflet, MapLibre GL (JS e CSS) e
  o plugin maplibre-gl-leaflet.
- CSP em `vercel.json`: `connect-src` inclui `tiles.openfreemap.org` (estilo,
  tiles e fontes do mapa); `worker-src blob:` (workers do MapLibre).
  `script-src` sem `'unsafe-eval'` (MapLibre não usa eval). Domínio novo
  precisa entrar na CSP.
- Mapa ↔ financiamento por `postMessage` só com `location.origin`.

## Programa Windows

A mesma tela, com `html.desktop`: o header vira a barra de título (arrasta a
janela e reserva o espaço dos botões do Windows) e o menu "B" ganha "Abrir
pasta dos dados". Fechar com cadastro pela metade pergunta antes.
