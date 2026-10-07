# Banco de ideias — tudo que você pediu, nesta conversa

> Levantamento de **toda** a conversa, da primeira mensagem até hoje. Cada item
> tem o que você pediu, com as suas palavras quando elas eram específicas, e o
> estado real. Serve para você escolher o que vira spec do próximo módulo.
>
> Nada aqui é invenção minha: as **minhas** sugestões estão separadas no fim,
> marcadas como tal.

---

## 1. As ideias, por área

### 1.1 Aprender — ver a máquina executando

| # | O que você pediu | Estado |
|---|---|---|
| A1 | Visualizar **todas** as estruturas de dados | parcial — 9 algoritmos, 8 estruturas no classificador |
| A2 | Mostrar **recursividade** num LeetCode funcionando | **feito** — `push`/`pop` dão pilha, árvore de chamadas e retorno |
| A3 | Funcionar com C, C++, C# "para já ir construindo" | **feito** para visualização via emissores (C# e C); falta C++, Java, Python |
| A4 | Incorporar bibliotecas de terceiros | **feito** — d3-hierarchy, d3-force, acorn, CodeMirror, todas com ADR |
| A5 | Pesquisa científica e empírica por trás | **feito** — Ghiya & Hendren, Naps, Fagerholt & Lorentzon, meta-análise de gamificação |
| A6 | Cara própria, "sem ser cara de AI slop" | **feito** — LazyVim + tokyonight + pixel art autoral |
| A7 | "Não está ensinando bem a pessoa" | **em curso** — predição a cada 4 passos entrou; falta nível "mudar" |
| A8 | Quadradinhos em **pixel art** | **feito** — bisel com luz de cima-e-esquerda |
| A9 | **Código legível, em diversas linguagens** | **feito** (06/10) — fonte em 6 linguagens por algoritmo |
| A10 | Catálogo separado por páginas | **feito** — `#/aprender/<estrutura>/<algoritmo>` |
| A11 | Módulo 0: célula, variável, cópia vs. referência, frame de pilha | **falta** — o componente de memória existe, a lição não |

### 1.2 Desafios — estilo LeetCode

| # | O que você pediu | Estado |
|---|---|---|
| D1 | Só o enunciado; a pessoa coda | **feito** |
| D2 | **Cada problema numa página**, sem poluição | **feito** |
| D3 | Visualização **em tempo real** do que está sendo construído | **feito** — e foi onde estava o bug: a função nunca era chamada |
| D4 | **Mostrar a memória** | **feito** — variáveis, objetos, fichas de referência |
| D5 | **Mostrar a pilha de chamadas** | **feito** — árvore de chamadas com subproblema recalculado marcado |
| D6 | Inferir a estrutura **sem perguntar e sem tag** | **feito** — ADR-010 |
| D7 | "Construir um grafo sem a pessoa dizer que é um grafo" | **feito** — duas famílias: por referência e por adjacência |
| D8 | **Botão de rodar** (não rodar sozinho) | **feito** — `Ctrl+Enter`; análise segue ao vivo, veredito é explícito |
| D9 | **Autocomplete / IntelliSense** | **feito** — CodeMirror 6, tema próprio, 6 linguagens |
| D10 | **Compilador de verdade**: C#, C, C++, Java, Python, JS | **falta** — worktree com `apps/api` + Piston, não integrado |
| D11 | **Biblioteca maior** de desafios | **falta** — 8 hoje, meta 40 |
| D12 | Inferir **qual algoritmo**, não só a estrutura | **falta** — Sprint 3 |
| D13 | Mostrar desafios resolvidos **no perfil** | **falta** — worktree parcial |

### 1.3 Competir — PvP

| # | O que você pediu | Estado |
|---|---|---|
| C1 | Duelo rápido, maratona e **Trick Towers** | **refeito** — duelo e torres ficaram; rápida e maratona saíram (§3.1) |
| C2 | Eventos aleatórios no meio do desafio | catálogo existe e está testado, mas **não está ligado** ao motor novo |
| C3 | Botão de problema aleatório que soma pontos | **substituído** — um problema por partida, pontuado por caso |
| C4 | Sistema de ranks e mock de players | feito — Glicko-2, 20 bots, 4 admins |
| C5 | Bots funcionando como players em ranqueada | feito — agora com **progresso parcial** ao longo da partida, não um salto no fim |
| C6 | Competir **com programação**, não só quiz | **feito** — não existe outra frente |
| C7 | Piloto automático para demonstrar em sala | feito |
| C8 | **Tirar as perguntas rápidas** — só código | **feito** — os 19 quizzes foram apagados |
| C9 | "Oito minutos dá para resolver um código só" | **feito** — a duração virou **teto**: quem passa todos os casos encerra na hora, e o placar anda a cada caso durante o caminho |
| C10 | "Não está tendo competição real" | **em curso** — fatias A e B entregues; falta caça ao bug (C) e a estrutura do adversário (D) |

### 1.4 Identidade e progressão

| # | O que você pediu | Estado |
|---|---|---|
| I1 | Admins Brunohgc9, ReiDaSelva, ZhBiel, AlanTuring67 no topo | feito |
| I2 | Badges por conquista | feito — 10 medalhas em pixel |
| I3 | Perfil "como rede social" | feito (leitura) |
| I4 | Desafiar direto do perfil | feito |
| I5 | **Configurar o próprio perfil** | **falta** — worktree parcial |
| I6 | **Avatar montado com o que a pessoa ganha jogando** | **falta** — worktree parcial |
| I7 | **NFT para título único** | **falta** — projetar o registro assinável primeiro |

### 1.5 Plataforma e infraestrutura

| # | O que você pediu | Estado |
|---|---|---|
| P1 | Contador de acessos | feito |
| P2 | Conta sem e-mail e sem senha | feito — local |
| P3 | Deploy | **bloqueado** — `npx vercel login` pendente de você |
| P4 | Repositório no GitHub | feito — `Brunohgc9/trilho` |
| P5 | **Função de IA**, mesmo mockada | feito mockado; falta o Gemini real |
| P6 | Gemini identificando algoritmo/estrutura/recursão **só para exibir** | **falta** — ADR-014 planejada |
| P7 | Evoluir para **qualquer tecnologia**: Docker, SQL, .NET | arquitetura pronta (o trace é o contrato); falta emissor |
| P8 | Usar pelo VSCode com o OmniRoute | feito |

---

## 2. O que o teste em tela mostrou e precisa virar spec

Coisas que **você** apontou olhando o produto, que não são pedido de recurso mas
são defeito de produto:

1. **"A parte de aprender não está ensinando bem."** Diagnóstico: taxonomia de
   Naps. Assistir não ensina. A área estava no nível 2 de 6.
2. **"Está muito fora do padrão visual do restante."** O player nasceu antes do
   redesenho. Parcialmente corrigido (pixel art na célula); falta o resto.
3. **"Os desafios não mostram estrutura, memória nem pilha."** Era bug: a
   solução nunca era chamada. Corrigido.
4. **"As outras linguagens não funcionam."** Verdade. Sem juiz, só JavaScript.
5. **"Falta algo que brilhe os olhos."** Minha leitura: o produto **tem** um
   momento mágico — a hora em que ele diz *"isto é um DAG"* — e ele aparece como
   texto pequeno num canto.

---

## 3. As ideias que mudaram de forma depois de olhar os dados

### 3.1 A competição: o problema não é a duração

Você disse duas vezes que oito minutos para um problema não funciona. A leitura
fácil seria encurtar, e eu acho que está errada:

> **O problema não é o tempo — é que não acontece nada durante ele.** Oito
> minutos com um único evento de pontuação no fim não é partida, é prova com
> plateia.

Três correções, nenhuma delas mexendo na duração:

1. **Placar por caso de teste.** Cada caso que passa pontua na hora. Dez casos
   viram dez eventos de placar, e o adversário vê subir.
2. **Escada de micro-problemas** para o modo curto: cinco de 60–90s.
3. **Duelo de otimização:** recebe código correto e lento, ganha quem baixar a
   classe de complexidade. Juiz é a medição empírica de Big O da ADR-006.

### 3.2 Gamificação: o que a meta-análise diz

Ponto, medalha e ranking movem motivação **extrínseca**. O que move a
intrínseca é competência, autonomia e vínculo. Consequência direta para o seu
pedido de avatar e NFT:

> **Toda recompensa cosmética tem que ser legível como prova.** Quem olha o seu
> avatar precisa conseguir dizer o que você fez para ter aquilo. Peça comprada
> ou aleatória não serve; peça que só existe se você fez algo, serve.

### 3.3 A IA: por que eu mudei de posição

Recusei duas vezes e aceitei na terceira, porque o pedido mudou de forma. O
classificador determinístico responde **estrutura** e **recursão** em qualquer
linguagem com emissor. Ele **não** responde *"isto é uma busca em largura"*, e
não responde nada em C++, Java e Python. Esse buraco é trabalho de modelo.

Então a IA entra como **segunda camada**: no backend, lendo `GEMINI_API_KEY` do
ambiente, só nomeando e explicando, rotulada como opinião na tela, e o
determinístico vence quando os dois falam.

---

## 4. Ideias minhas, que você ainda não pediu

Separadas de propósito. Nenhuma está no plano; são sugestões.

**4.1 A estrutura do adversário ao lado da sua, durante a partida.**
Sem o código dele — o contrato proíbe, e continua proibido. Mas *"ele construiu
um hash map e você está com dois laços aninhados"* é uma classificação, não é
código. É tensão e é aula ao mesmo tempo, e ninguém copia sem construir o
classificador antes. **É a ideia mais forte deste documento.**

**4.2 O momento da descoberta vira um momento.**
A hora em que a tela diz *"isto é um DAG — um nó é apontado por 2 outros"* é o
produto inteiro em uma frase, e hoje passa despercebida. É onde vale gastar
animação.

**4.3 Antes e depois lado a lado.**
A mesma solução com e sem memoização, com o contador de **recalculados** caindo
a zero. A lição de memoização sem uma palavra de texto — e o número já é medido.

**4.4 Modo "explicar" — o nível 6 da taxonomia.**
O último nível de Naps é *apresentar*. A pessoa grava uma explicação de 30s
sobre a própria solução, com a estrutura dela na tela. Ensina quem grava e vira
conteúdo para quem assiste.

**4.5 Replay de partida.**
O trace da partida inteira já existe no formato NDJSON. Guardar e reproduzir é
quase de graça — e é o que faz as pessoas compartilharem.

**4.6 Trilhas com pré-requisito.**
Hoje o catálogo é uma lista. Uma trilha que só abre o próximo quando o anterior
foi resolvido transforma 40 problemas soltos num currículo.

**4.7 Um emissor para SQL.**
É o caminho mais curto para provar que a plataforma é "qualquer tecnologia":
um plano de execução de query **é** um DAG, e o classificador já saberia dizer
isso sem uma linha nova.

---

## 5. Para escrever a spec do próximo módulo

O formato está em `docs/specs/COMO-ESCREVER.md`. Minha recomendação de ordem,
por valor sobre esforço:

| Prioridade | Módulo | Por quê |
|---|---|---|
| 1 | **Juiz multilinguagem** | destrava D10 e metade das suas queixas; já tem worktree |
| 2 | **Competição só de código** | C8, C9, C10 — é o "não está tendo competição real" |
| 3 | **Inferência de algoritmo** | D12 + a camada de IA (P6); é o diferencial |
| 4 | **Identidade e progressão** | I5, I6, I7 — avatar, perfil, NFT |
| 5 | **Biblioteca 8 → 40** | D11; mecânico, bom para paralelizar |

A spec do **juiz** eu já escrevi: `docs/specs/SPEC-001-juiz-multilinguagem.md`.
