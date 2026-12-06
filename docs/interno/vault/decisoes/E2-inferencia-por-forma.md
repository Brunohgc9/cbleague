---
id: E2
tipo: decisao
area: decisoes
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/adr/ADR-010-inferencia-de-estrutura.md, packages/inferencia/src/forma.ts]
verificado: 2026-11-03
---
# E2 — Inferência por forma do heap

**Resumo:** Shape analysis (Ghiya & Hendren, POPL 96): in-degree + ciclo.

Shape analysis (Ghiya & Hendren, POPL 96): in-degree + ciclo. Ciclo domina in-degree; in-degree domina contagem de ponteiros.

## Relacionados
- [[D6-inferir-sem-tag|D6]]
