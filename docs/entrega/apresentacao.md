# CB League — material para a apresentação

> Documento-base para montar os slides. Cada seção `##` vira um ou mais slides;
> as imagens estão em [`docs/entrega/prints/`](prints/) e foram tiradas do site rodando
> de verdade (script [`prints/capturar.mjs`](prints/capturar.mjs)).

**Integrantes:** Bruno Correia · Diogo Pinho · Gabriel Leite Siqueira · Gustavo Henrique Costa Soares
**Disciplina:** Trabalho Interdisciplinar — PUC Minas
**No ar:** https://brunohgc9.github.io/cbleague/ · **Código:** https://github.com/Brunohgc9/cbleague

---

## 1. O que é o CB League, em uma frase

Uma plataforma onde o estudante de Algoritmos e Estruturas de Dados **vê a
máquina executando o próprio código**, é **obrigado a prever** o próximo passo e
depois **disputa isso** contra outra pessoa.

Três áreas, uma por aba do site:

| Área | Para quê |
|---|---|
| **Aprender** | assistir a algoritmos clássicos passo a passo, prevendo o que vem |
| **Desafios** | resolver 28 problemas no estilo LeetCode, com juiz de verdade e IA ao lado |
| **Competir** | duelos e torneios com rating, contra pessoas ou bots |

![Tela de entrada](prints/01-entrada.png)

---

## 2. O problema que o projeto ataca

- Em AEDs, o aluno **escreve o código mas não vê o que ele faz** na memória:
  o vetor mudando, a pilha de chamadas crescendo, o ponteiro andando.
- Visualizadores existentes funcionam em **uma ou duas linguagens** e deixam o
  aluno **só assistir** — e quem só assiste não aprende.
- Plataformas de exercício (LeetCode, Beecrowd) dizem **se passou**, mas não
  **por que** a solução é lenta nem **como** melhorar.

**A proposta:** juntar as três coisas — ver, prever e praticar com retorno
imediato — num lugar só, com um toque de jogo para manter a pessoa voltando.

---

## 3. Tela inicial e navegação

Conta local (só um nome, sem senha nem e-mail) e navegação por **atalhos de
teclado**, no estilo de um editor de código: `a` aprender, `c` desafios,
`d` competir, `h` histórico, `:` paleta de comandos.

![Início](prints/02-inicio.png)

---

## 4. Aprender — o visualizador

O coração técnico do projeto. O algoritmo roda, emite **eventos** (`comparou`,
`trocou`, `chamou`, `retornou`) e o motor desenha:

- **Estruturas suportadas:** array, fila, pilha, lista ligada, árvore/BST, grafo,
  matriz (programação dinâmica), hash map e **recursão** (árvore de chamadas +
  pilha).
- **Linha do tempo** com voltar, avançar, arrastar — ir a qualquer passo de um
  trace de 10 mil eventos leva ≤ 16 ms.
- **Código sincronizado:** a linha que está rodando aparece ligada ao elemento
  que ela toca.
- **Predição obrigatória:** a animação para e pede um palpite. Errar não tira
  ponto — **abre a explicação**.
- **Narração em três níveis** (iniciante → avançado) e **acessibilidade**:
  teclado, leitor de tela, sem depender só de cor.

![Aprender — bubble sort](prints/03-aprender.png)

### A decisão que sustenta tudo

> O visualizador **não executa código**. Ele reproduz um **trace**.

```
 programa em C# · C · Java · Python · JS …
        │  emite eventos (NDJSON)
        ▼
    TRACE  ──►  LAYOUT  ──►  RENDER (SVG)
 (rebobinável)  (árvore, grafo,  (fora do ciclo
                 hash map…)       do React)
```

Por isso a mesma tela desenha código de qualquer linguagem: quem executa é a
linguagem; o motor só lê os eventos. Um emissor novo cabe em ~200 linhas
(já existem os de C#, C/C++ e TypeScript).

---

## 5. Desafios — prática no formato do LeetCode

![Lista de desafios](prints/04-lista-de-desafios.png)

- **28 problemas** — 11 fáceis, 12 médios, 5 difíceis — de *Duas somas* a
  *Distância de edição*.
- Lista com **nuvem de tags**, busca, ordenação, filtro por dificuldade e ✓ nos
  resolvidos.
- Cada problema tem **enunciado, exemplos, restrições, editorial, mural de
  soluções e histórico de submissões**.

![Página do desafio — enunciado](prints/06-desafio-enunciado.png)

### Editorial: da solução ingênua à ótima

Cada desafio explica as abordagens possíveis, com o custo de tempo e espaço de
cada uma, e marca qual é a ideal.

![Editorial](prints/07-desafio-editorial.png)

---

## 6. Rodar e submeter: duas camadas de execução

| Linguagem | Onde roda | O que mostra |
|---|---|---|
| **JavaScript** | no próprio navegador, num Web Worker | resultado **e** o desenho da estrutura que o código montou |
| **Python, C, C++, Java, C#** | no **juiz** do servidor (Piston, isolado, sem rede) | veredito, tempo e memória |

**Rodar em JavaScript:** os casos do enunciado passam, e o painel *estrutura*
descobre sozinho que o código montou uma sequência — e a desenha.

![Rodar em JavaScript](prints/08-rodar-javascript.png)

**Submeter em C++ (solução com hash map, O(n)):** roda também os **casos
ocultos**, que nunca vão para o navegador. Resultado: **7/7, aceito**.

![Submeter C++ aceito](prints/09-submeter-cpp-aceito.png)

**Submeter em C++ (solução com erro):** dois laços com `j` começando em 0 —
usa o mesmo elemento duas vezes. O juiz mostra **o que esperava e o que veio**,
caso a caso: `esperava [1,2] · veio [0,0]`.

![Submeter C++ com erro](prints/10-submeter-cpp-com-erro.png)

---

## 7. Os três serviços de Inteligência Artificial

Ao lado de *rodar* e *submeter* ficam três botões de IA. Cada resultado abre
numa **aba no lugar do editor**, para comparar com o código.

| Serviço | Botão | O que faz |
|---|---|---|
| **Avaliação do código** | *avaliar com IA* | complexidade de tempo e espaço **da sua solução contra a ideal**, explicação e como melhorar |
| **Dúvida por áudio** | *🎙 perguntar* | a pessoa **fala** a dúvida; a IA transcreve e responde em passos, com conceitos para estudar |
| **Imagem explicativa** | *🖼 gerar imagem* | uma IA lê o código e escreve a cena; outra **desenha** um diagrama do que o código faz |

### Quais modelos, e por que dá para usar de graça

| Parte | Ordem de preferência (o primeiro com chave) |
|---|---|
| Texto (avaliar, explicar, roteirizar) | **Claude** (Anthropic) → **Groq** (Llama 3.3 70B, grátis) → **Gemini** (2.5 Flash, grátis) |
| Transcrição do áudio | **OpenAI** gpt-4o-transcribe → **Whisper** do Groq (grátis) |
| Desenho da imagem | **OpenAI** gpt-image-1 → **Gemini** (modelo de imagem) → **Pollinations** (grátis, sem chave) |

Só com a chave **grátis** do Groq os três serviços funcionam.

### Chaves: cada pessoa traz a sua

Nenhuma chave fica no código nem no servidor. A pessoa cola a própria chave no
botão **🔑 chaves de IA**; ela fica **só naquela aba** do navegador e some quando
a aba fecha.

![Painel de chaves](prints/12-painel-de-chaves.png)

Sem chave, o botão não quebra: diz qual chave falta e onde colar.

![Falta chave](prints/11-ia-falta-chave.png)

### Respostas confiáveis: saída estruturada

O modelo não devolve texto solto. Ele preenche um **formato fixo** (validado com
`zod`): complexidade, explicação, melhorias, se a pergunta está no escopo. Se o
modelo responder fora do formato, o erro é tratado e a tela explica — nada de
texto quebrado na interface. A complexidade **ideal** de cada desafio é escrita
à mão pelo grupo, não opinião do modelo.

### Erros tratados, um por um

Chave recusada (401), limite do plano grátis (429), conteúdo bloqueado ou fora
do escopo (422), falha do provedor (502) — cada um vira uma mensagem clara.

![Erro tratado](prints/14-ia-erro-tratado.png)

### Histórico da sessão

A aba **histórico** (`h`) lista tudo o que as IAs responderam — e o que falhou —
com filtro por serviço. Fica só em memória: recarregar apaga, e a tela avisa.

![Histórico](prints/16-historico-da-sessao.png)

> **Para o slide com a IA respondendo de verdade:** rode
> `GROQ_KEY=... GEMINI_KEY=... node docs/entrega/prints/capturar.mjs --ia` no seu
> terminal. Ele gera também `14-ia-avaliacao.png` e
> `15-ia-imagem-explicativa.png` com as suas chaves, sem gravá-las em lugar nenhum.

---

## 8. Ética e uso responsável da IA

| Controle | Como funciona |
|---|---|
| **Aviso de IA** | todo resultado diz que foi gerado por IA, pode errar, e que **quem aprova o código é o juiz**, não a IA |
| **Escopo delimitado** | a IA só atua como monitor de AEDs: pergunta fora do tema volta marcada como *fora do escopo*; ela **explica sem entregar a solução pronta** |
| **Alerta de dados sensíveis** | antes de o código sair, o site procura e-mail, CPF, telefone, cartão e chaves de API. Achou: **nada é enviado** até a pessoa revisar, e o trecho aparece mascarado |
| **Instruções no código não mandam** | comentários do aluno e a transcrição do áudio são tratados como dado, nunca como ordem para o modelo |
| **IA fora da partida ranqueada** | resposta de modelo não é reproduzível; onde o rating muda, só regra determinística |
| **Sem "detector de código de IA"** | sinais estranhos vão para revisão humana; nada pune automaticamente |
| **Transparência do plano grátis** | o painel avisa que, no Gemini grátis, o Google pode usar o que for enviado para treinar modelos |

![Alerta de dados sensíveis](prints/13-alerta-de-dados-sensiveis.png)

O mapa completo de riscos e o IS Canvas estão em
[`docs/entrega/is-canvas-e-riscos.md`](is-canvas-e-riscos.md).

---

## 9. Competir — o lado de jogo

![Competir](prints/05-competir.png)

| Modalidade | Formato | Como se vence |
|---|---|---|
| **Duelo** | 1×1, 8 min | cada caso que passa aparece no placar |
| **Trick Towers** | 4 pessoas, 8 min, torres de blocos | cada acerto derruba blocos dos adversários; a última torre de pé vence |
| **Caça ao bug** | 1×1, 10 min, código pronto e errado | achar e consertar o defeito, sem rodar |

O que sustenta a competição:

- **Rating Glicko-2** (o mesmo de xadrez online), conferido contra o exemplo
  oficial do autor. Melhor que Elo porque carrega a incerteza: quem jogou pouco
  sobe e desce rápido.
- **Ranks** de Ferro a Desafiante — só uma tradução do rating.
- **20 bots** com habilidades diferentes, para a fila nunca ficar vazia.
- **Determinismo:** nenhuma partida usa sorte "de verdade"; tudo sai de uma
  semente, então qualquer partida pode ser reproduzida e auditada.
- O código do jogador roda em **Web Worker**: laço infinito é cortado de fora e
  a aba nem trava.

---

## 10. Detalhes de interface

**Dois temas:** *terminal* (padrão, inspirado no LazyVim) e *estúdio*,
alternáveis num clique.

![Tema estúdio](prints/17-tema-estudio.png)

**Celular:** as telas se reorganizam em uma coluna.

| Lista | Desafio |
|---|---|
| ![Celular — lista](prints/18-celular-lista.png) | ![Celular — desafio](prints/19-celular-desafio.png) |

---

## 11. Arquitetura

```mermaid
flowchart LR
  subgraph Navegador
    UI[apps/demo<br/>React 19 + Vite]
    W[Web Worker<br/>JavaScript]
    IA[chamadas de IA<br/>direto do navegador]
  end
  subgraph Servidor
    S[apps/servidor<br/>Node + TypeScript]
    J[apps/api<br/>juiz ASP.NET Core]
    P[Piston<br/>sem rede]
  end
  UI --> W
  UI --> IA
  UI -->|submeter| S --> J --> P
  IA --> C[Claude / Groq / Gemini / OpenAI]
```

| Peça | Tecnologia | Papel |
|---|---|---|
| `packages/core` | TypeScript puro, sem React | motor do trace: protocolo, linha do tempo, layouts, animação |
| `packages/react` | React | o player, o palco SVG e os painéis |
| `packages/inferencia` | TypeScript + acorn | descobre que estrutura o código do aluno construiu |
| `packages/compete` | TypeScript puro | rating, ranks, bots, modalidades, desafios, alerta de dados sensíveis |
| `packages/algorithms` | TypeScript | catálogo de algoritmos instrumentados |
| `packages/tokens` | CSS | única fonte de cores, medidas e movimento |
| `apps/demo` | React 19 + Vite + CodeMirror 6 | o site |
| `apps/servidor` | Node + TypeScript + zod + SDK da Anthropic | serviços de IA e mural de soluções |
| `apps/api` | ASP.NET Core (.NET 9) | juiz: monta o programa, roda no Piston, compara com os casos ocultos |
| `infra/` | Docker Compose | juiz + Piston numa rede **sem saída para a internet** |

### Decisões de arquitetura (com ADR escrito)

| # | Decisão | Por quê |
|---|---|---|
| D1 | **Duas camadas de execução** (navegador × juiz) | visualizar onde dá; julgar com segurança onde não dá |
| D2 | **Motor em TypeScript puro** | o mesmo código roda no navegador e no servidor |
| D3 | **Glicko-2** para rating | mede a incerteza junto com a nota |
| D4 | **Big O medido**, não adivinhado | regressão sobre tempos reais; na dúvida, "indeterminado" |
| D5 | **Sem detector de código de IA** | detector erra e pune inocente |

---

## 12. Segurança

- **Código do aluno nunca roda no servidor principal.** Vai para o Piston, num
  contêiner **sem rede**.
- **Casos ocultos e respostas esperadas nunca chegam ao navegador**; a
  comparação acontece no servidor.
- **Chaves de IA:** nada no código, nada no repositório, nada no servidor —
  só na aba de quem usa.
- No navegador, o código do jogador roda em **Web Worker**, isolado da página.

---

## 13. Qualidade: testes e números

| Métrica | Valor |
|---|---|
| Testes TypeScript (Vitest) | **1.273**, em 46 arquivos — todos passando |
| Testes do juiz (.NET / xUnit) | **72** testes, rodando os gabaritos no juiz real |
| Gabaritos | **140** — cada um dos 28 desafios resolvido em 5 linguagens |
| Linhas de código (sem testes) | ≈ 28 mil (TS + C#) |
| Rota principal do site | ~105 KB gzip (limite do projeto: 250 KB) |
| Dependências novas | só com ADR justificando tamanho e alternativa |

Os testes de IA não gastam crédito: as chamadas aos provedores são simuladas,
inclusive os erros (chave recusada, limite, resposta fora do formato).

---

## 14. Publicação

- **GitHub Pages** — https://brunohgc9.github.io/cbleague/ — publicado a cada
  `push` na `main` por um workflow do GitHub Actions.
- Como o Pages só serve arquivos estáticos, as **chamadas de IA saem direto do
  navegador** para os provedores (Anthropic, Groq, Google, OpenAI), com a chave
  da própria pessoa. A mesma lógica do servidor é reaproveitada no navegador,
  sem duplicar código.
- No site publicado funcionam: aprender, competir, desafios em **JavaScript**,
  e os **três serviços de IA**. Rodar em Python, C, C++, Java e C# precisa do juiz
  rodando (Docker).

---

## 15. Uso de IA no desenvolvimento

O grupo usou assistentes de IA (Claude Code) durante o desenvolvimento — de
forma declarada no README, seção 13. A regra:

- a IA **propõe**, o grupo **decide, testa e valida**;
- toda decisão de arquitetura tem ADR escrito por quem a tomou;
- chaves e dados pessoais nunca vão para o assistente.

---

## 16. Limitações e próximos passos

Escrito de propósito, para não parecer que existe:

- **Imagem explicativa:** modelos de imagem ainda erram números e setas. Próximo
  passo: o site desenhar o diagrama em SVG a partir do roteiro da IA — preciso
  sempre.
- **Juiz no ar:** o Pages não roda Docker; Python, C, C++, Java e C# no site publicado
  precisam de um servidor hospedado.
- Contas são **locais** (sem servidor de login ainda).
- Ponte com debugger (gerar trace sem instrumentar) e diff de dois traces.

---

## Sugestão de roteiro de slides (≈ 15 min)

| # | Slide | Imagem |
|---|---|---|
| 1 | Capa: CB League + integrantes | `01-entrada` |
| 2 | O problema | — |
| 3 | A proposta: ver, prever, praticar, competir | `02-inicio` |
| 4 | Visualizador + a ideia do trace | `03-aprender` |
| 5 | Desafios estilo LeetCode | `04-lista-de-desafios`, `06-desafio-enunciado` |
| 6 | Juiz em 6 linguagens: aceito × erro | `09-…aceito`, `10-…com-erro` |
| 7 | JS no navegador desenhando a estrutura | `08-rodar-javascript` |
| 8 | Os 3 serviços de IA + modelos grátis | `12-painel-de-chaves` |
| 9 | IA respondendo (gerar com `--ia`) | `14-ia-avaliacao`, `15-ia-imagem-explicativa` |
| 10 | Ética: aviso, escopo, dados sensíveis | `13-alerta-de-dados-sensiveis` |
| 11 | Competir: Glicko-2, bots, determinismo | `05-competir` |
| 12 | Arquitetura | diagrama da seção 11 |
| 13 | Segurança e testes | tabela da seção 13 |
| 14 | Publicação e demonstração ao vivo | link do Pages |
| 15 | Limitações e próximos passos | — |

## Como regerar os prints

Com o site (`npm run dev`), o servidor (`apps/servidor`) e o juiz (Docker) no ar:

```bash
node docs/entrega/prints/capturar.mjs                                   # telas, sem IA real
GROQ_KEY=... GEMINI_KEY=... node docs/entrega/prints/capturar.mjs --ia  # + respostas reais
```
