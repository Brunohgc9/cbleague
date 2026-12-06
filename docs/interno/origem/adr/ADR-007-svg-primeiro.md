# ADR-007 — SVG como renderer primário

**Status:** aceita · **Data:** 2026-08-18

## Contexto
O motor precisa animar estruturas de dados a 60fps, e precisa que essas estruturas sejam **acessíveis** (VIS-14: uma pessoa cega precisa conseguir seguir o algoritmo).

## Decisão
SVG como renderer primário, com teto declarado de ~500 nós. WebGL (PixiJS) apenas se a medição provar necessidade, atrás da mesma interface `Renderer`.

## Justificativa
- SVG é inspecionável, estilizável por CSS (portanto pelos tokens) e **acessível por natureza** — elementos podem receber `role`, `aria-label` e foco.
- Canvas e WebGL exigiriam construir toda a camada de acessibilidade em paralelo, do zero.
- O escopo pedagógico não precisa de mais que 500 nós: ninguém aprende BFS com 5.000 nós.

## Consequências
+ Acessibilidade sai quase de graça.
+ Estilização unificada com o resto do produto pelos mesmos tokens.
− Teto de performance mais baixo. Mitigado pelo teto pedagógico e pela interface trocável.

## Gatilho de revisão
Se um caso de uso legítimo exigir >500 nós animados, implementar `WebGLRenderer` atrás da mesma interface — sem tocar em layout nem em trace.
