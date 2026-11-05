# T-002 — Tokens do design system

**Fase:** F1 · **Requisitos:** RNF-03, RNF-04, RNF-05, UX-09 · **Doc:** `design-system.md`

## Objetivo
Ter a única fonte de valores visuais do produto, e torná-la difícil de contornar.

## Fazer
1. `packages/design-system/tokens/`: cor, espaçamento, raio, borda, sombra, tipografia (todos em CSS custom properties) e movimento (em TS).
2. Copiar os valores de `docs/design-system.md` **exatamente**. Eles já foram escolhidos e o contraste já foi medido.
3. Exportar os tokens de movimento tipados (`spring`, `timing`) para uso do motor.
4. Um teste que valida contraste: toda combinação declarada como "texto" atinge ≥4,5:1. Ele precisa **falhar** se alguém usar `--c-graphite` como texto pequeno — esse é o erro mais provável neste sistema.
5. Suporte a `prefers-reduced-motion`: os tokens de movimento expõem uma variante reduzida.

## Não fazer
- Não crie componentes. Só tokens.
- Não invente cores, tamanhos ou durações que não estejam no documento. Se faltar algo, **pergunte** — não improvise.
- Não adicione Tailwind.

## Critérios de aceitação
- [ ] Todos os tokens de `design-system.md` §2 a §6 existem e batem com o documento
- [ ] O teste de contraste passa e falha corretamente quando provocado
- [ ] `prefers-reduced-motion` desliga springs e overshoot, preservando o feedback de estado
- [ ] Nenhum valor visual duplicado entre CSS e TS — o TS importa dos custom properties onde possível
