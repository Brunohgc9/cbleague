# Tarefas

Uma tarefa por vez. **Uma, não três.**

Cada tarefa tem: objetivo, requisitos que cobre, o que fazer, o que **não** fazer, e critérios de aceitação. Leia os critérios **antes** de escrever código.

Se uma tarefa parecer grande demais, divida e proponha a divisão antes de começar.

## Ordem

| # | Tarefa | Fase | Bloqueia |
|---|---|---|---|
| [T-001](./T-001-monorepo.md) | Monorepo, CI e fronteiras | F0 | todas |
| [T-002](./T-002-tokens.md) | Tokens do design system | F1 | T-008 |
| [T-003](./T-003-eventos-trace.md) | Vocabulário de eventos e tipos | F2 | T-004 |
| [T-004](./T-004-gravador-trace.md) | Gravador de trace e `defineAlgorithm` | F2 | T-005 |
| [T-005](./T-005-timeline.md) | Timeline com snapshots e `seek` O(1) | F2 | T-006 |
| [T-006](./T-006-layout-grid-svg.md) | Layout grid + renderer SVG + springs | F2 | T-007 |
| [T-007](./T-007-bubble-sort.md) | **Bubble sort rodando ponta a ponta** | F2 | T-008 |
| [T-008](./T-008-layout-arvore-grafo.md) | Layout de árvore e de grafo — **o marco da semana 8** | F2 | F3 |

Só depois de T-008 passar é que a Fase 3 começa.
