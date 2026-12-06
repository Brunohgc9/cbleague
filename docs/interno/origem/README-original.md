# CB League

Plataforma de aprendizado e competição em Algoritmos e Estruturas de Dados.

O estudante vê a máquina executando o próprio código, é obrigado a prever o que vem a seguir, e depois disputa isso contra outra pessoa em tempo real.

## Documentação

| Documento | O que tem |
|---|---|
| [`CLAUDE.md`](./CLAUDE.md) | **Comece aqui.** Contrato de trabalho: decisões, princípios, limites |
| [`docs/prd.md`](./docs/prd.md) | PRD completo — 240 requisitos com ID, prioridade e critérios de aceitação |
| [`docs/architecture.md`](./docs/architecture.md) | Arquitetura geral do sistema |
| [`docs/frontend-architecture.md`](./docs/frontend-architecture.md) | Estrutura do front, stack e justificativas |
| [`docs/visualizer-architecture.md`](./docs/visualizer-architecture.md) | **O coração.** Motor de trace, vocabulário de eventos, layout, render |
| [`docs/design-system.md`](./docs/design-system.md) | Tokens, tipografia, movimento, som |
| [`docs/realtime.md`](./docs/realtime.md) | Tempo real, servidor autoritativo, reconexão |
| [`docs/security.md`](./docs/security.md) | Sandbox, isolamento, checklist de payloads |
| [`docs/content-authoring.md`](./docs/content-authoring.md) | Como escrever um algoritmo instrumentado |
| [`docs/scope.md`](./docs/scope.md) | Escopo, contraescopo, releases |
| [`docs/roadmap.md`](./docs/roadmap.md) | 32 semanas, com perguntas de saída por fase |
| [`docs/requirements.md`](./docs/requirements.md) | Índice de rastreabilidade dos 240 requisitos |
| [`docs/adr/`](./docs/adr/) | Registros de decisão arquitetural |
| [`docs/tasks/`](./docs/tasks/) | Tarefas fatiadas, prontas para execução |

## Como rodar

Requer **Node 22+**. Nada mais.

```bash
npm install
npm test
```

| Comando | O que faz |
|---|---|
| `npm run lint` | ESLint, incluindo a **regra de fronteira** que impede `packages/core` de importar UI ou `apps/*` (ADR-002) |
| `npm run typecheck` | `tsc` em todos os pacotes, `strict` |
| `npm run test:unit` | Vitest + cobertura (limiar 85% no motor) |
| `npm run test:portability` | Constrói o motor e o importa em **Node puro, sem DOM** (RNF-09) |
| `npm test` | Os dois testes acima |
| `npm run build` | Build de todos os pacotes |
| `npm run verify` | Tudo, na mesma ordem do CI |
| `npm run commits:check` | Valida Conventional Commits do que ainda não está em `main` |

## Estado atual

| Fase | Estado |
|---|---|
| Visão, escopo, requisitos | concluída |
| **F0** — [T-001](./docs/tasks/T-001-monorepo.md): monorepo, CI e fronteiras | **concluída** |
| **F1** — [T-002](./docs/tasks/T-002-tokens.md): tokens do design system | próxima |

O que existe de código hoje: o monorepo, o pipeline de verificação e `packages/core` com
a superfície mínima que o teste de portabilidade guarda. Os workspaces `packages/design-system`,
`packages/schema` e `apps/web` nascem nas tarefas que os exigem — não antes (ADR-010).
