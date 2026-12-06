---
id: R01
tipo: problema
area: problemas
status: resolvido
prioridade: alta
depende_de: []
arquivos: [apps/demo/src/casca/rota.ts, apps/demo/src/casca/rota.test.ts, apps/demo/src/aprender/Aprender.tsx]
verificado: 2026-11-03
---
# R01 — Link de lição abria sempre o Bubble sort

**Resumo:** Resolvido em 2026-11-03.

Resolvido em 2026-11-03. Dois defeitos em cadeia: `lerRota` lia 2 de 3 segmentos, e `<Aprender />` não recebia a rota. Mais: `decodeURIComponent` sem guarda derrubava a tela com `%` malformado. 14 testes de ida e volta.

## Relacionados
- [[A10-catalogo-por-paginas|A10]]
- [[T2-roteamento-por-hash|T2]]
