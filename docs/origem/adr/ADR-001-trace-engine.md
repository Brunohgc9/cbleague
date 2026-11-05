# ADR-001 — Motor de visualização baseado em trace

**Status:** aceita · **Data:** 2026-08-18 · **Origem:** Blueprint §5

## Contexto
O produto precisa suportar dezenas de algoritmos e centenas de problemas. A abordagem ingênua — escrever uma animação por algoritmo — multiplica o custo de front por algoritmo e trava o crescimento do catálogo já no décimo item.

## Decisão
O algoritmo é escrito **uma vez**, instrumentado, e emite um fluxo de **eventos semânticos**. O renderizador sabe animar eventos, não algoritmos.

Vocabulário fechado de ~20 verbos (ver `visualizer-architecture.md` §3). Adicionar um verbo exige nova ADR — a restrição é a feature.

## Alternativas consideradas
- **Uma animação por algoritmo.** Custo linear em front, impossível de manter.
- **Instrumentar por AST em tempo de execução, sem vocabulário.** Gera eventos sintáticos (atribuição, chamada) e não semânticos (comparação, invariante). Perde exatamente a informação pedagógica.

## Consequências
+ Adicionar um algoritmo custa ~40 linhas e **zero** front.
+ Rebobinar, diff de execuções, replay por URL, corrida entre algoritmos e snapshot testing saem de graça.
+ A pedagogia (`predict`, `invariant`) mora no algoritmo, então todo problema novo já nasce com ela.
− Exige que quem escreve o algoritmo pense em termos de eventos. Mitigado por `content-authoring.md`.

## Verificação
Semana 8: bubble sort, inserção em BST e DFS rodam no mesmo motor sem código especial. Se um exigir gambiarra, esta ADR é reaberta.
