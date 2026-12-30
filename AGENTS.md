# Mapa de imóveis (Bailiot MDI)

Mapa interno de uma imobiliária da Grande Florianópolis: corretores cadastram imóveis e condomínios no local exato, filtram e montam proposta de financiamento. HTML e JavaScript puros, sem build e sem servidor. A Vercel publica `mapa-imoveis/` a cada merge em `main`.

## Comandos

| Para | Rodar |
|---|---|
| abrir | `npx --yes http-server mapa-imoveis -c-1` |
| conferir sintaxe | `node --check mapa-imoveis/app.js` |
| testar a lógica | `node --test testes/logica.test.mjs` |
| testar o uso real | `uv run --with playwright python testes/navegador.py` (Edge e internet) |

## Onde fica

- `mapa-imoveis/app.js`: tudo do mapa, dividido por comentários `=== SECTION: ... ===`.
- `mapa-imoveis/financiamento.*`: simulador, aberto dentro do mapa em um iframe.
- `design.md`: única fonte de cor, fonte e medida. Ler antes de mexer no visual.
- `docs/superpowers/`: histórico de decisões por fase.

## Cuidado

- **Os dados dos corretores existem só no navegador deles** (IndexedDB, `mapaImoveisDB`). Não há cópia no servidor: mudar formato ou `DB_VERSION` exige migração e teste com dado antigo.
- **Backup antigo precisa continuar abrindo.** A versão 1 vem com campos faltando e foto de condomínio como `{}`. Registro ruim fica de fora com aviso e não pode impedir os outros. Já quebrou uma vez.
- **Imóvel e condomínio são salvos na mesma transação** (`dbPutMany`).
- **Texto de cadastro só entra em `innerHTML` por `escapeHtml()`.** Nada de handler inline.
- **A CSP de `vercel.json` vale em produção:** sem `eval` e sem script inline. Domínio novo precisa entrar nela. `testes/navegador.py` roda com a CSP real.
- **Financiamento:** é proposta de construtora, não SAC nem Price. Centavo de arredondamento das parcelas não é erro.

## Pronto quando

- Os dois testes passam. Defeito corrigido ganhou teste que falhava antes.
- Tela aberta em computador e em celular (390 px), sem erro no console.
- Mexeu em dado salvo ou backup: provado com backup da versão 1 e da 2.
