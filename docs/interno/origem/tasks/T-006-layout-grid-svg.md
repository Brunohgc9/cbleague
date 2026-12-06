# T-006 — Layout grid, renderer SVG e springs

**Fase:** F2 · **Requisitos:** VIS-04, VIS-05, VIS-06, VIS-14, FE-04 · **ADR:** 007 · **Bloqueado por:** T-005, T-002

## Objetivo
Fazer o primeiro pixel aparecer — com a arquitetura certa por baixo.

## Fazer
1. Interface `LayoutEngine` + implementação `grid` (arrays).
2. Interface `Renderer` + implementação `SvgRenderer`.
3. Motor de springs com os tokens de `motion.ts`: antecipação (60ms), transposição com spring, impacto (120ms), rastro (180ms), assentamento.
4. Vocabulário visual do array conforme `visualizer-architecture.md` §9: **índice fora, na trilha; valor dentro, no bloco.** Isso não é detalhe estético — separar índice de valor é o erro nº 1 dos iniciantes.
5. Acessibilidade desde já (VIS-14): representação textual navegável por teclado e descrição por passo em `aria-live`. **Não deixe para depois** — retrofit de a11y em visualização é caro.
6. O laço de animação roda em `requestAnimationFrame` sobre o scene graph. **O React não re-renderiza por frame** (FE-04).

## Não fazer
- Não implemente WebGL.
- Não implemente layout de árvore nem de grafo (T-008).
- Não crie um componente React grande. O binding React é fino: monta, passa o trace, desmonta.

## Critérios de aceitação
- [ ] Um array de 8 elementos é renderizado com índice e valor visualmente separados
- [ ] Uma troca anima com antecipação, impacto e assentamento — reconhecível como "peso", não como fade
- [ ] Profiler mostra **0 re-renders do React** durante reprodução contínua
- [ ] `prefers-reduced-motion` remove springs e overshoot mantendo o feedback de estado
- [ ] Navegação por teclado percorre as células e o leitor de tela anuncia índice e valor
- [ ] Todos os valores visuais vêm de tokens. Nenhum hex, px ou ms solto
