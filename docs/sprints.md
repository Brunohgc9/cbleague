# CBLeague — as sprints

> Plataforma para aprender **qualquer tecnologia** vendo a máquina executar.
> Começa por algoritmos e estruturas de dados; Docker, SQL e .NET vêm depois, e
> a arquitetura precisa aguentar isso desde já.

---

## O diagnóstico, com o nome que a literatura dá

Existe uma taxonomia estabelecida para medir se uma visualização ensina:
**Naps et al. (2003), a "engagement taxonomy"**. Ela tem seis níveis, e o achado
central de vinte anos de estudos é duro:

> **Assistir não ensina.** O ganho de aprendizado vem do nível de engajamento,
> não da qualidade da animação. Uma animação feia com pergunta ensina mais que
> uma animação linda que a pessoa só assiste.

Onde o CBLeague está hoje:

| Nível | O que é | Estado |
|---|---|---|
| 1 · não ver | — | — |
| 2 · **ver** | assistir a animação | **a área "aprender" está aqui** |
| 3 · **responder** | responder pergunta durante | motor pronto, quase não usado |
| 4 · **mudar** | alterar a entrada e ver o efeito | existe só no vetor |
| 5 · **construir** | construir a própria estrutura | **os desafios estão aqui** |
| 6 · apresentar | explicar para alguém | não existe |

E aqui está a coisa mais estranha e mais importante do projeto:

**Nós acertamos o nível mais difícil e erramos o mais fácil.** A página de
desafios está no nível 5 — a pessoa constrói do zero e o sistema descobre o que
ela construiu. A área de aprender está no nível 2, assistindo. O buraco é o
meio: **responder** e **mudar**.

É por isso que "a parte de aprender não está ensinando bem". Não é o desenho —
é o nível de engajamento.

### O contrato do projeto já sabia disso

O `CLAUDE.md` diz, no princípio P1: *"Nenhuma animação roda mais de 4 passos sem
exigir uma ação do usuário."* Hoje ela roda 148 sem exigir nenhuma. A sprint 1 é
principalmente **cumprir uma regra que já está escrita.**

---

## O outro diagnóstico: gamificação

A meta-análise é consistente e desconfortável: **ponto, medalha e ranking movem
motivação extrínseca.** O que move a intrínseca é a Teoria da Autodeterminação —
**competência, autonomia e vínculo**. Formatos competitivos aparecem entre os
mais eficazes; narrativa elaborada, entre os menos.

Traduzindo para as decisões que você pediu:

| Ideia sua | Veredito | Por quê |
|---|---|---|
| Avatar montado com peças **conquistadas** | **forte** | competência (a peça prova o que você fez) + autonomia (você monta) |
| Avatar com peças compradas ou aleatórias | fraco | extrínseco puro, sem sinal de habilidade |
| Competição só de código | **forte** | competitivo funciona, e código é a competência real |
| Perguntas rápidas de múltipla escolha | **cortar** | mede reconhecimento, não competência |
| NFT para título único | **depois, e com cuidado** | o valor tem que vir do que ele **certifica**, não do token |

A regra que amarra: **toda recompensa cosmética tem que ser legível como prova.**
Quem olha o seu avatar tem que conseguir dizer o que você fez para ter aquilo.

---

## O problema visual da tela que você mandou

O player de algoritmo é o **último pedaço do produto que não passou pelo
redesenho**. Ele nasceu antes da casca LazyVim e antes do `@cbleague/pixel`.

Medido: 4 tamanhos de fonte em px solto e um vocabulário de forma que é de outro
produto — caixa arredondada com borda fina, chip com moldura, botão de transporte
com borda colorida. Não é feio; é **de outro sistema**. Ao lado da bufferline, do
which-key e dos sprites, lê como duas aplicações coladas.

---

## Sprint 1 — a área de aprender sobe de nível

**A sprint que mais muda o produto.** Não é redesenho: é subir da taxonomia.

1. **Predição obrigatória a cada 4 passos** — cumprir o P1. Errar não pune;
   errar **abre** a explicação. O motor já tem `predicao` e `responder`.
2. **Nível "mudar": a entrada é o controle principal.** Mexer no vetor, na
   árvore, no grafo — e a visualização refaz. Hoje só o vetor aceita.
3. **Refazer o player sobre `@cbleague/visual`** com o vocabulário de sprite: a
   célula do vetor vira peça, o ponteiro vira sprite, o estado vira cor
   semântica. Um só sistema visual.
4. **Catálogo em páginas de verdade** — `#/aprender/ordenacao/bubble-sort`.
   Hoje é uma árvore lateral com o palco do lado; vira rota por lição, com o
   `neo-tree` como índice.
5. **Módulo 0** — célula, variável, cópia vs. referência, frame de pilha. A
   vista de memória que já existe é o componente; falta a lição.

**Pronto quando:** nenhuma lição roda 5 passos sem pedir ação; toda estrutura
aceita entrada editada; zero componente do player fora de `@cbleague/visual`.

---

## Sprint 2 — a biblioteca de desafios

Hoje: **8 desafios**. Insuficiente para praticar e insuficiente para competir.

1. **Arnês de teste dos próprios desafios** — rodar a solução de referência de
   cada desafio contra os próprios casos, em CI. Hoje **isso não existe**, e um
   desafio com caso errado só aparece quando um aluno trava nele. *Este é o
   primeiro item a executar, e é rápido.*
2. **8 → 40 desafios**, cobrindo as oito estruturas que o classificador conhece,
   com progressão de dificuldade declarada.
3. **Trilhas** — sequência com pré-requisito, não uma lista solta.
4. **Cada desafio numa página** (feito) **com filtro por estrutura e tag** no
   índice.

**Pronto quando:** todo desafio passa nos próprios casos em CI; 40 desafios; cada
estrutura tem pelo menos três.

---

## Sprint 3 — inferir o **algoritmo**, não só a estrutura

Hoje o sistema responde *"você construiu um DAG"*. Você quer que ele responda
*"você fez uma busca em largura"*. É a evolução natural e é a peça mais valiosa
que falta.

E dá para fazer pelo mesmo princípio da ADR-010: **a assinatura está na execução,
não no código.**

| Algoritmo | Assinatura observável, sem ler nome nenhum |
|---|---|
| BFS | a ordem de visita é por camada; a coleção auxiliar sai pela frente |
| DFS | a ordem é por profundidade; a coleção sai pelo fim, ou a pilha de chamadas cresce |
| Busca binária | o intervalo cai pela metade a cada passo |
| Dois ponteiros | dois índices caminham em sentidos opostos, uma passada |
| Janela deslizante | dois índices no mesmo sentido, e a diferença varia |
| Ordenação por comparação | pares comparados e trocados; o padrão de troca separa as famílias |
| Programação dinâmica | uma tabela preenchida em ordem, cada célula lida depois |
| Backtracking | escolha, recursão, **desfazer** — a marca é o desfazer |
| Guloso | escolhe o extremo local a cada passo e nunca revisita |

Isso vira `@cbleague/inferencia/algoritmo.ts`, com a mesma disciplina: confiança
declarada, `indeterminado` quando a evidência é fraca.

**Pronto quando:** nove algoritmos reconhecidos a partir de código de aluno
escrito de três jeitos diferentes cada, com teste para os 27 casos.

---

## Sprint 4 — competição só de código

Sua avaliação está certa: **oito minutos para um desafio só não é uma partida**,
é uma prova curta. E o quiz mede reconhecimento, não competência.

**Cortar:** os 19 problemas de múltipla escolha e a frente "decisão rápida".

**Três formatos, todos de código:**

1. **Sprint (5 min)** — cinco micro-problemas em escada. Cada um vale mais que o
   anterior. Termina quem resolve mais, não quem resolve primeiro.
2. **Duelo de implementação (10 min)** — o mesmo problema para os dois. O placar
   é **caso de teste passado**, ao vivo: cada caso que passa é ponto, então o
   placar se move o tempo todo em vez de virar 0×0 até alguém submeter.
3. **Duelo de otimização (8 min)** — recebe código correto e lento; ganha quem
   baixar a classe de complexidade. O juiz é a **medição empírica de Big O** que
   a ADR-006 já exige. Ninguém mais tem isso.

**Trick Towers reformulado:** cada caso de teste que passa derruba um bloco da
torre adversária; cada submissão errada racha a sua. O sprite rachado já existe.

**Pronto quando:** nenhum modo tem pergunta de múltipla escolha; o placar se
move durante a partida, não só na submissão.

---

## Sprint 5 — identidade e progressão

1. **Avatar em peças** — cabelo, corpo, ferramenta, moldura, fundo. Tudo em
   pixel, tudo no `@cbleague/pixel`. **Cada peça é desbloqueada por um feito
   nomeado**, e o feito aparece ao passar o mouse. Peça sem história não entra.
2. **Títulos** — o texto ao lado do nome. Escassos de verdade: "primeiro a
   resolver X", "único a baixar Y para O(n)".
3. **NFT: projetar agora, implementar depois.** O que fazer nesta sprint é a
   abstração — um registro de conquista assinável, com id, feito, data e prova.
   Se a prova é boa, a corrente é um detalhe de armazenamento. Se a prova é
   fraca, o token não conserta.

---

## Sprint 6 — o que faz brilhar os olhos

Você disse que falta algo, e eu acho que sei o quê: **o produto tem um momento
mágico e ele passa despercebido.**

Quando a pessoa escreve um grafo do jeito dela e a tela responde *"isto é um
DAG — um nó é apontado por 2 outros"*, isso é o produto inteiro em uma frase. E
hoje aparece como um texto pequeno num canto.

1. **O momento da descoberta vira um momento.** A estrutura se monta na tela, o
   selo entra por último, com peso. É onde vale gastar animação.
2. **Antes e depois lado a lado** — a mesma solução com e sem memoização, com a
   contagem de recalculados caindo a zero.
3. **Juice honesto** — impacto ao passar um caso de teste, tremor ao falhar,
   bloco caindo com peso. Nunca em cima de informação.
4. **Um único campo de visão** (P3): a linha de código ativa ligada por traço ao
   nó que ela toca. Já funciona no player; falta na página de desafio.

---

## Ordem de execução

```
S2.1 arnês de teste dos desafios   ← primeiro: é rápido e destrava confiar no resto
S1   aprender sobe de nível         ← maior ganho de aprendizado
S3   inferência de algoritmo        ← maior ganho de diferencial
S2.2 biblioteca 8 → 40
S4   competição só de código
S5   identidade e progressão
S6   polimento de jogo
```

**Por que o arnês vem antes de tudo:** você disse que quer testar os desafios e
não sabe se funcionam. Ninguém deveria saber — não existe teste. Enquanto isso
não existir, cada desafio novo é uma aposta.

---

## O que a arquitetura já resolve para "qualquer tecnologia"

Vale registrar, porque não é óbvio e foi decidido cedo:

- O visualizador desenha **um trace**, não um algoritmo. Quem emitir os 21
  verbos aparece na tela — inclusive um `docker build` ou um plano de query.
- O classificador de forma lê **memória**, não sintaxe. Um plano de execução de
  SQL é um DAG, e ele já saberia dizer isso.
- `@cbleague/visual` desenha vértices e arestas sem saber o que é um grafo.

O caminho para SQL e Docker não passa por reescrever o motor. Passa por escrever
um emissor — que é o que a ADR-003 já previu.

---

## Fontes

- Naps et al., *Exploring the Role of Visualization and Engagement in Computer Science Education* — [dl.acm.org/doi/pdf/10.1145/782941.782998](https://dl.acm.org/doi/pdf/10.1145/782941.782998)
- Grissom, McNally & Naps, *Algorithm Visualization in CS Education: Comparing Levels of Student Engagement* — [dl.acm.org/doi/pdf/10.1145/774833.774846](https://dl.acm.org/doi/pdf/10.1145/774833.774846)
- Myller et al., *Extending the Engagement Taxonomy* — [cs.joensuu.fi/pages/int/pub/myller09.pdf](http://cs.joensuu.fi/pages/int/pub/myller09.pdf)
- *Gamification enhances student intrinsic motivation, perceptions of autonomy and relatedness, but minimal impact on competency* — [link.springer.com/article/10.1007/s11423-023-10337-7](https://link.springer.com/article/10.1007/s11423-023-10337-7)
- Zeng et al., *Exploring the impact of gamification on students' academic performance* (BJET, 2024) — [bera-journals.onlinelibrary.wiley.com/doi/full/10.1111/bjet.13471](https://bera-journals.onlinelibrary.wiley.com/doi/full/10.1111/bjet.13471)
