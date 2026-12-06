---
id: C2
tipo: pedido
area: competir
status: parcial
prioridade: media
depende_de: []
arquivos: [packages/compete/src/eventos.ts, packages/compete/src/partida.ts, apps/demo/src/competicao/pecas.tsx]
verificado: 2026-11-05
---
# C2 — Eventos aleatórios no meio do desafio

**Resumo:** QUASE. Desde 2026-11-05 a partida sorteia e aplica os 6 eventos. Falta o nevoeiro ter efeito visível em Trick Towers.

## O que foi pedido
Eventos aleatórios durante a partida.

## Estado real
O motor sorteia, anuncia (aviso de 5 s), aplica e encerra os eventos; a regra "nunca nos 20 s finais" é imposta em `partida.ts`. A tela mostra a faixa de aviso/ativa e o registro ([[PR06-eventos-desligados|PR06]]).

Fica de fora: o nevoeiro só esconde o placar no duelo; em Trick Towers (que não tem cartão de pontos) ele não aparece. Por isso o status segue `parcial`.

## Relacionados
- [[PR06-eventos-desligados|PR06]]
