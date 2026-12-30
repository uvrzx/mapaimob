# Bailiot MDI

Mapa de imóveis, painel de vendas e simulador de financiamento. Roda como **programa no Windows** e como site.

## Instalar no Windows

Abra o `Bailiot-MDI-Setup-2.0.0.exe` e siga os passos. Para atualizar, instale por cima: seus dados continuam.
O instalador não é assinado, então o Windows pode mostrar "O Windows protegeu o computador": clique em
**Mais informações** e depois em **Executar assim mesmo**.

O cadastro, os filtros, o painel e o financiamento funcionam sem internet. O desenho do mapa, a busca de endereço e os
pontos de interesse precisam dela.

Se você tem o **Bailiot MDI 1.2** instalado, feche-o antes de abrir este: os dois usam os mesmos dados. Depois de conferir que
está tudo aqui, remova o 1.2 em **Configurações > Aplicativos**.

## O que tem

- **Mapa** com lista ao lado, filtros rápidos e completos, e visão por imóvel ou por condomínio.
- **Imóveis** em grade, com página de cada um.
- **Cadastro em 4 etapas**, com o pino ajustado no próprio formulário.
- **Painel de vendas** com lançamentos, balanço e recentes.
- **Financiamento**: simulação e proposta para mostrar ao cliente.

## Trazer os dados do site

1. Abra o site no navegador em que você sempre cadastrou e exporte o backup.
2. No programa, clique no **B** no canto superior direito, em **Importar backup**, e escolha o arquivo.

## Onde ficam os dados

`%APPDATA%\Bailiot MDI\dados`: os cadastros em `imoveis.json`, as fotos em `fotos` e uma cópia por dia em `copias`
(as 30 mais novas). O menu **B > Abrir pasta dos dados** leva até lá. Se o arquivo estragar, o programa recupera a cópia
mais nova sozinho. Desinstalar não apaga nada disso.

As cópias ficam no mesmo computador: de vez em quando use **B > Exportar backup** e guarde o arquivo fora dele.

## Mexer no código

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```
git clone https://github.com/uvrzx/mapaimob
cd mapaimob/programa
npm install
npm start
```

Mudou algo em `mapa-imoveis`? Aperte Ctrl+R na janela para ver.

| Comando (em `programa`) | O que faz |
| --- | --- |
| `npm start` | Abre o programa direto do código |
| `npm test` | Testes do armazenamento |
| `npm run test:e2e` | Testes no programa aberto |
| `npm run dist` | Gera o instalador em `programa/dist` |

```
mapa-imoveis   a tela: a mesma no programa e no site (HTML, CSS e JavaScript, sem etapa de build)
  arte         ponte, fotos dos cards e ícone
  vendor       Leaflet, MapLibre e fontes, com as licenças
programa       casca do Windows (Electron): janela, arquivo de dados, instalador
vercel.json    publicação do site e cabeçalhos de segurança (o programa usa os mesmos)
design.md      cores, fontes, medidas e regras da interface
```
