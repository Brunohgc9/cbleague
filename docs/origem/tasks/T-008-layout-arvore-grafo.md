# T-008 — Layout de árvore e de grafo · **O MARCO DA SEMANA 8**

**Fase:** F2 · **Requisitos:** VIS-04, VIS-13, VIS-15 · **Bloqueado por:** T-007

> Esta é a tarefa que decide se a arquitetura está certa. Leia inteira antes de começar.

## Objetivo
Provar que o mesmo motor dá conta de três estruturas fundamentalmente diferentes — sequencial, hierárquica com layout dinâmico, e em rede — **sem código especial para nenhuma delas**.

## Fazer
1. `LayoutEngine` de árvore (Reingold-Tilford, via `d3-hierarchy` para o cálculo — não para o DOM).
2. `LayoutEngine` de grafo (force, via `d3-force` — mesma regra).
3. Esquemas de entrada editável para árvore e grafo (`schema.tree`, `schema.graph`).
4. **Inserção em BST** como algoritmo instrumentado, com o layout se reajustando conforme a árvore cresce.
5. **DFS em grafo** como algoritmo instrumentado.
6. Vocabulário visual conforme `visualizer-architecture.md` §9: árvore = móbile pendurado (rebalanceamento oscila e reassenta); grafo = constelação (visitado escurece, fronteira pulsa).

## O teste que importa

Ao terminar, responda por escrito na PR:

> **Foi preciso escrever código de renderização, de trace ou de timeline específico para árvore ou para grafo?**

- **Não** → a arquitetura está certa. Siga para a Fase 3.
- **Sim** → **pare.** Não contorne. O vocabulário de eventos tem um buraco e ele precisa ser corrigido agora. Refazer nesta semana custa ~2 semanas; refazer na semana 24 custa o projeto.

Documente o que faltou e proponha a correção do vocabulário antes de qualquer outra coisa.

## Critérios de aceitação
- [ ] Inserção em BST anima com o layout se reajustando organicamente
- [ ] DFS em grafo anima com visitados e fronteira distinguíveis **por cor e por forma**
- [ ] Ambos usam o mesmo gravador, a mesma timeline e o mesmo renderer que o bubble sort
- [ ] Entrada editável funciona para árvore e para grafo
- [ ] 60fps com 200 elementos animados (p95 de frame time ≤16,7ms)
- [ ] Acessibilidade: a árvore é percorrível por teclado com anúncio de relação pai/filho
- [ ] **A pergunta do "teste que importa" está respondida por escrito na PR**
