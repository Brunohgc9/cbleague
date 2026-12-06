# T-004 — Gravador de trace e `defineAlgorithm`

**Fase:** F2 · **Requisitos:** VIS-02, VIS-09, VIS-11, VIS-12 · **Bloqueado por:** T-003

## Objetivo
Permitir que um algoritmo seja escrito como generator instrumentado e produza um trace determinístico.

## Fazer
1. `defineAlgorithm({ id, title, patterns, optimalComplexity, input, *run })`.
2. O objeto `t` passado ao `run`, com um método por verbo de evento.
3. `schema.array(...)` e os *handles* de estrutura (`a.cell(i)`, `a.range(i, j)`) que devolvem `Id`s estáveis.
4. **Orçamento de execução** (VIS-12): limite de passos e de memória. Ao estourar, emitir `fault` com `kind: 'step-budget'` e **detectar o ciclo repetido**, para que a UI possa mostrar ao usuário o padrão que se repete.
5. Captura de exceção do código: vira `fault` com `kind: 'runtime'`, preservando os eventos anteriores.
6. Determinismo: nenhum `Math.random()`, nenhum acesso a relógio de parede dentro do gravador.

## Não fazer
- Não implemente layout nem renderização.
- Não implemente ainda o esquema de entrada para árvore e grafo — só array. Os outros vêm na T-008.

## Critérios de aceitação
- [ ] Um algoritmo de exemplo de ~15 linhas produz um trace correto
- [ ] Rodar o mesmo algoritmo com a mesma entrada 100 vezes produz traces byte a byte idênticos
- [ ] Um algoritmo com laço infinito produz trace parcial + `fault` com o ciclo identificado, **sem travar o processo**
- [ ] Um algoritmo que lança exceção produz trace parcial + `fault` com linha
- [ ] Cobertura ≥85% no pacote
