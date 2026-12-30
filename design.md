# Design System — Bailiot MDI

Fonte única de verdade do visual do site (`mapa-imoveis`) e do programa Windows
(`programa/`), que usam a mesma tela. Valores copiados do `:root` de
`mapa-imoveis/index.html`; `financiamento.html` repete os mesmos valores. Nunca
aproximar.

A versão 2 une duas linhas: a editorial clara do Bailiot MDI 1.2 (azul-noite,
papel, dourado, cantos retos, cadastro em etapas) e o brand kit da 1.0 (ponte
Hercílio Luz, B laranja, fotos dos cards, lateral Explorar + Filtros).

## Marca

- **Símbolo**: o "B" em dois traços do brand kit, laranja (`--ember`), igual ao
  ícone do programa (`arte/icone.svg`, `programa/recursos/icon.png`). Ao lado,
  "BAILIOT MDI" em Montserrat 800 com "IMÓVEIS" espaçado embaixo.
- **Arte** (`mapa-imoveis/arte/`): `hero.webp` (a ponte) e `card-*.webp`
  (prédios e arcos, recortados com fundo transparente). Vieram do mockup do
  brand kit, ampliadas. O laranja vive na arte, no símbolo e nas vias do mapa;
  o destaque da interface é o dourado.

## Fontes

Montserrat 800 em títulos, preços e números, sempre apertada
(`letter-spacing` de -.035em a -.05em). Inter no resto. As duas vêm de
`vendor/fontes.css`: abrem sem internet.

| Uso | Tamanho |
| --- | --- |
| Título de tela (`.page-title`, `.detail-title`, `#formTitle`) | `clamp()` até 46–50px, com barra dourada 42×4 em cima (menos no cadastro) |
| Título de bloco (`.dash-card h3`, `.detail-section h3`, etapas) | 20–22px |
| Preço na lista / popup / detalhe | 17 / 18 / até 40px |
| Texto e campos | 13–14.5px |

Títulos em caixa normal. Caixa alta espaçada só no eyebrow do hero, em
"Etapa 1 de 4", no "IMÓVEIS" da marca e nas pílulas de status.

## Cores

```css
--navy: #0D1E2A; --navy-2: #254252; --navy-line: #405460; --navy-control: #71818A;
--gold: #CA9A4A; --gold-bright: #E9B75F; --gold-soft: #F3E3C4; --gold-ink: #81540F; --ember: #D45A2A;
--cream: #F5F2EB; --paper: #FFFDF8; --sand: #EDE8DD; --land: #EADFD0; --hero-paper: #F0E4D6;
```

O padrão é claro. Escuros: cabeçalho (`.topbar`), menu do "B", avisos (toast) e
as ilhas sobre o mapa (pontos de interesse, zoom, preço no pino); no
financiamento, o "Resumo em tempo real" (`.live`). Eles trocam os tokens
semânticos (`--panel`, `--text`, `--accent`...), não as regras.

| Papel | Claro | Escuro |
| --- | --- | --- |
| Botão primário | `--navy` + papel | `--gold-bright` + navy |
| Link e texto de destaque | `--gold-ink` | `--gold-bright` |
| Selecionado | `--gold-soft` + barra `--gold` de 4px | sublinhado `--gold-bright` |
| Foco | anel 2px `#B67C22` | anel 2px `--gold-bright` |

Contrastes medidos: texto secundário 5.7:1 no creme, link 5.2:1 no dourado
claro, botão dourado 9.2:1, borda de campo 3.2:1.

Status (pino, ponto do card, pílula): disponível `#3E9A62`, reservado
`#E2A33A`, vendido `#8A8276`, alugado `#4C7FAF`. Texto da pílula em
`STATUS_TEXT_COLORS`.

## Forma

Cantos de 4px (`--radius`) e 6px em cartão grande (`--radius-lg`). Pílula só em
status, preço no pino e contador; círculo só em avatar, ponto e botão de
unidade. Separação por linha fina, não por sombra; sombra só no que flutua
sobre o mapa, em menus e avisos.

## Botões e seleção

- **Dourado** é um só: "Novo imóvel", no cabeçalho. Modo marcar no mapa ativo:
  verde (`--ok-fg`).
- **Primário** navy (Salvar, Ver detalhes, Editar imóvel); **secundário**
  contornado; **terciário** texto dourado escuro (Limpar).
- Botão que abre painel (`.tool-btn[aria-expanded="true"]`) fica navy enquanto
  o painel está aberto.
- Chip, segmento e tipo ativos: navy. Item de menu, etapa e item de lista
  ativos: `--gold-soft` com barra dourada.

## Tela do mapa

```
header  [B BAILIOT MDI] Mapa · Imóveis · Painel de vendas · Financiamento   [busca] [+ Novo imóvel] (B)
hero    a ponte (recolhido por padrão; botão "Apresentação", ≥1100×760)
barra   contagem · filtros rápidos ........ Unidade/Condomínio · Filtrar (n) · Ocultar lista · Apresentação · camadas
corpo   [Explorar + Filtros, recolhido] | [lista] | [mapa]
faixa   5 cards de status
```

- **Padrão ao abrir** (`applyLayoutPrefs`): lista ao lado do mapa; lateral e
  hero recolhidos. O que a pessoa muda fica em `prefs`.
- **Filtros rápidos** (`.quick-filters`): negócio, status e preço máximo. São
  outra vista do mesmo `filterState`; com a lateral aberta somem, porque os
  completos já estão à vista. Abaixo de 600px também (ficam na gaveta).
- **"Filtrar"** abre a lateral e mostra quantos filtros estão ativos
  (`#filterCount`), já que ela começa recolhida.
- **Lista**: foto à esquerda, dados à direita. Item e pino andam juntos: abrir
  um marca o outro (`markListSelection`).
- **Condomínio**: a lista vira de prédios (`renderCondoList`), com unidades
  disponíveis. Filtro de unidade (preço, status, quartos) vale para o prédio se
  alguma unidade passar. Prédio sem unidade cadastrada não aparece.
- **Cards**: faixa plana, número grande, ponto na cor do pino e a arte à
  direita. Clique liga/desliga o status. São containers: a arte encolhe em
  160px e some em 110px, pra nunca cobrir o rótulo.
- **Imóveis** (`#/imoveis`): mesma barra e filtros, com os imóveis em grade.
- **Popup**: a foto encolhe com a altura do mapa (`--map-h`); os botões
  aparecem sempre.
- Nada rola além da lista, da lateral e das telas de conteúdo.

## Mapa base

`mapa-estilo.js` define `MAP_STYLE` (MapLibre, tiles da OpenFreeMap): terra
`#E8DDCD`, água `#284860`, vias laranja (`#E27A44`, `#E88A4B`) e douradas
(`#EDBE6F`, `#F2D7A4`), bairros em etiqueta creme (`addLabelPill`),
"FLORIANÓPOLIS SC" na água da Baía Norte. Leaflet cuida de pinos, popups e
controles. Sem WebGL ou sem tile em 8s, troca sozinho pelo OpenStreetMap. O
mapa do cadastro usa a mesma base que deu certo no principal.

## Cadastro em 4 etapas

`#propertyForm[data-step]`: Localização (endereço, condomínio e mapa com pino),
Características, Valores, Fotos e corretor.

- Índice à esquerda leva a qualquer etapa. Imóvel novo salva na última; quem
  edita salva de qualquer uma. Enter avança.
- Clicar no mapa da 1ª etapa marca a posição e preenche só o que estiver em
  branco no endereço; arrastar o pino ajusta.
- Erro ao salvar leva à etapa e ao campo, e marca em vermelho as etapas com
  problema (`.has-error`).
- Fechar com alteração pergunta antes, inclusive ao fechar a janela.

## Outras telas

- **Painel de vendas**: título, faixa de cards, **Lançamentos** (faixa que
  rola de lado, com disponibilidade), balanço, unidades, recentes e último
  imóvel.
- **Detalhe**: foto grande à esquerda, dados à direita.
- **Financiamento**: etapas 1 a 3 abertas, 4 a 6 recolhíveis
  (`<details>`); resumo escuro sempre à vista. "Apresentar" abre a versão para
  o cliente.

## Responsivo

- **≥ 1200px**: cabeçalho em 1 linha de 60px.
- **900–1199px**: cabeçalho em 2 linhas; o cadastro cobre a janela inteira.
- **< 960px**: índice do cadastro na horizontal; < 650px, mapa em cima dos
  campos.
- **< 900px**: lateral vira gaveta só com filtros; lista sobreposta.
- **< 600px**: sem marca, abas na linha toda, ações em ícone.
- Toque (`pointer: coarse`): alvos de pelo menos 38px.

Testado sem rolagem lateral de 320 a 1440px, com dados cheios. Elemento
`.sr-only` dentro de área que rola precisa de pai `position: relative`, senão
alarga a página no celular.

## Comportamento

- **Toast** embaixo, ação opcional ("Desfazer"); `error` usa `role="alert"`.
- **Desfazer em vez de perguntar** ao excluir e ao arrastar pino. Confirmação
  só no que não volta (importar, descartar cadastro, nova proposta).
- **Rotas**: `#/mapa`, `#/imoveis`, `#/painel`, `#/financiamento`,
  `#/imovel/<id>`.
- **Microcopy**: sentence case, botão diz o que faz, sem emoji, sem travessão;
  dado vazio é "-".
- **Camadas**: lista 1100, gaveta 1190/1200, cadastro 1290/1300, toast 1400;
  `<dialog>` e o menu do "B" ficam na top layer.

## Acessibilidade (piso)

Link "Pular para o mapa"; `aria-pressed` nos filtros, `aria-current` em aba,
menu e etapa; cadastro `role="dialog"` e `inert` quando fechado; Esc fecha na
ordem confirmação, cadastro, modo marcar, gaveta; `/` leva à busca; foco sempre
visível; `prefers-reduced-motion` respeitado. No toque, trocar de etapa não
abre o teclado sozinho.

## Programa Windows

`html.desktop`: o cabeçalho vira a barra de título (arrasta a janela, reserva o
espaço dos botões do Windows, 59px) e o menu "B" ganha "Abrir pasta dos dados".
