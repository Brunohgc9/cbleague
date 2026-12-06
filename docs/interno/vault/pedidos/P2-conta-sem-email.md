---
id: P2
tipo: pedido
area: plataforma
status: feito
prioridade: media
depende_de: []
arquivos: [apps/demo/src/conta/armazenamento.ts, packages/compete/src/conta.ts]
verificado: 2026-11-03
---
# P2 — Conta sem e-mail e sem senha

**Resumo:** FEITO. Conta local em `localStorage`, com o aviso na tela.

## O que foi pedido
Criar conta sem e-mail, sem segurança por enquanto.

## Estado real
Conta local em `localStorage`, com o aviso na tela. Limpar os dados do site apaga o rating.

## Relacionados
- [[PR11-conta-em-localstorage|PR11]]
- [[AR-arquitetura-alvo|AR]]
