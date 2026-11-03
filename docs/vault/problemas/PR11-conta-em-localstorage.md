---
id: PR11
tipo: problema
area: problemas
status: aberto
prioridade: media
depende_de: []
arquivos: [apps/demo/src/conta/armazenamento.ts, packages/compete/src/conta.ts]
verificado: 2026-11-03
---
# PR11 — Conta, rating e ranking vivem em localStorage

**Resumo:** Limpar os dados do site apaga o rating; e rating no cliente é falsificável.

Limpar os dados do site apaga o rating; e rating no cliente é falsificável. A tela diz isso. Resolve: Fase 1 da arquitetura (contas e rating no servidor).

## Relacionados
- [[P2-conta-sem-email|P2]]
- [[AR-arquitetura-alvo|AR]]
