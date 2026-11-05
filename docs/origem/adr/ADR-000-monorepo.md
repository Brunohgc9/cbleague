# ADR-000 — Monorepo e convenções

**Status:** aceita · **Data:** 2026-08-18

## Contexto
O projeto tem quatro artefatos que precisam evoluir juntos mas ser versionados separadamente: o motor (`core`), os bindings React, o design system e a aplicação. O motor é publicável no npm de forma independente.

## Decisão
Monorepo com workspaces. `apps/` para aplicações, `packages/` para bibliotecas publicáveis, `content/` para conteúdo versionado, `infra/` e `docs/`.

Convenções: TypeScript `strict`, Conventional Commits, uma PR por tarefa de `docs/tasks/`, CI obrigatório (lint, tipos, testes, a11y, orçamento de bundle).

## Consequências
+ O motor pode ser publicado sem separar o repositório.
+ Mudança no contrato de eventos é atômica entre core, react e app.
− Exige disciplina de fronteira: `packages/core` **não pode** importar de `apps/`. Regra de lint dedicada.

## Revisão
Se o `core` ganhar tração externa e ciclo de release próprio, avaliar extração.
