---
id: D6
tipo: pedido
area: desafios
status: feito
prioridade: alta
depende_de: []
arquivos: [packages/inferencia/src/forma.ts, packages/inferencia/src/heap.ts, docs/adr/ADR-010-inferencia-de-estrutura.md]
verificado: 2026-11-03
---
# D6 — Inferir a estrutura sem perguntar e sem tag

**Resumo:** FEITO. Classificador sobre o grafo de objetos em tempo de execução (in-degree + ciclo).

## O que foi pedido
Inferir a estrutura, a recursão etc.; essa é a prioridade.

## Estado real
Classificador sobre o grafo de objetos em tempo de execução (in-degree + ciclo). Duas famílias de grafo (referência e adjacência). Dois nós são "do mesmo tipo" se têm o mesmo conjunto de chaves.

## Relacionados
- [[D3-visualizacao-em-tempo-real|D3]]
- [[D7-grafo-sem-dizer-que-e-grafo|D7]]
- [[E2-inferencia-por-forma|E2]]
