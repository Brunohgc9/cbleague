# ADR-010 — A estrutura é inferida da memória, nunca do código

**Data:** 2026-09-08 · **Estado:** aceita

## Contexto

O produto precisa mostrar a estrutura de dados que o aluno construiu enquanto
ele resolve um problema no estilo LeetCode — e precisa fazer isso **sem
perguntar**. Perguntar "qual estrutura você vai usar?" estraga o exercício por
duas razões: entrega a resposta que o problema queria que ele descobrisse, e
registra a intenção dele em vez do resultado. Um aluno responde "árvore" e
constrói um DAG sem perceber; é exatamente esse engano que a tela deveria
mostrar.

Três caminhos foram considerados.

## Alternativas

**1. Convenção — o aluno usa uma biblioteca nossa (`new Grafo()`).**
Resolve tudo e mata o exercício. O problema deixa de ser "modele isto" e passa
a ser "use nossa API". Descartada.

**2. Análise estática — ler o código e procurar padrões.**
Frágil de um jeito que não dá para consertar: `no.prox`, `no.next`, `no.p` e
`no.seguinte` são a mesma ideia, e nenhuma lista de nomes cobre as quatro. Pior,
**o mesmo código produz estruturas diferentes.** `{ v, esq, dir }` é uma árvore
binária num programa e um DAG no outro; a diferença está em quem aponta para
quem em tempo de execução, e nenhuma leitura do texto responde isso.

**3. Análise de forma sobre o heap em tempo de execução.** Escolhida.

## Decisão

**A classificação sai do grafo de objetos que o programa realmente construiu.**

O runner fotografa a memória alcançável, monta o grafo de referências e mede
duas coisas: **grau de entrada** e **existência de ciclo**. A decisão sai daí,
nesta ordem:

| Medida | Classe |
|---|---|
| tem ciclo, um campo só, grau ≤ 1 | lista circular |
| tem ciclo, dois campos, forma caminho, ≥ 3 nós | lista duplamente ligada |
| tem ciclo | **grafo** |
| sem ciclo, algum nó com dois pais | **DAG** |
| sem ciclo, um pai, ≤ 1 filho | lista |
| sem ciclo, um pai, ≤ 2 filhos, por referência | árvore binária |
| sem ciclo, um pai | árvore |

Isso é a formulação de Ghiya & Hendren, *"Is it a Tree, a DAG, or a Cyclic
Graph? A shape analysis for heap-directed pointers in C"* (POPL '96). A mesma
ideia sustenta o Heapviz e o Memory Graph Explorer, que nomeiam listas duplas e
árvores binárias em heaps reais de Java e C.

### Duas famílias, porque grafo nasce de dois jeitos

1. **Por referência** — `{ valor, vizinhos: [outroNo] }`. Vértices são objetos.
2. **Por adjacência** — `const g = {}; g[a].push(b)`. Vértices são primitivos e
   as arestas moram numa lista dentro de um dicionário ou `Map`.

A segunda é a mais comum em código de prova, e um classificador que só olha
ponteiro não enxerga nenhuma delas. A prova de que um dicionário é adjacência e
não uma lista de compras: **algum destino também é chave.**

### Identidade de tipo sem nome

Dois nós são "do mesmo tipo" quando têm o **mesmo conjunto de chaves**. Um campo
é recursivo quando aponta para um nó da mesma assinatura. Nada aqui lê o nome de
uma variável ou de um campo — só a forma.

### Recursão, pelo mesmo princípio

Sai da pilha de chamadas real: a mesma função duas vezes na pilha é recursão;
`a → b → a` é recursão mútua, que todo detector por nome perde; um quadro com
mais de uma chamada é recursão em árvore.

E uma métrica que só a execução dá: **subproblema recalculado** — argumento já
visto cujo quadro trabalhou de novo. É zero no código memoizado e alto no
ingênuo, e é a lição de memoização inteira caindo dos dados.

## Consequências

**Boas.** Funciona com qualquer nome de variável e com qualquer estilo. Acerta o
caso que mais importa pedagogicamente — o aluno que acha que fez uma árvore e
fez um DAG. Estende para outras linguagens sem reescrever: quem emitir o mesmo
formato de fotografia recebe a mesma classificação.

**Custos.** Só classifica o que **já foi construído**: um programa que ainda não
rodou não tem forma nenhuma. E há ambiguidade genuína em estrutura pequena —
com dois nós, ligação dupla e ciclo de dois são o mesmo desenho.

**A regra que fecha isso:** quando a evidência é fraca, a confiança cai e a
classe vira `indeterminada`. A tela desenha a estrutura e **não afirma o nome**.
É a mesma disciplina da ADR-006 para complexidade — inferência fraca é declarada
fraca, nunca chutada com cara de certeza. Uma tela que afirma "isto é uma
árvore" sobre dois nós ensina errado, e ensinar errado é pior que calar.

## Fontes

- Ghiya & Hendren, *Is it a Tree, a DAG, or a Cyclic Graph?*, POPL '96 — [dl.acm.org/doi/10.1145/237721.237724](https://dl.acm.org/doi/10.1145/237721.237724)
- Aftandilian et al., *Heapviz: interactive heap visualization for program understanding and debugging* — [dl.acm.org/doi/10.1145/1879211.1879222](https://dl.acm.org/doi/10.1145/1879211.1879222)
- *Shape-analysis driven memory graph visualization*, ICPC '22 — [dl.acm.org/doi/10.1145/3524610.3527913](https://dl.acm.org/doi/10.1145/3524610.3527913)

---

## Adendo (2026-09-09) — o caminho de todas as linguagens

A primeira implementação lia a memória de um programa **JavaScript**
instrumentado com `acorn` (ADR-011). Isso deixou a inferência parecendo um
recurso do JavaScript, e ela não é — nem podia ser, num produto que promete
seis linguagens e depois SQL e Docker.

A correção não exigiu classificador novo. O trace da ADR-003 **já carregava** o
que era preciso, sem que ninguém tivesse planejado isso:

| Verbo do trace | Vira |
|---|---|
| `node` | um vértice |
| `link` (com `slot`) | uma aresta, e o campo que a criou |
| `unlink`, `drop` | a remoção |
| `push` / `pop` | entrada e saída de quadro — a recursão |

Então o classificador passou a receber **vértices e arestas**, e não uma
fotografia de heap. A fotografia virou uma das fontes; o trace é a outra. Daqui
para baixo nada sabe de onde o grafo veio, e é isso que faz a inferência ser da
plataforma.

**A detecção de coleção também sobreviveu à mudança, e sem ler nome nenhum.** No
heap, a pergunta era "o valor do campo era um array?". No trace, é "o mesmo par
(origem, campo) apareceu mais de uma vez?" — porque um campo que guarda uma
referência liga uma vez, e uma lista de vizinhos liga várias. Mesma resposta,
outra evidência.

**Verificado com os traces que já existiam no repositório**, emitidos por
`dotnet run` e por `gcc`, sem uma linha de JavaScript envolvida: a inserção em
BST em C# é classificada como árvore binária, e o backtracking de Subsets como
recursão em árvore.

### O que continua diferente, e precisa ser dito na tela

Em JavaScript a estrutura aparece **enquanto se digita**, porque o programa roda
no browser. Nas outras cinco, aparece **depois de rodar**, porque o programa roda
no juiz. É a diferença entre tempo real e um clique de distância — não entre ter
e não ter.
