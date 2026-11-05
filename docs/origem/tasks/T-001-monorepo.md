# T-001 — Monorepo, CI e fronteiras

**Fase:** F0 · **Requisitos:** RNF-07, RNF-09, RNF-13, FE-01, FE-12 · **ADR:** 000

## Objetivo
Ter um repositório que roda, testa e impede as violações arquiteturais que mais custam depois.

## Fazer
1. Monorepo com workspaces: `apps/web`, `packages/core`, `packages/design-system`, `packages/schema`, `docs/`.
2. TypeScript `strict: true` em todos os pacotes.
3. Lint com **regra de fronteira**: `packages/core` não pode importar de `apps/*` nem de nenhum pacote de UI. Esta regra é o coração do ADR-002 — sem ela, o motor apodrece em três semanas.
4. Vitest configurado, com um teste trivial verde em `packages/core`.
5. **Teste de portabilidade:** um teste que importa `@cbleague/core` em ambiente Node puro, sem DOM, e passa. Ele guarda RNF-09.
6. CI: lint → tipos → testes → build. Verde obrigatório para merge.
7. `.editorconfig`, Conventional Commits, template de PR pedindo o ID de requisito coberto.

## Não fazer
- Não crie `apps/api` ainda. O backend entra na F5.
- Não configure Storybook, Playwright, Docker ou deploy. Cada um vem na sua tarefa.
- **Não gere componentes, páginas ou "estrutura de pastas para depois".** Pastas vazias com `index.ts` são ruído.

## Critérios de aceitação
- [ ] `npm install && npm test` funciona a partir do clone, sem passo manual não documentado
- [ ] O teste de portabilidade do core passa em Node puro
- [ ] Uma tentativa de importar `react` dentro de `packages/core` **falha no lint** (verificado com um commit de teste que é depois revertido)
- [ ] CI verde
- [ ] `README.md` diz como rodar em ≤3 comandos
