# Índice de requisitos

Os 240 requisitos, com descrição, prioridade, dependências e critérios de aceitação, estão em [`prd.md`](./prd.md). Este arquivo é o índice de rastreabilidade.

| Prefixo | Categoria | Qtd. | Onde no PRD |
|---|---|---:|---|
| **RF** | Funcionais | 53 | §7 |
| **RNF** | Não funcionais | 15 | §8 |
| **REG** | Regras de negócio | 29 | §9 |
| **UX** | Experiência | 16 | §18.2 |
| **FE** | Frontend | 12 | §19.3 |
| **VIS** | Biblioteca de visualização | 16 | §20.2 |
| **RT** | Tempo real | 13 | §21 |
| **COMP** | Competição | 13 | §22 |
| **EDU** | Educacional | 18 | §23 |
| **GAM** | Gamificação | 12 | §24 |
| **EVT** | Eventos dinâmicos | 9 | §25 |
| **SEC** | Segurança | 20 | §26 |
| **PERF** | Performance | 14 | §27 |
| | **Total** | **240** | |

## Prioridades

| Marca | Significado | Release |
|---|---|---|
| **P0** | Sem isso não há produto | R1 — semana 14 |
| **P1** | Necessário para uso público | R2 — semana 26 |
| **P2** | Diferencial avançado | R3 — semana 32 |
| **P3** | Fora do horizonte. Documentado, não construído | Futuro |

## Como usar

Toda PR referencia ao menos um ID de requisito. Toda tarefa em `tasks/` referencia os requisitos que cobre. Requisito sem tarefa e tarefa sem requisito são ambos sinais de problema.
