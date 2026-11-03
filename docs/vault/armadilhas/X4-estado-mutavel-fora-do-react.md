---
id: X4
tipo: armadilha
area: armadilhas
status: vigente
prioridade: media
depende_de: []
arquivos: []
verificado: 2026-11-03
---
# X4 — Estado mutável fora do React não dispara render

**Resumo:** `Partida` e `CacaAoBug` são objetos mutáveis.

`Partida` e `CacaAoBug` são objetos mutáveis. Nenhuma mutação deles renderiza sozinha: o painel precisa de um contador (`useReducer`) ou o pai precisa avisar. Pular um código da caça "não aparecia" por isso.

## Relacionados
- (nenhum)
