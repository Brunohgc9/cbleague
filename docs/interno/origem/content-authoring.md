# Como escrever um algoritmo instrumentado

> **Este documento determina o custo por algoritmo.** A meta é ≤3h por algoritmo, com **zero** linhas de front. Se estiver custando mais, o problema é o motor ou este guia — não a pessoa escrevendo.

## 1. Checklist do que é obrigatório

Um algoritmo publicável **precisa** ter:

- [ ] `input` com esquema editável (VIS-09 / EDU-07)
- [ ] ≥1 `predict` calibrado (EDU-01)
- [ ] ≥1 `invariant` (EDU-03)
- [ ] `cost` em todo passo de trabalho real (EDU-04)
- [ ] `line` sincronizado com o código exibido (P3)
- [ ] `optimalComplexity` declarada (consumida por REG-11)
- [ ] `patterns` — as etiquetas de padrão que alimentam o FSRS (EDU-10)

O lint de conteúdo no CI bloqueia PR sem qualquer um deles.

## 2. Esqueleto

```ts
import { defineAlgorithm, schema } from '@cbleague/core';

export const binarySearch = defineAlgorithm({
  id: 'binary-search',
  title: 'Busca binária',
  patterns: ['binary-search', 'two-pointers'],
  optimalComplexity: 'O(log n)',
  input: schema.array({ min: 6, max: 16, editable: true, of: 'int', sorted: true }),

  *run(a, t) {
    let lo = 0, hi = a.length - 1;
    yield t.pointer('lo', a.cell(lo));
    yield t.pointer('hi', a.cell(hi));

    while (lo <= hi) {
      yield t.invariant('se o alvo existe, ele está entre lo e hi', true);
      const mid = (lo + hi) >> 1;
      yield t.line(5);
      yield t.pointer('mid', a.cell(mid));

      const c = yield t.compare(a.cell(mid), t.target);
      yield t.cost(1, 'comparações');

      if (c === 0) { yield t.mark([a.cell(mid)], 'sorted'); return mid; }
      if (c < 0)   { lo = mid + 1; yield t.mark(a.range(0, lo), 'ghost'); }
      else         { hi = mid - 1; yield t.mark(a.range(hi + 1, a.length), 'ghost'); }
    }
    return -1;
  },
});
```

## 3. Onde colocar a predição

Esta é a parte que mais erra. A predição não é um quiz no fim — é uma **parada num ponto de decisão**.

### Coloque em

- o primeiro momento em que a decisão **não é óbvia**, mas ainda é decidível pelo que está na tela;
- o passo que revela o **mecanismo** do algoritmo (a primeira troca do bubble, o primeiro descarte de metade da busca binária, a primeira rotação da AVL);
- o ponto onde a **intuição errada mais comum** falha — e escreva `whyWrong` mirando exatamente essa intuição.

### Não coloque em

- passos repetitivos (a quinta comparação idêntica não ensina nada);
- pontos onde a resposta depende de informação que não está visível;
- o primeiro passo (a pessoa ainda não tem base para prever);
- mais de 3 por execução — vira pedágio e a pessoa começa a chutar.

### `whyWrong` é a parte que ensina

```ts
yield t.predict({
  q: 'qual metade some?',
  options: ['a esquerda', 'a direita'],
  answer: 0,
  whyWrong: [
    '',  // opção correta, sem texto
    'o meio era MENOR que o alvo — então tudo à esquerda do meio também é. ' +
    'Some a esquerda, não a direita.',
  ],
});
```

Escreva `whyWrong` como se estivesse falando com alguém que acabou de errar e está desconfortável. Sem "na verdade", sem "obviamente", sem "você deveria ter percebido".

## 4. Invariantes — como escrever

O invariante é a frase que a pessoa vai repetir na prova. Escreva em português simples, não em notação.

| Ruim | Bom |
|---|---|
| `∀ k < i : a[k] ≤ a[k+1]` | "tudo antes de `i` já está ordenado" |
| "a propriedade de heap se mantém" | "todo pai é maior que os dois filhos" |
| "lo ≤ target_index ≤ hi" | "se o alvo existe, ele está entre `lo` e `hi`" |

Emita o invariante **no início de cada iteração do laço externo**, não uma vez só.

## 5. `cost` — o que contar

Conte a **operação característica** do algoritmo, não instruções:

| Algoritmo | Contar |
|---|---|
| Ordenações por comparação | comparações **e** trocas (dois contadores) |
| Busca binária | comparações |
| BFS / DFS | nós visitados **e** arestas percorridas |
| Dijkstra | operações de heap |
| DP | células preenchidas |

Dois contadores lado a lado (comparações vs. trocas) é o que faz a pessoa perceber que selection sort troca pouco e compara muito.

## 6. Níveis de narração (`say`)

O parâmetro `level` implementa o P4 (o andaime que morre).

| Nível | Quem vê | Estilo |
|---|---|---|
| `2` | iniciante, primeiras execuções | "Agora comparamos 5 com 2. Como 5 é maior, eles vão trocar de lugar." |
| `1` | intermediário | "5 > 2 → troca" |
| `0` | avançado | (nada) |

Escreva os três. É rápido, e é o que faz o produto não entediar o aluno avançado.

## 7. Erros comuns

| Erro | Consequência | Correção |
|---|---|---|
| Emitir `line` sem sincronizar com o código exibido | A ligação visual (P3) aponta para a linha errada — pior que não ter | Numere as linhas a partir do arquivo real exibido |
| Usar `Math.random()` dentro do `run` | Quebra o determinismo (VIS-02) e o snapshot testing | Receba a semente por parâmetro |
| Fazer trabalho fora de um `yield` | O passo não aparece na visualização | Todo trabalho observável passa por evento |
| Predição com resposta não decidível pela tela | A pessoa chuta, aprende nada e se irrita | Verifique: a informação necessária está visível **naquele frame**? |
| Invariante em notação matemática | Ninguém lê | Português simples |
| Esquecer `mark(..., 'ghost')` no descarte | A pessoa não vê a metade sumindo — que é a lição inteira da busca binária | Marque o que sai de escopo |

## 8. Fluxo de trabalho

1. Escreva o algoritmo **sem instrumentação**, funcionando, com testes.
2. Adicione `line`, `compare`, `swap`, `cost` — a visualização já roda.
3. Adicione `invariant` no laço externo.
4. Rode e assista. **Onde você mesmo hesitou é onde vai a predição.**
5. Adicione `say` nos três níveis.
6. Rode o snapshot test e comite o baseline.
7. Escreva o enunciado, os casos de teste e a licença do conteúdo.

Passo 4 é o mais importante e o mais pulado. Assista à própria visualização antes de publicar.

## 9. Medindo o custo

Toda PR de algoritmo novo registra no corpo: **tempo gasto** e **linhas de front tocadas**.

Se linhas de front > 0, abra uma issue no motor — significa que o vocabulário de eventos tem um buraco. Não resolva com código especial no front; isso é exatamente o que a arquitetura existe para evitar.
