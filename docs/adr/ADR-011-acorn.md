# ADR-011 — acorn para instrumentar o código do aluno

**Data:** 2026-09-08 · **Estado:** aceita

## Contexto

A [ADR-010](./ADR-010-inferencia-de-estrutura.md) decidiu que a estrutura é
inferida da memória em tempo de execução. Para ter essa memória é preciso
observar o programa enquanto ele roda: entrada e saída de quadro, e uma
fotografia das variáveis vivas a cada instrução.

JavaScript não expõe o escopo de quem chamou. A única forma de fotografar as
variáveis locais é **passá-las por nome**, e a única forma de saber os nomes é
analisar o código.

## Alternativas consideradas

**1. Expressão regular sobre o texto.** Descartada. Acha `function nome(` e
erra em arrow, método, destruturação, string com a palavra `function` dentro,
e comentário. Pior: para instrumentar recursão é preciso reescrever o corpo, e
uma emenda no lugar errado troca a semântica em silêncio.

**2. Envelopar as funções depois de avaliar.** Não funciona. A chamada
recursiva dentro de `function f() { f(); }` resolve lexicamente para a
declaração original, não para o envelope.

**3. Escrever um parser.** Um mês de bugs sutis para reimplementar algo que já
existe correto.

**4. Babel.** Faz o trabalho e traz dezenas de pacotes. Grande demais para
"preciso das posições dos nós".

## Decisão

**`acorn`, versão 8.** É o parser padrão do ecossistema — o Rollup, e portanto
o Vite que já está aqui, usa ele. **Zero dependências**, 228 KB não comprimido,
e só ele: nem `acorn-walk` (o percurso genérico sobre o objeto do nó são vinte
linhas), nem gerador de código.

Não há geração de código: acorn dá `start` e `end` de cada nó, e a
transformação é uma **emenda por deslocamento**, aplicada de trás para frente.
O código que roda é o que a pessoa escreveu com pedaços enxertados — a linha 7
do erro é a linha 7 do editor, e nenhum reimpressor pode introduzir diferença
sutil de semântica.

## Consequências

**Custo de bundle: zero na rota principal.** O parser só é carregado dentro do
Web Worker que executa o código do aluno, que já é um chunk separado e sob
demanda. O orçamento de 250 KB gzip da rota principal não é tocado.

**Limitações aceitas e documentadas.** Arrow com corpo de expressão
(`x => x + 1`) não recebe ganchos de quadro; instrumentá-la exigiria envolvê-la
numa IIFE e mudar o que a pessoa escreveu. Corpo de laço sem chaves
(`for (…) x++;`) não recebe `__passo`. Nos dois casos o programa roda normal —
só não aparece na linha do tempo.

**Só JavaScript.** Python e as outras seis linguagens continuam pelo caminho da
ADR-003: o programa roda fora do browser e entrega um trace pronto.
