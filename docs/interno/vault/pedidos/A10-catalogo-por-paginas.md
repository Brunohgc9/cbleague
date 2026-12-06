---
id: A10
tipo: pedido
area: aprender
status: feito
prioridade: alta
depende_de: []
arquivos: [apps/demo/src/casca/rota.ts, apps/demo/src/casca/rota.test.ts, apps/demo/src/aprender/Aprender.tsx]
verificado: 2026-11-03
---
# A10 — Catálogo separado por páginas

**Resumo:** FEITO. **Estava marcado "feito" e não funcionava.** O hash era escrito certo (`#/aprender/array/insertion-sort`) e ignorado ao recarregar: todo link de lição abria o Bubble sort.

## O que foi pedido
Catálogo separado por páginas, uma rota por lição.

## Estado real
**Estava marcado "feito" e não funcionava.** O hash era escrito certo (`#/aprender/array/insertion-sort`) e ignorado ao recarregar: todo link de lição abria o Bubble sort. Corrigido em 2026-11-03 — dois defeitos em cadeia (roteador lia 2 de 3 segmentos; `<Aprender />` não recebia a rota). 14 testes de ida e volta.

## Relacionados
- [[R01-link-de-licao-errada|R01]]
