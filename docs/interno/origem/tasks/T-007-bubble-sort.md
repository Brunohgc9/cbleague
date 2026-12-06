# T-007 — Bubble sort rodando ponta a ponta

**Fase:** F2 · **Requisitos:** VIS-09, EDU-01, EDU-03, EDU-04, RF-27 · **Bloqueado por:** T-006

## Objetivo
A primeira prova real: um algoritmo completo, com pedagogia, sem uma linha de front escrita para ele.

## Fazer
1. `packages/algorithms/src/sorting/bubble-sort.ts` conforme `content-authoring.md`.
2. Entrada editável gerada a partir do `schema.array` (VIS-09 / RF-27) — o usuário edita o array antes de rodar.
3. Predição calibrada, invariante, contadores de custo (comparações **e** trocas, dois contadores).
4. Narração nos três níveis.
5. Snapshot test do trace.
6. **Cronometre e registre** quanto tempo levou e quantas linhas de front foram tocadas.

## Critérios de aceitação
- [ ] Bubble sort roda, anima e ordena corretamente
- [ ] **Zero linhas de front foram escritas ou modificadas para este algoritmo.** Se foi preciso tocar no front, abra uma issue no motor — há um buraco no vocabulário de eventos
- [ ] A predição trava os controles e errar abre a explicação (sem penalidade)
- [ ] O invariante aparece em prosa serifada e atualiza a cada iteração externa
- [ ] Os dois contadores de custo crescem como barras
- [ ] O usuário consegue editar o array de entrada e rodar de novo
- [ ] Snapshot test comitado
- [ ] Tempo gasto registrado na PR
