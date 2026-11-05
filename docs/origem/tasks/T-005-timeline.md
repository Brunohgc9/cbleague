# T-005 — Timeline com snapshots e `seek` O(1)

**Fase:** F2 · **Requisitos:** VIS-03, UX-06, PERF-07 · **Bloqueado por:** T-004

## Objetivo
Navegar livremente por um trace grande sem custo perceptível — é o que permite rebobinar, arrastar a linha do tempo e comparar execuções.

## Fazer
1. Reconstrução de estado lógico a partir dos eventos até o índice N.
2. Snapshots a cada *k* eventos (comece com k=50, meça, ajuste).
3. `seek(i)`, `step(delta)`, `play(speed)`, `pause()`.
4. `blockedByPrediction`: quando o evento atual é um `predict` não respondido, os controles de reprodução ficam travados (P1 / UX-01). A trava é do **motor**, não da UI — a UI só reflete.
5. Benchmark no CI: `seek` para qualquer índice em trace de 10.000 eventos, ≤16ms.

## Não fazer
- Não construa a UI de controles. Só o motor.
- Não otimize prematuramente o valor de k. Meça primeiro.

## Critérios de aceitação
- [ ] `seek` a qualquer índice em trace de 10.000 eventos: ≤16ms (benchmark automatizado)
- [ ] Estado reconstruído em `seek(i)` é idêntico ao obtido reproduzindo de 0 até i
- [ ] `blockedByPrediction` trava e destrava corretamente
- [ ] Uso de memória dos snapshots documentado e dentro do razoável para 10.000 eventos
