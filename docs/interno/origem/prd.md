# PRODUCT REQUIREMENTS DOCUMENT — CB LEAGUE

**Plataforma de aprendizado e competição em Algoritmos e Estruturas de Dados**

| | |
|---|---|
| **Versão** | 1.0 |
| **Data** | 18 de agosto de 2026 |
| **Status** | Baseline para aprovação — nenhuma linha de código escrita |
| **Autor** | Product Architect / Tech Lead |
| **Contexto** | Projeto acadêmico, grupo de faculdade, horizonte de 2 semestres (~32 semanas) |
| **Documentos antecedentes** | `blueprint-cb-league.md` (pesquisa pedagógica e motor de trace), `pesquisa-mvp-stack.md` (stack e infra), repositório `Gurizes` (idealização) |

---

## Nota de leitura — como este documento se relaciona com o que já existe

Este PRD **não recomeça do zero**. O Blueprint já resolveu duas coisas caras e resolveu bem: (a) o achado de que visualização passiva não ensina, e a consequente arquitetura pedagógica de predição obrigatória; (b) a arquitetura de motor baseado em trace, que é o que permite escalar para centenas de problemas. Este documento **assume ambos como verdade estabelecida** e faz o trabalho que faltava: transformar aquilo em requisitos rastreáveis, escopo defensável, e um plano que cabe em dois semestres com um grupo de faculdade.

Onde este PRD **diverge** do material anterior, a divergência está marcada com **[DECISÃO]** e justificada. São cinco divergências, e a mais importante é a §14.2.

---

## 1. VISÃO

> **Hoje existem dezenas de visualizadores de algoritmos e nenhum ensina. Existem dezenas de plataformas de exercícios e nenhuma mostra o que está acontecendo. O CB League é a plataforma onde você vê a máquina executando o seu código, é obrigado a prever o que vem a seguir, e depois disputa isso contra outra pessoa em tempo real.**

### 1.1 Formulação de visão em uma frase

Para **estudantes de Algoritmos e Estruturas de Dados** que **decoram implementações sem entender o mecanismo**, o CB League é uma **plataforma de aprendizado competitivo** que **transforma cada algoritmo em algo visível, manipulável e disputável**. Diferente de VisuAlgo (que só mostra) e do LeetCode (que só cobra), o CB League **acopla a visualização à obrigação de prever, e a previsão à disputa**.

### 1.2 A tese em três camadas

```
   ┌──────────────────────────────────────────────────────────────┐
   │ CAMADA 3 — COMPETIÇÃO                                        │
   │ A disputa dá urgência e recorrência ao que a camada 2 ensina │
   ├──────────────────────────────────────────────────────────────┤
   │ CAMADA 2 — PEDAGOGIA ATIVA                                   │
   │ Predição, invariante, custo visível, andaime que morre       │
   ├──────────────────────────────────────────────────────────────┤
   │ CAMADA 1 — MOTOR DE TRACE                                    │
   │ Um algoritmo instrumentado = 40 linhas = zero código de front│
   └──────────────────────────────────────────────────────────────┘
```

Cada camada só funciona se a de baixo estiver certa. Um jogo competitivo em cima de um visualizador ruim é um jogo ruim. Este é o motivo pelo qual o roadmap (§13) constrói de baixo para cima e **não** entrega o Trick Towers no primeiro semestre.

### 1.3 O que este produto explicitamente **não** é

- Não é um site de exercícios com um gráfico bonito no canto.
- Não é uma enciclopédia de algoritmos (VisuAlgo já é, e é boa nisso).
- Não é um clone de LeetCode com XP por cima.
- Não é um jogo que usa programação como tema decorativo. A qualidade do código **é** a mecânica.

---

## 2. OBJETIVOS

### 2.1 Objetivo de produto (o porquê)

Reduzir o número de estudantes que passam por AED sabendo escrever um `for` mas sem um modelo mental de execução — a *notional machine* ausente descrita no Blueprint §1.3. Esse é o problema real; o resto é embalagem.

### 2.2 OKRs do horizonte de 2 semestres

| # | Objetivo | Key Results (mensuráveis) |
|---|---|---|
| **O1** | Provar que o loop de predição ensina mais que assistir | KR1.1 — Estudo A/B com ≥30 participantes, grupo com predição obrigatória supera grupo passivo no pós-teste de 7 dias com d de Cohen ≥ 0,4<br>KR1.2 — ≥70% dos usuários ativos completam ≥1 trilha inteira |
| **O2** | Provar que o motor de trace escala | KR2.1 — Adicionar um algoritmo novo custa ≤ 3h de trabalho e **zero** linhas de front<br>KR2.2 — 25 algoritmos e ≥120 problemas no catálogo ao fim do 2º semestre |
| **O3** | Provar que a competição gera recorrência saudável | KR3.1 — D7 ≥ 30% e D30 ≥ 15% entre quem jogou ≥1 partida<br>KR3.2 — Mediana de ≥3 sessões/semana entre usuários ativos, **sem** que o streak seja o motivo declarado (medido em pesquisa) |
| **O4** | Entregar uma experiência de frontend indefensavelmente boa | KR4.1 — Lighthouse ≥ 90 em Performance e ≥ 95 em Acessibilidade nas 5 telas principais<br>KR4.2 — p95 de frame time ≤ 16,7ms durante animação de 200 elementos<br>KR4.3 — SUS (System Usability Scale) ≥ 78 com ≥20 respondentes |
| **O5** | Não ser derrubado por código malicioso | KR5.1 — Zero escapes de sandbox em pentest interno com 20 payloads conhecidos (fork bomb, exfiltração de rede, escrita em FS, consumo de memória)<br>KR5.2 — 100% das submissões com limite de CPU, memória, processos e rede aplicados |

### 2.3 Não-objetivos deste horizonte

Monetização, escala além de ~500 usuários simultâneos, app nativo, internacionalização, e integração com sistemas acadêmicos (LMS). Ver §11.

---

## 3. PERSONAS

Quatro personas. As duas primeiras são as que o MVP serve; a terceira é multiplicadora de adoção; a quarta é quem sustenta a camada competitiva.

### 3.1 Rafael, 19 — "o que trava em ponteiro" · **PERSONA PRIMÁRIA**

Segundo semestre de Ciência da Computação. Passou em Algoritmos I raspando. Consegue escrever um `for` que imprime números, mas quando o professor desenha uma lista ligada no quadro, ele copia o desenho sem entender por que a seta muda. Já assistiu a "8 vídeos de lista ligada no YouTube" e continua sem saber. Acha que é burro. **Não é: ele não tem notional machine.**

- **Comportamento:** estuda na véspera, no notebook, com o celular do lado. Abandona qualquer coisa que pareça leitura longa.
- **O que ele precisa:** ver uma célula de memória, ver um ponteiro apontar, ver a cópia acontecer. Antes de qualquer algoritmo.
- **Como o CB League ganha ele:** Módulo 0. Ele descobre em 15 minutos o que 8 vídeos não explicaram.
- **Como o CB League perde ele:** se a primeira tela pedir para ele escolher uma linguagem entre oito, ou se o primeiro exercício for um problema de LeetCode.

### 3.2 Júlia, 21 — "a que quer o estágio" · **PERSONA PRIMÁRIA**

Quarto semestre, boas notas, está aplicando para estágio. Faz LeetCode e sente que está decorando: resolve o problema, uma semana depois não lembra a abordagem. Sabe fazer BFS; não sabe **reconhecer** que aquele problema era BFS.

- **Comportamento:** disciplinada, 40-60 min/dia, mede o próprio progresso, compara-se com colegas.
- **O que ela precisa:** reconhecimento de padrão sob interferência. Revisão espaçada e intercalada.
- **Como o CB League ganha ela:** a fila de revisão FSRS sobre *padrões* e o "problema impostor" — o problema que parece two-pointers e é sliding window. Nenhum concorrente tem isso.
- **Como o CB League perde ela:** se o catálogo for pequeno demais, ou se a plataforma parecer infantil.

### 3.3 Prof. Mendes, 44 — "quem leva a turma inteira" · **PERSONA SECUNDÁRIA (multiplicador)**

Professor de AED. Perde 3 aulas por semestre desenhando rotação de AVL no quadro e sabe que metade da turma não acompanha. Não vai adotar nada que exija instalação, cadastro complicado ou plano pago.

- **O que ele precisa:** um link que ele projete na aula e que a turma abra depois. Idealmente, ver quem da turma travou onde.
- **Como o CB League ganha ele:** *replay compartilhável por URL* — ele manda o link de uma execução específica de rotação AVL, com predições nos pontos certos. Sem login para assistir.
- **Nota de escopo:** o painel de turma é **V2** (§10.3). O replay por URL é MVP, e é ele que traz a turma inteira.

### 3.4 Diego, 22 — "o competitivo" · **PERSONA SECUNDÁRIA**

Já faz Codeforces, tem rating, joga bem. Não precisa aprender o básico — precisa de motivo para voltar. É ele que dá vida ao ranking e que reclama alto quando a pontuação é injusta.

- **O que ele precisa:** um sistema de pontuação que ele consiga **auditar**. Se ele não entender por que perdeu pontos, ele vai embora e leva o barulho dele junto.
- **Como o CB League ganha ele:** Trick Towers e a mecânica de Big O como recurso de jogo. E a página "por que eu ganhei/perdi X pontos", que mostra a fórmula aplicada aos números dele.
- **Risco associado:** ele é o vetor primário de cheating. Ver §15 R-04.

---

## 4. JOBS TO BE DONE

Formato: *Quando \[situação], quero \[motivação], para \[resultado esperado].*

| ID | Job | Persona | Requisitos que atendem |
|---|---|---|---|
| **JTBD-01** | Quando eu leio um código com ponteiros e não consigo simular na cabeça, quero ver a memória de verdade acontecendo passo a passo, para parar de adivinhar e começar a raciocinar | Rafael | EDU-01..05, VIS-01..08 |
| **JTBD-02** | Quando eu escrevo minha própria implementação e ela dá errado, quero ver **onde** o comportamento divergiu do esperado, para consertar o meu raciocínio e não só o meu código | Rafael, Júlia | RF-23, VIS-10, EDU-09 |
| **JTBD-03** | Quando eu resolvo um problema, quero ter certeza de que vou reconhecê-lo daqui a um mês, para não estar decorando | Júlia | EDU-10..13, RF-30 |
| **JTBD-04** | Quando eu tenho 20 minutos livres, quero uma sessão pronta e calibrada para mim, para não gastar 10 dos 20 escolhendo o que estudar | Júlia, Rafael | RF-31, EDU-12 |
| **JTBD-05** | Quando eu preciso explicar rotação de AVL para 40 pessoas, quero um link que mostre isso melhor do que eu no quadro, para recuperar a aula | Prof. Mendes | RF-24, RF-25 |
| **JTBD-06** | Quando eu quero medir se estou ficando bom, quero disputar contra alguém do meu nível e ver o resultado imediatamente, para ter uma medida externa e não só a minha sensação | Diego, Júlia | RF-40..49, RT-01..10 |
| **JTBD-07** | Quando eu escrevo uma solução O(n log n) em vez de O(n²), quero que o sistema perceba e me recompense por isso, para que a eficiência valha alguma coisa além de nota | Diego | REG-10..14, RF-52 |
| **JTBD-08** | Quando eu perco uma partida, quero entender exatamente por quê, para saber o que treinar em vez de só me sentir mal | Diego | UX-14, RF-49 |

---

## 5. PROBLEMAS QUE O PRODUTO RESOLVE

Ordenados por gravidade. Cada um com a evidência que o sustenta.

### P1 — A notional machine ausente *(problema raiz)*

A maior parte do fracasso em AED não é falta de lógica: é não ter modelo mental de como a máquina executa. O estudante lê `i = i + 1` como uma equação matemática falsa em vez de uma instrução no tempo. **Nenhum visualizador do mercado ensina isso** — todos assumem que já está pronto. *(Blueprint §1.3)*

> **Solução:** Módulo 0, obrigatório, no mesmo vocabulário visual que todo o resto do produto usará.

### P2 — Visualização passiva não ensina *(problema de método)*

O meta-estudo de Hundhausen, Douglas & Stasko sobre 24 experimentos controlados: 42% não mostraram diferença nenhuma, 4% pioraram o aprendizado. Quando separados por atividade do aluno, os experimentos com construção de entrada, previsão ou programação chegaram a **71% de taxa de sucesso**. *(Blueprint §1.1)*

> **Solução:** o botão "play" nunca roda mais de ~4 passos sem exigir uma ação. Predição obrigatória nos pontos de decisão.

### P3 — Decoração em vez de reconhecimento *(problema de retenção)*

Quem estuda para entrevista resolve 300 problemas e trava no 301 porque nunca treinou *reconhecer* o padrão sob interferência. Prática em blocos ("20 problemas de árvore seguidos") gera sensação boa e retenção ruim. *(Blueprint §1.6)*

> **Solução:** FSRS aplicado a **padrões algorítmicos**, com intercalação forçada e problemas-impostores.

### P4 — Feedback de erro inútil

"Wrong Answer on test case 34" não ensina nada. O estudante não sabe qual passo do raciocínio dele estava errado. *(Blueprint §5.4)*

> **Solução:** diff de trace. O primeiro evento divergente entre a execução do aluno e a de referência **é** o bug, e ele é apontado no desenho, não numa mensagem.

### P5 — Abandono por falta de urgência

Ferramenta de estudo solo tem retenção terrível. O estudante sabe que deveria praticar e não pratica.

> **Solução:** a camada competitiva. Não como verniz de XP, mas como o motivo social de voltar amanhã.

### P6 — Gamificação que corrói a motivação

Quando streak/XP/ranking ficam mais salientes que a atividade, eles **substituem** a motivação intrínseca. A pessoa faz a lição mais fácil às 23h58 e não aprende nada. *(Blueprint §1.7)*

> **Solução:** recompensa **diegética** — o prêmio por acertar é a animação completar com peso e som. XP e liga em segundo plano. Streak não recuperável com tarefa trivial. Ver REG-20..24.

---

## 6. PROPOSTA DE VALOR

### 6.1 O buraco no mercado

```
                        VISUAL / INTERATIVO
                                │
   Bartosz Ciechanowski ●       │        ● Brilliant
   Nicky Case ●                 │
                                │   ╔═══════════════════╗
   ─────────────────────────────┼───╢    CB LEAGUE      ╟──────────
   Python Tutor ●               │   ╚═══════════════════╝
   USFCA ●                      │        ● LeetCode / NeetCode
   VisuAlgo ●                   │        ● Codeforces
                                │
                     RIGOR / PROGRESSÃO / COMPETIÇÃO
```

### 6.2 Declaração de valor por persona

| Persona | Alternativa atual | O que ela perde hoje | O que o CB League entrega |
|---|---|---|---|
| Rafael | YouTube + VisuAlgo | Assiste, acha que entendeu, não reproduz | É **obrigado** a prever antes de ver, e erra num lugar seguro |
| Júlia | LeetCode + NeetCode | Resolve e esquece; não reconhece o padrão | Revisão espaçada por padrão + problema-impostor |
| Prof. Mendes | Quadro branco + slides | 3 aulas por semestre desenhando AVL | Um link que a turma abre e manipula |
| Diego | Codeforces | Rating sim, mas nada visual e nenhum jogo | Big O como mecânica, torre, ranking auditável |

### 6.3 As quatro coisas que só o CB League tem

Ordenadas por distância competitiva:

1. **Revisão espaçada sobre padrões com intercalação forçada.** Ninguém tem. Resolve o problema real da Júlia.
2. **Diff de trace como feedback de erro.** Ninguém tem. Substitui "Wrong Answer" por "seu passo 14 divergiu aqui" apontado no desenho.
3. **Módulo 0 — a notional machine visualizada com o mesmo vocabulário do resto.** Só o Python Tutor chega perto, e sem pedagogia nenhuma em volta.
4. **Big O medido empiricamente e usado como mecânica de jogo.** Não existe.

### 6.4 O anti-valor: o que não vamos prometer

Não vamos prometer visualização passo a passo de código em Rust. Ver §14.2 — a decisão mais importante deste documento.

---

## 7. REQUISITOS FUNCIONAIS (RF)

### 7.0 Convenções de prioridade

| Marca | Significado | Release |
|---|---|---|
| **P0** | Sem isso não há produto. Entra no MVP. | R1 — fim do semestre 1 (sem. 14) |
| **P1** | Necessário para o produto ser publicamente utilizável. | R2 — sem. 15-26 |
| **P2** | Diferencial avançado, depende de base pronta. | R3 — sem. 27-32 |
| **P3** | Fora do horizonte de 2 semestres. Documentado, não construído. | Futuro |

Critérios de aceitação usam o formato **Dado / Quando / Então** quando o comportamento é observável, e formato de asserção mensurável quando é uma propriedade.

---

### 7.1 Conta, perfil e sessão

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-01** | Cadastro e login | Autenticação por e-mail/senha e OAuth (GitHub, Google). | P0 | — | Dado um e-mail não cadastrado, quando o usuário completa o cadastro, então recebe verificação e é levado ao onboarding, em ≤3 telas. |
| **RF-02** | Modo visitante | O usuário pode executar visualizações e um conjunto de exercícios sem conta. Progresso guardado localmente e migrável no cadastro. | P0 | RF-01 | Dado um visitante com 3 exercícios concluídos, quando ele cria conta, então os 3 aparecem no histórico. |
| **RF-03** | Onboarding com diagnóstico | Onboarding de ≤90s que pergunta objetivo (aprender / entrevista / competir) e aplica um diagnóstico curto de 5 questões que define o ponto de entrada na trilha. | P0 | RF-01 | ≥80% dos novos usuários concluem o onboarding sem abandonar (medido). O diagnóstico posiciona corretamente ≥70% dos casos em teste com 20 pessoas. |
| **RF-04** | Perfil público | Página com rank, rating, trilhas concluídas, domínio por assunto, conquistas e histórico recente. | P0 | RF-01 | Perfil acessível por URL pública. Usuário pode tornar privado. |
| **RF-05** | Configurações de acessibilidade e conforto | Redução de movimento, contraste alto, tamanho de fonte, som on/off, velocidade padrão da animação, daltonismo (paletas alternativas). | P0 | — | Todas as opções persistem entre sessões e respeitam `prefers-reduced-motion` e `prefers-color-scheme` como padrão inicial. |
| **RF-06** | Cosméticos de perfil | Molduras, títulos e cores desbloqueáveis por conquista. **Nunca compráveis.** | P2 | RF-04, RF-70 | Nenhum cosmético tem preço em moeda real ou virtual comprável. |

### 7.2 Aprendizado e trilhas

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-10** | Módulo 0 — A Máquina | Sequência obrigatória que constrói a notional machine: célula de memória, valor, variável, atribuição, cópia vs. referência, laço no tempo, frame de pilha. | P0 | VIS-01..08 | Dado um usuário novo, quando ele entra na primeira trilha, então o Módulo 0 aparece como pré-requisito não pulável. Pós-teste do Módulo 0 com ≥75% de acerto médio em 20 usuários. |
| **RF-11** | Trilhas por lente | O mesmo módulo apresentado sob 3 lentes: Iniciante (intuição), Faculdade (rigor e prova), Entrevista (reconhecimento de padrão). | P1 | RF-10 | Um módulo cadastrado uma vez gera as 3 lentes sem duplicação de conteúdo do trace. |
| **RF-12** | Fluxo PRIMM por lição | Toda lição segue Predict → Run → Investigate → Modify → Make. | P0 | RF-10, EDU-01 | Nenhuma lição publicável sem as 5 fases preenchidas — validado por lint de conteúdo no build. |
| **RF-13** | Progressão de módulo com pré-requisitos | Grafo de dependências entre módulos; módulo bloqueado exibe o que falta. | P0 | RF-10 | Módulo bloqueado nunca é acessível por URL direta. |
| **RF-14** | Completion problem fading | Sequência exemplo completo → um buraco → metade dos buracos → problema em branco. | P1 | RF-12 | Cada módulo tem ≥1 sequência de fading de 4 etapas. |
| **RF-15** | Andaime adaptativo | Todo apoio (narração, dica, destaque, predição guiada) tem nível 0/1/2 e decai automaticamente com acertos, sobe com 2 erros. | P1 | RF-12 | O usuário nunca configura o nível de andaime manualmente. Após 4 acertos sem dica, o nível cai em 1 automaticamente. |
| **RF-16** | Glossário vivo | Termo técnico na prosa é clicável e abre a mini-visualização do conceito, sem sair da tela. | P2 | VIS-01 | Abrir o glossário não perde o estado do exercício. |

### 7.3 Editor e execução

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-20** | Editor de código | CodeMirror 6 com syntax highlight, autocomplete, indentação, atalhos (Ctrl+Enter executar, Ctrl+S salvar rascunho), múltiplos cursores, busca. | P0 | — | Latência de digitação p95 ≤ 16ms em arquivo de 300 linhas. |
| **RF-21** | Execução visualizada (Tier V) | Execução de Python e JavaScript **no browser**, em Web Worker, instrumentada, produzindo trace visualizável passo a passo. | P0 | VIS-01..14 | Dado um código Python de ≤200 linhas, quando o usuário executa, então o primeiro frame visual aparece em ≤400ms sem bloquear a UI. |
| **RF-22** | Execução julgada (Tier J) | Submissão de C, C++, C#, Java, Go, Rust, Python e JavaScript ao juiz sandboxado server-side, com veredito, tempo e memória. | P0 | SEC-01..10 | 8 linguagens executáveis. p95 de tempo total de veredito ≤ 4s para submissão de até 1s de CPU. |
| **RF-23** | Execução com erro é execução | Código com erro lógico ou runtime produz trace parcial renderizado, com o ponto de falha marcado visualmente e explicado. | P0 | RF-21 | Dado um código que lança exceção no passo 12, quando executado, então os 11 passos anteriores são renderizados e o passo 12 é marcado com o erro e a linha. **Tela quebrada é bug.** |
| **RF-24** | Replay compartilhável por URL | Toda execução gera uma URL que reproduz o trace exato, sem login. | P0 | RF-21 | URL de replay carrega em ≤2s em 3G simulado e não requer conta. |
| **RF-25** | Modo apresentação | Visualização em tela cheia, tipografia ampliada, controles grandes — para projeção em sala. | P1 | RF-24 | Legível a 4m de distância em projetor 1024×768. |
| **RF-26** | Comparação lado a lado | Dois traces em paralelo com contadores de custo correndo (algoritmo A vs. B, ou entrada X vs. Y). | P1 | RF-21 | Sincronização por passo ou por tempo, à escolha do usuário. |
| **RF-27** | Entrada editável pelo usuário | O usuário desenha/edita o array, a árvore, o grafo de entrada antes de executar. | P0 | VIS-09 | Toda visualização tem entrada editável. Entrada inválida é rejeitada com mensagem específica, nunca com crash. |
| **RF-28** | Painel de complexidade | Exibe contadores de operações em barras, gráfico de escala medida, e a classe de Big O estimada com o nível de confiança. | P1 | REG-10..14 | A classe estimada vem acompanhada de "como medimos isto" clicável. |

### 7.4 Desafios e prática

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-30** | Catálogo de desafios | Lista filtrável por dificuldade, assunto, estrutura, algoritmo, padrão, linguagem suportada e status do usuário. | P0 | — | Filtro combinado responde em ≤200ms com 500 problemas no catálogo. |
| **RF-31** | Sessão diária adaptativa | Sessão pronta de 15/30/45 min montada pelo agendador, com intercalação forçada e ≥1 problema-impostor. | P1 | EDU-10..13 | Nunca dois problemas do mesmo padrão em sequência. Sessão de 30min contém 4-6 itens. |
| **RF-32** | Anatomia do desafio | Cada desafio tem enunciado, exemplos, casos de teste públicos e ocultos, dicas em camadas, solução de referência (liberada após resolver ou desistir), análise de complexidade e visualização. | P0 | RF-30 | Nenhum desafio publicável sem os 7 campos — validado no build. |
| **RF-33** | Dicas em camadas com custo | 3 níveis de dica; usar dica reduz a pontuação do desafio e é registrado. | P0 | RF-32 | O custo da dica é mostrado **antes** de abri-la. |
| **RF-34** | Histórico de submissões | Todas as submissões do usuário, com diff entre elas, veredito e métricas. | P1 | RF-22 | Usuário consegue reabrir e reexecutar qualquer submissão anterior. |
| **RF-35** | Modo prática livre | Sandbox sem enunciado, sem pontuação: escrever qualquer código e visualizar. | P0 | RF-21 | Acessível em ≤2 cliques do dashboard. |

### 7.5 Competição

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-40** | Matchmaking | Fila que pareia por rating (Glicko-2) com janela que alarga no tempo; fallback para bot/desafio solo após 60s. | P0 | RF-60 | p50 de espera ≤ 20s com 30 jogadores na fila. Nunca deixa o usuário na fila sem saída. |
| **RF-41** | Modo Speed Code (1v1) | Problema curto e direto, 5-10 min, vitória por correção → tempo → eficiência. | P0 | RF-22, RT-01..08 | Partida completa ponta a ponta com 2 jogadores reais em rede, incluindo empate e desistência. |
| **RF-42** | Modo LeetCode (1v1) | Problema complexo, 20-40 min, pontuação com peso em complexidade e penalidade por tentativa. | P1 | RF-41, REG-10..14 | Score final decomposto e auditável para ambos os jogadores. |
| **RF-43** | Modo Trick Towers (1v1 e 2-4 jogadores) | Torre construída por blocos ganhos com qualidade de código; ataques, habilidades e destruição em tempo real. | P2 | RF-42, RT-01..12 | Torre de ambos os lados sincronizada com divergência visual ≤1 bloco em qualquer momento observado. |
| **RF-44** | Sala privada | Criar sala com código de convite, escolher modo, problema e tempo. Não afeta rating. | P1 | RF-41 | Sala privada é explicitamente marcada como "sem rating" na UI. |
| **RF-45** | Espectador | Assistir a uma partida em andamento com atraso de 30s (anti-cheat). | P2 | RT-09 | Espectador nunca vê o código do jogador em tempo real. |
| **RF-46** | Estado ao vivo do adversário | Ver progresso do adversário em granularidade **não vazante**: testes passados, tentativas, tempo — nunca o código. | P0 | RT-04 | Nenhum payload enviado ao cliente contém o código-fonte do adversário durante a partida. |
| **RF-47** | Reconexão | Queda de conexão não perde a partida; o jogador reentra no estado autoritativo do servidor. | P0 | RT-06 | Dado um jogador desconectado por ≤60s, quando ele reconecta, então recupera código, cronômetro e placar corretos. |
| **RF-48** | Cronômetro autoritativo | O tempo é do servidor. O cliente apenas interpola. | P0 | RT-02 | Manipular o relógio do cliente não altera o resultado. Teste automatizado obrigatório. |
| **RF-49** | Tela de resultado auditável | Pós-partida mostra a fórmula de pontuação aplicada com os números reais de ambos, e a variação de rating explicada. | P0 | REG-10..16 | Todo termo da fórmula visível com seu valor. Zero pontos "misteriosos". |

### 7.6 Ranking e progressão

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-60** | Rating Glicko-2 | Rating, desvio (RD) e volatilidade por jogador, atualizados por partida. | P0 | REG-15..19 | Simulação com 1000 jogadores sintéticos converge e prediz resultado com acurácia ≥65% após 15 partidas. |
| **RF-61** | Ligas e divisões | Bronze → Prata → Ouro → Platina → Diamante → Mestre → Grão-Mestre, por faixa de rating com RD baixo. | P1 | RF-60 | Promoção/rebaixamento só ocorre com RD ≤ 100 (confiança suficiente). |
| **RF-62** | Temporadas | Ciclos de 8 semanas com soft reset de rating e recompensas cosméticas de fim de temporada. | P2 | RF-61 | Soft reset comprime em direção à média sem zerar o histórico. |
| **RF-63** | Leaderboards segmentados | Por instituição, por amigos, por assunto. O leaderboard **global** entra em R1 junto com RF-60. | P1 | RF-60 | Leaderboard por assunto usa desempenho no assunto, não rating global. |
| **RF-64** | XP e nível | XP por atividade de aprendizado (não por tempo online), com nível derivado. | P0 | REG-20 | XP por tempo de sessão é proibido. Teste: sessão de 2h sem concluir nada gera 0 XP. |
| **RF-65** | Sequência (streak) saudável | Streak baseada em **dias com aprendizado efetivo**, não em login. Congelamento limitado (2/mês), não comprável. | P1 | REG-21 | Streak não avança com atividade trivial. Teste: abrir e fechar uma lição não conta. |
| **RF-66** | Domínio por assunto | Barra de domínio por assunto derivada do estado FSRS, não da contagem de exercícios. | P1 | EDU-10 | Domínio **decai** com o tempo sem revisão, e a UI comunica isso sem culpar o usuário. |
| **RF-70** | Conquistas | Conquistas por marcos de aprendizado, de competição e de exploração. | P1 | RF-64 | Nenhuma conquista premia tempo de tela. |

### 7.7 Eventos dinâmicos

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-80** | Motor de eventos | Catálogo fechado de eventos com efeitos declarados, disparados por um seletor determinístico com semente derivada do match. | P2 | RT-10, REG-30..34 | Mesma semente + mesmo estado ⇒ mesma sequência de eventos. Reproduzível em teste. |
| **RF-81** | Desafio relâmpago | Micro-problema de 30-60s durante a partida, valendo bônus. | P2 | RF-80 | Ambos os jogadores recebem o mesmo desafio no mesmo instante de servidor. |
| **RF-82** | Auditoria de eventos | Log completo e consultável de todo evento disparado, com semente, gatilho e efeito. | P2 | RF-80 | Qualquer partida pode ser reproduzida evento a evento a partir do log. |

### 7.8 Conteúdo e administração

| ID | Título | Descrição | Prio | Dependências | Critérios de aceitação |
|---|---|---|---|---|---|
| **RF-90** | Autoria de algoritmo instrumentado | Um algoritmo novo é adicionado escrevendo uma definição instrumentada, sem tocar no front. | P0 | VIS-01..08 | **Métrica-chave do projeto:** adicionar um algoritmo custa ≤3h e 0 linhas de front. Medido e registrado a cada algoritmo. |
| **RF-91** | Pipeline de conteúdo | Problemas em arquivos versionados no repositório, validados por lint no CI. | P0 | RF-32 | PR com problema incompleto falha no CI. |
| **RF-92** | Painel administrativo | Moderação de submissões sinalizadas, gestão de catálogo, visualização de métricas. | P1 | — | Acesso restrito por papel. |
| **RF-93** | Painel de turma | Professor cria turma, convida por link, vê progresso agregado e pontos de travamento. | P2 | RF-92 | Dados individuais só visíveis com consentimento explícito do aluno (LGPD). |

---

## 8. REQUISITOS NÃO FUNCIONAIS (RNF)

| ID | Título | Descrição | Prio | Critérios de aceitação |
|---|---|---|---|---|
| **RNF-01** | Compatibilidade de navegador | Chrome/Edge, Firefox e Safari, duas últimas versões maiores. | P0 | Suite E2E verde nos 3 navegadores no CI. |
| **RNF-02** | Responsividade | Layout funcional de 360px a 2560px. Editor + visualizador colapsam em abas com transição preservando estado em <900px. | P0 | Nenhuma tela com scroll horizontal em 360px. Estado do trace preservado ao trocar de aba. |
| **RNF-03** | Acessibilidade WCAG 2.1 AA | Navegação completa por teclado, foco visível, contraste ≥4.5:1 em texto, ≥3:1 em elementos gráficos portadores de informação, ARIA em componentes customizados. | P0 | axe-core sem violações críticas ou sérias nas 5 telas principais. Auditoria manual com leitor de tela em 2 fluxos. |
| **RNF-04** | Informação nunca só por cor | Todo estado codificado por cor tem redundância em forma, ícone, texto ou padrão. | P0 | Teste com simulação de protanopia/deuteranopia/tritanopia: todos os estados distinguíveis. |
| **RNF-05** | Movimento respeitoso | `prefers-reduced-motion` desliga springs, shake e rastro, mantendo transições instantâneas com feedback de estado. | P0 | Com reduced-motion ativo, nenhuma animação excede 100ms nem tem overshoot. |
| **RNF-06** | Determinismo do trace | O mesmo código com a mesma entrada produz o mesmo trace, byte a byte. | P0 | Snapshot testing de 100% dos algoritmos do catálogo no CI. |
| **RNF-07** | Testabilidade | Núcleo do motor com cobertura ≥85%; regras de pontuação e rating com cobertura 100%. | P0 | Gate de cobertura no CI. |
| **RNF-08** | Observabilidade | Erros em produção com Sentry; eventos de produto com analytics; logs estruturados no backend. | P1 | Erro de front chega ao painel em ≤1min com stack e sessão. |
| **RNF-09** | Portabilidade do motor | `@cbleague/core` sem nenhuma dependência de framework de UI. | P0 | Teste que importa o core em ambiente Node puro, sem DOM, e roda um trace completo. |
| **RNF-10** | i18n-ready | Textos externalizados desde o início; **pt-BR é o único idioma entregue** no horizonte. | P1 | Nenhuma string literal de UI hardcoded em componente. |
| **RNF-11** | Disponibilidade | Alvo de 99% mensal para a plataforma; degradação graciosa se o juiz cair (aprendizado continua, competição pausa). | P1 | Com o juiz fora, o modo aprendizado Tier V continua 100% funcional. |
| **RNF-12** | Custo de infraestrutura | Custo mensal de infra ≤ US$ 30 no horizonte do projeto. | P0 | Relatório de custo mensal no repositório. |
| **RNF-13** | Documentação viva | ADRs para toda decisão arquitetural relevante; docs no repositório e atualizadas no mesmo PR da mudança. | P0 | PR que altera arquitetura sem ADR é bloqueado em revisão. |
| **RNF-14** | Privacidade e LGPD | Mínimo de PII, base legal declarada, exportação e exclusão de dados pelo usuário. | P1 | Usuário consegue exportar e excluir seus dados em ≤2 cliques a partir das configurações. |
| **RNF-15** | Licenciamento de conteúdo | Todo enunciado é próprio ou vem de dataset com licença explícita e compatível. | P0 | Planilha de proveniência com licença por problema, auditável. Zero enunciados copiados de LeetCode/Codeforces sem licença. |

---

## 9. REGRAS DE NEGÓCIO (REG)

### 9.1 Submissão e correção

| ID | Regra | Detalhamento |
|---|---|---|
| **REG-01** | Correção é binária e é porta de entrada | Uma submissão só pontua se passar **em todos** os casos de teste obrigatórios. Não existe pontuação parcial por teste em modo competitivo. |
| **REG-02** | Casos ocultos existem e são declarados | O usuário sabe quantos casos ocultos existem, nunca o conteúdo. |
| **REG-03** | Limite de submissões | Speed Code: ilimitado com penalidade crescente. LeetCode: ilimitado com penalidade fixa por tentativa. Trick Towers: janela por rodada. |
| **REG-04** | Timeout é falha, não erro do sistema | Execução acima do limite de tempo conta como tentativa falha e é comunicada como tal, com o limite explicitado. |
| **REG-05** | Empate | Se ambos resolvem no mesmo segundo de servidor com score idêntico, o desempate é: menos tentativas → menor consumo de memória → empate declarado. Empate declarado ajusta rating de ambos em direção à média esperada. |

### 9.2 Pontuação — a fórmula

**[DECISÃO]** A pontuação é uma função explícita, auditável e sem componente aleatório ou de IA.

```
SCORE = C × D × ( w_t·T + w_e·E + w_q·Q ) − P

onde:
  C  ∈ {0, 1}     correção — porta binária (REG-01)
  D  ∈ [1.0, 3.0] multiplicador de dificuldade do problema
  T  ∈ [0, 1]     score de tempo      = max(0, 1 − t_resolução / t_limite)
  E  ∈ [0, 1]     eficiência empírica = normalização do tempo/memória medidos
                                        contra a distribuição das submissões corretas
  Q  ∈ [0, 1]     qualidade assintótica = f(classe medida, classe ótima)  → REG-11
  P  ≥ 0          penalidades: tentativas erradas, dicas usadas, eventos
```

| ID | Regra | Detalhamento |
|---|---|---|
| **REG-10** | Pesos por modo | Speed Code: `w_t=0.60, w_e=0.15, w_q=0.25`. LeetCode: `w_t=0.25, w_e=0.20, w_q=0.55`. Trick Towers: `w_t=0.20, w_e=0.25, w_q=0.55`. Os pesos vivem em configuração versionada, nunca em código espalhado. |
| **REG-11** | Escala de Q | `Q = 1.0` se a classe medida ≡ classe ótima; `0.6` se está uma classe acima; `0.3` se duas acima; `0.0` se três ou mais. Classes consideradas, em ordem: `O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(n³) < O(2ⁿ)`. |
| **REG-12** | Como a classe é medida — **empiricamente, não por análise estática** | A submissão é executada contra baterias de tamanho `n, 2n, 4n, 8n, 16n`. Mede-se contagem de operações (Tier V) ou tempo de CPU (Tier J), toma-se a mediana de 3 execuções, ajusta-se regressão em escala log-log e classifica-se na classe mais próxima. Análise estática de Big O é indecidível no caso geral — não tentamos. |
| **REG-13** | Confiança da medição | Se o ajuste tem R² < 0,90 ou as medições divergem além de 20%, a classe é declarada **indeterminada**, `Q` recebe o valor neutro `0.5`, e a UI informa isso ao jogador. Nunca se atribui uma classe com baixa confiança. |
| **REG-14** | Big O nunca sozinho | `Q` jamais responde por mais de 55% do score. Solução assintoticamente ótima e absurdamente lenta na prática não vence solução boa nos dois eixos. |

### 9.3 Rating e ranking

**[DECISÃO]** Glicko-2. Justificativa completa em §14.5.

| ID | Regra | Detalhamento |
|---|---|---|
| **REG-15** | Rating inicial | `R = 1500`, `RD = 350`, `σ = 0.06`. |
| **REG-16** | Partidas de posicionamento | As 5 primeiras partidas não exibem rating numérico; exibem "calibrando". O RD alto já faz o ajuste ser grande — não é preciso um K-factor especial. |
| **REG-17** | Inatividade | RD cresce com o tempo sem jogar, conforme a fórmula padrão do Glicko-2, com teto em 350. Consequência desejada: quem some por causa de prova volta sem ser punido, mas com incerteza maior. |
| **REG-18** | Rating não é score | O score da partida (REG-10) determina **quem venceu e por quanta margem**; o Glicko-2 consome apenas o resultado (1 / 0.5 / 0) e a diferença de rating. Margem de vitória entra como resultado fracionário limitado a `[0.5, 1.0]` para o vencedor, evitando *rating farming*. |
| **REG-19** | Salas privadas e bots não afetam rating | Sem exceção. |

### 9.4 Gamificação e integridade motivacional

| ID | Regra | Detalhamento |
|---|---|---|
| **REG-20** | XP mede aprendizado, não presença | XP vem de: concluir lição, acertar predição sem dica, resolver desafio novo, revisão bem-sucedida no prazo, vencer partida. **Nunca** de tempo de sessão, login diário ou abrir telas. |
| **REG-21** | Streak exige trabalho real | Um dia só conta com ≥1 item de revisão concluído **ou** ≥1 desafio resolvido. Abrir a lição mais fácil não conta. Congelamento: 2 por mês, automático, não comprável, não acumulável. |
| **REG-22** | Recompensa diegética tem precedência | A recompensa primária de acertar é a resposta audiovisual da própria visualização. XP, moedas e badges aparecem em hierarquia visual secundária, sempre. Se um teste de usabilidade mostrar que o usuário olha o XP antes da animação, o design está errado. |
| **REG-23** | Sem mecânicas predatórias | Proibidos no produto: loot box, moeda comprável, energia/vidas que limitam estudo, streak recuperável com pagamento, notificação de culpa ("você decepcionou a coruja"), e dark patterns de saída. |
| **REG-24** | Dificuldade calibrada ao usuário | O sistema busca a faixa de ~70-85% de acerto esperado. Abaixo disso, alivia; acima, sobe. Frustração e tédio são ambos falhas de calibração. |

### 9.5 Integridade competitiva

| ID | Regra | Detalhamento |
|---|---|---|
| **REG-25** | Sinalização nunca pune sozinha | Nenhuma sanção automática. Detecção gera flag para revisão humana. Falso positivo que pune é pior que falso negativo que passa. |
| **REG-26** | Similaridade de código | Comparação de similaridade estilo MOSS/JPlag entre submissões da mesma partida e do mesmo problema. Similaridade acima do limiar sinaliza; não pune. |
| **REG-27** | **[DECISÃO — divergência do documento de idealização]** Não haverá classificador de "código escrito por IA" | Detectores de texto/código gerado por IA têm taxa de falso positivo alta e indefensável, e punir um estudante por engano é dano real. Em vez disso, usamos **sinais comportamentais**: colagem de bloco grande, tempo até a primeira execução incompatível com o tamanho do código, ausência de edição iterativa. Esses sinais **sinalizam para revisão** e alimentam a calibração de dificuldade — nunca a punição automática. |
| **REG-28** | Ambiente competitivo é declarado | Antes de entrar na fila, o usuário vê e aceita quais sinais são coletados durante a partida. Transparência é requisito, não cortesia. |

### 9.6 Eventos dinâmicos

| ID | Regra | Detalhamento |
|---|---|---|
| **REG-30** | Catálogo fechado | Eventos vivem em um catálogo versionado com efeito declarativo. Nada é inventado em tempo de execução. |
| **REG-31** | Determinismo por semente | A seleção usa PRNG com semente `hash(match_id, tick)`. Mesma semente ⇒ mesma sequência. Auditável e reproduzível. |
| **REG-32** | Orçamento de impacto | Nenhum evento pode alterar mais de 20% do score potencial da partida. A soma dos eventos de uma partida não pode exceder 35%. |
| **REG-33** | Simetria de oportunidade | Todo evento é oferecido a ambos os jogadores no mesmo instante de servidor, com o mesmo enunciado. A vantagem vem do desempenho, nunca do sorteio. |
| **REG-34** | IA não decide resultado | No horizonte deste projeto, o seletor de eventos é uma **política heurística determinística**, não um modelo. LLM pode, em V2, gerar *variações de enunciado* offline, revisadas antes de entrar no catálogo. LLM nunca pontua, nunca arbitra, nunca escolhe vencedor. |

---

## 10. ESCOPO

### 10.0 Uma conversa necessária sobre "entregar tudo"

A resposta ao briefing foi *"a prioridade é entregar a plataforma mais foda possível"*. Concordo com a ambição e este documento é dimensionado para ela — mas ambição vira produto por **ordem**, não por simultaneidade. Um grupo de faculdade em 32 semanas que tenta construir visualizador, editor, juiz de 8 linguagens, três modos competitivos, ranking, FSRS e eventos de IA **ao mesmo tempo** entrega oito coisas pela metade, e oito metades não é uma plataforma — é uma demo que trava na apresentação.

O escopo abaixo entrega **tudo isso**, ao longo dos dois semestres, em ordem de dependência técnica. A diferença entre este plano e "fazer tudo" é que aqui, em qualquer semana do projeto, existe uma versão funcionando de ponta a ponta que pode ser demonstrada. Nada fica pela metade em nenhum momento.

Onde eu recomendo firmemente cortar é em **profundidade de catálogo**, não em recursos: 25 algoritmos bem-feitos valem mais que 60 pela metade, e o motor de trace torna o catálogo a parte mais barata de crescer depois.

### 10.1 MVP — Release 1 · fim do semestre 1 (semana 14)

**Pergunta que o MVP responde:** *o loop de predição sobre visualização ensina mais do que assistir, e a competição faz a pessoa voltar?*

| Bloco | O que entra |
|---|---|
| **Motor** | `@cbleague/core` em TS puro: vocabulário de eventos, gravador de trace, timeline com rebobinar, layouts (grid, lista, árvore), renderer SVG, sistema de springs |
| **Pedagogia** | Eventos `predict`, `invariant`, `say`, `cost`. Fluxo PRIMM completo |
| **Conteúdo** | Módulo 0 (a máquina) + 1 trilha completa (**Arrays e Ordenação**) + 8 algoritmos + 30 desafios |
| **Editor** | CodeMirror 6, Tier V (Python + JS no browser, visualizados), Tier J (8 linguagens no juiz) |
| **Competição** | Speed Code 1v1 com matchmaking, cronômetro autoritativo, reconexão, resultado auditável |
| **Ranking** | Glicko-2 funcional, perfil, XP, leaderboard global |
| **Base** | Design system implementado, autenticação, acessibilidade AA, replay por URL |

### 10.2 V1 — Release 2 · semanas 15-26

Produto publicamente utilizável.

- Modo LeetCode 1v1 com pontuação por complexidade completa (REG-10..14)
- Trilhas 2, 3 e 4: **Listas & Pilhas/Filas**, **Árvores**, **Grafos** — total de ~20 algoritmos, ~100 desafios
- Trilhas por lente (Iniciante / Faculdade / Entrevista)
- FSRS sobre padrões + sessão diária adaptativa + problema-impostor
- Andaime adaptativo com fading automático
- Ligas, divisões, leaderboards segmentados, conquistas, streak saudável
- Salas privadas, modo apresentação, comparação lado a lado
- Painel administrativo, histórico de submissões, PostHog + Sentry em produção

### 10.3 V2 — Release 3 · semanas 27-32

Diferencial avançado e polimento.

- **Trick Towers** completo: torre, blocos, ataques, habilidades, sincronia em tempo real
- Motor de eventos dinâmicos com catálogo, determinismo por semente e auditoria
- Temporadas com soft reset
- Espectador com atraso
- Detecção de similaridade (MOSS/JPlag) e sinais comportamentais para revisão humana
- Painel de turma para professores
- Trilha 5: **Hash, Heap e DP** (~5 algoritmos, ~20 desafios)
- Polimento: som, microinterações, performance, cosméticos por conquista
- **Estudo de validação pedagógica A/B** (O1) — não é opcional

### 10.4 FUTURO — fora do horizonte de 2 semestres

Documentado para não ser reinventado, **não construído**:

- Visualização passo a passo de C/C++ (backend Valgrind) e Java (JDI) — §14.2, Tier V2
- Times, clãs, torneios com chaveamento
- Editor colaborativo / pair programming
- App mobile nativo
- Integração com LMS (Moodle, Canvas, Google Classroom)
- Marketplace de conteúdo criado por usuários
- Monetização de qualquer espécie
- Internacionalização além de pt-BR
- Modo offline / PWA com sincronização
- Geração de problemas por LLM
- Visualização de estruturas com >5.000 nós (exigiria pipeline WebGL dedicado)

---

## 11. CONTRAESCOPO

**O que explicitamente NÃO será construído neste horizonte**, com o motivo. Esta seção existe para ser citada quando alguém propuser adicionar algo no meio do semestre.

| # | Não faremos | Por quê |
|---|---|---|
| **CE-01** | **Visualização passo a passo para C, C++, C#, Java, Go e Rust** | Exige backend de instrumentação por linguagem (Valgrind para C/C++, JDI para Java, etc.). É um projeto inteiro por linguagem. As 8 linguagens são **julgadas**; 2 são **visualizadas**. Ver §14.2. |
| **CE-02** | Chat de texto livre entre jogadores | Moderação é um produto em si. Comunicação limitada a emotes pré-definidos. |
| **CE-03** | Sistema social completo (feed, seguir, comentários) | Não serve a nenhum JTBD. Amigos + leaderboard bastam. |
| **CE-04** | Monetização, assinatura, moeda, loja | Projeto acadêmico sem fins lucrativos, e REG-23 proíbe moeda comprável mesmo depois. |
| **CE-05** | Cobertura enciclopédica de algoritmos | 25 algoritmos excelentes > 60 medianos. VisuAlgo já perdeu essa disputa por escolher amplitude. |
| **CE-06** | Suporte a linguagens além das 8 definidas | Judge0 suporta 60+; adicionar é fácil e é justamente por isso que precisa de trava. Cada linguagem custa conteúdo, testes e templates. |
| **CE-07** | Classificador de "isto foi escrito por IA" | REG-27. Falso positivo pune injustamente um estudante real. Indefensável. |
| **CE-08** | IA generativa no caminho crítico da partida | Latência, custo, não-determinismo e impossibilidade de auditoria. REG-34. |
| **CE-09** | App mobile nativo | Web responsiva atende. Escrever código no celular não é caso de uso real. |
| **CE-10** | Torneios com chaveamento e premiação | Depende de base de jogadores que não existirá no horizonte. |
| **CE-11** | Editor colaborativo em tempo real | CRDT é um projeto próprio. Não serve a nenhum JTBD. |
| **CE-12** | Integração com LMS institucional | Cada LMS é uma integração. O link compartilhável cobre 90% do valor com 2% do custo. |
| **CE-13** | Escala além de ~500 concorrentes | Arquitetura preparada (interface de realtime abstraída), otimização não executada. |
| **CE-14** | Renderização WebGL de grafos gigantes | SVG cobre até ~500 nós. Acima disso é fora de escopo pedagógico — ninguém aprende BFS com 5.000 nós. |
| **CE-15** | Internacionalização | Código i18n-ready (RNF-10), mas só pt-BR entregue. |

---

## 12. MVP — DETALHAMENTO

### 12.1 A hipótese que o MVP testa

> **H1 (pedagógica):** estudantes que passam pelo Módulo 0 e resolvem uma trilha com predição obrigatória retêm mais, 7 dias depois, do que estudantes que assistem às mesmas animações passivamente.
>
> **H2 (de produto):** estudantes que jogam ao menos uma partida de Speed Code voltam mais vezes na semana seguinte do que os que só usam a trilha.

Se H1 falhar, o problema é o loop e não o desenho, e todo o resto do roadmap muda. É por isso que a trilha vem antes da torre.

### 12.2 Recorte de conteúdo do MVP

| Item | Quantidade | Detalhe |
|---|---|---|
| Módulo 0 | 6 lições | célula · variável · atribuição · cópia vs. referência · laço no tempo · frame de pilha |
| Trilha 1 — Arrays e Ordenação | 8 algoritmos | busca linear, busca binária, bubble, selection, insertion, merge, quick, two-pointers |
| Desafios | 30 | 12 guiados, 12 semi-guiados, 6 livres |
| Problemas de Speed Code | 20 | curtos, veredito em ≤2s, enunciados próprios |
| Estruturas visualizáveis | 3 | array, pilha de chamadas, ponteiro/cursor |

### 12.3 Definition of Done do MVP

Uma pessoa que nunca viu o produto consegue, sem ajuda:

1. criar conta, passar pelo onboarding e ser posicionada na trilha em ≤90s;
2. completar o Módulo 0 inteiro entendendo cópia vs. referência (verificado por pós-teste);
3. escrever uma implementação própria de busca binária em Python, executá-la **com um bug**, e ver onde o comportamento divergiu;
4. resolver 5 desafios com feedback visual e ganhar XP;
5. entrar na fila, ser pareada, disputar uma partida de Speed Code contra outra pessoa real, perder a conexão no meio, reconectar e terminar a partida;
6. ver na tela de resultado exatamente por que ganhou ou perdeu, termo a termo;
7. compartilhar o replay de uma execução por URL com alguém sem conta.

E, tecnicamente:

8. um algoritmo novo é adicionado em ≤3h sem tocar em nenhum arquivo de front (RF-90);
9. os 20 payloads maliciosos do checklist de segurança falham em escapar do sandbox (O5);
10. Lighthouse ≥90/95 e axe-core limpo nas 5 telas principais.

### 12.4 O que NÃO está no MVP e é tentador colocar

Trick Towers, eventos de IA, FSRS, ligas, temporadas, salas privadas, painel de turma, modo LeetCode, trilhas de árvores e grafos. Todos têm data marcada em §13. Nenhum entra antes.

---

## 13. ROADMAP — 32 SEMANAS

Cada fase tem uma **pergunta de saída**. Se a pergunta não for respondida, a fase não fecha, mesmo que o código esteja escrito.

### Semestre 1 — Fundação e MVP

| Fase | Semanas | Entregas | Pergunta de saída |
|---|---|---|---|
| **F0 — Fundação** | 1-2 | Monorepo, CI, ADR-000, ambiente de dev, esqueleto do design system, contrato de tipos do trace | O time inteiro roda o projeto localmente e o CI está verde? |
| **F1 — Design System** | 2-5 *(paralelo)* | Tokens, componentes base, biblioteca de movimento, biblioteca de som, **uma tela levada ao pixel final** | Um componente novo é montado sem inventar nenhum valor solto? |
| **F2 — Motor de trace** | 3-8 | `@cbleague/core`: eventos, gravador, timeline, layouts grid/lista/árvore, renderer SVG, springs. Prova com 3 algoritmos deliberadamente diferentes: bubble sort (array), inserção em BST (árvore com layout dinâmico), DFS (grafo) | Os 3 rodam no mesmo motor **sem gambiarra**? Se precisou de código especial para um deles, a arquitetura está errada. |
| **F3 — Camada pedagógica** | 7-10 | `predict`, `invariant`, `say`, `cost`; PRIMM completo; entrada editável; replay por URL | Uma lição inteira funciona ponta a ponta e uma pessoa de fora aprende com ela? |
| **F4 — Módulo 0** | 9-12 | As 6 lições da notional machine, com teste presencial em ≥8 pessoas reais | Alguém que não entendia cópia vs. referência passou a entender? |
| **F5 — Editor + execução** | 10-13 | CodeMirror 6, Tier V (Pyodide + QuickJS em Worker), Tier J (juiz sandboxado, 8 linguagens), diff de trace | Código errado gera visualização parcial útil em vez de tela quebrada? |
| **F6 — Speed Code** | 12-14 | Realtime, matchmaking, cronômetro autoritativo, reconexão, Glicko-2, resultado auditável | Duas pessoas em redes diferentes disputam uma partida inteira, uma cai no meio, e o resultado é correto e explicável? |
| **▶ R1 — MVP** | **14** | **Entrega do semestre 1** | |

### Semestre 2 — Produto

| Fase | Semanas | Entregas | Pergunta de saída |
|---|---|---|---|
| **F7 — Escala de conteúdo** | 15-20 | Trilhas 2-4 (listas, árvores, grafos), +12 algoritmos, +70 desafios, trilhas por lente | O custo por algoritmo caiu para ≤3h e está medido? |
| **F8 — Retenção** | 17-22 | FSRS sobre padrões, sessão diária, problema-impostor, andaime adaptativo com fading | A revisão traz a pessoa de volta sem que o streak seja o motivo? |
| **F9 — Modo LeetCode** | 20-24 | Modo completo, medição empírica de Big O (REG-12), painel de complexidade | Um jogador consegue auditar a própria pontuação e concordar com ela? |
| **F10 — Ranking e progressão** | 22-26 | Ligas, divisões, leaderboards segmentados, conquistas, streak, domínio por assunto | O ranking é explicável e resiste a tentativa de farm? |
| **▶ R2 — V1 público** | **26** | **Produto utilizável publicamente** | |
| **F11 — Trick Towers** | 25-30 | Torre, blocos, ataques, habilidades, sincronia autoritativa | A torre do adversário nunca diverge visualmente do estado do servidor? |
| **F12 — Eventos dinâmicos** | 29-31 | Catálogo, seletor determinístico, orçamento de impacto, auditoria, desafio relâmpago | A partida inteira pode ser reproduzida a partir do log de eventos? |
| **F13 — Validação e polimento** | 30-32 | Estudo A/B pedagógico (O1), som, microinterações, performance, acessibilidade final, documentação | H1 se confirmou? |
| **▶ R3 — V2** | **32** | **Entrega final** | |

### 13.1 Marcos de risco (datas em que se decide algo)

| Semana | Decisão forçada |
|---|---|
| **8** | Se os 3 algoritmos de prova do motor exigiram código especial, **parar e refazer a arquitetura de eventos**. Refazer na semana 8 custa 2 semanas; na semana 24 custa o projeto. |
| **13** | Se o juiz sandboxado não estiver seguro, **cortar linguagens Tier J para 3** (Python, C, Java) e entregar o MVP assim. Segurança não negocia com escopo. |
| **20** | Se o custo por algoritmo estiver acima de 6h, **congelar o catálogo** e investir em ferramenta de autoria. |
| **26** | Se R2 não estiver estável, **Trick Towers sai** e F11-F12 viram polimento. É o corte planejado, decidido com antecedência e sem drama. |

---

## 14. ARQUITETURA INICIAL

### 14.1 Visão em camadas

```
┌───────────────────────────────────────────────────────────────────────┐
│  CLIENTE — Next.js 15 · React 19 · TypeScript strict                  │
│  ┌─────────────┬──────────────┬───────────────┬────────────────────┐  │
│  │ Design      │ CodeMirror 6 │ @cbleague/    │ Camada de realtime │  │
│  │ System      │ (editor)     │ react         │ (interface própria)│  │
│  └─────────────┴──────────────┴───────┬───────┴─────────┬──────────┘  │
│                                        │                 │             │
│  ┌─────────────────────────────────────▼──────────────┐  │             │
│  │  @cbleague/core — TypeScript PURO, zero framework  │  │             │
│  │  eventos · trace · layout · timeline · springs     │  │             │
│  └─────────────────────────────┬──────────────────────┘  │             │
│                                 │                         │             │
│  ┌──────────────────────────────▼─────────────┐          │             │
│  │  Web Worker — Tier V                        │          │             │
│  │  Pyodide (Python) · QuickJS-wasm (JS/TS)   │          │             │
│  │  instrumentados → emitem trace              │          │             │
│  └─────────────────────────────────────────────┘          │             │
└────────────────────────────────────────────────────────────┼────────────┘
                          │ HTTPS/REST                        │ WebSocket
                          │                                   │ (SignalR)
┌─────────────────────────▼───────────────────────────────────▼──────────┐
│  BACKEND — ASP.NET Core (.NET 9)                                       │
│  ┌──────────┬───────────┬──────────────┬─────────────┬──────────────┐  │
│  │ Identity │ Catálogo  │ Progressão   │ Match       │ Rating       │  │
│  │ / Auth   │ conteúdo  │ + FSRS       │ Orchestrator│ Glicko-2     │  │
│  └──────────┴───────────┴──────────────┴──────┬──────┴──────────────┘  │
│  ┌──────────────────────────────────────┐     │  SignalR Hub          │
│  │ Submission Gateway (rate limit,      │     │  (+ Redis backplane   │
│  │ quota, fila, validação)              │     │   quando >1 instância)│
│  └──────────────────┬───────────────────┘     └───────────────────────┘
└─────────────────────┼──────────────────────────────────────────────────┘
                      │ fila (mensagens, nunca chamada direta do browser)
┌─────────────────────▼──────────────────────────────────────────────────┐
│  JUIZ — Tier J · host isolado, sem rede, container efêmero             │
│  Judge0 self-hosted (isolate/cgroups)                                  │
│  C · C++ · C# · Java · Go · Rust · Python · JavaScript                 │
└────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│  DADOS — PostgreSQL (usuários, progresso, submissões, partidas, FSRS)  │
│          Redis (backplane SignalR, cache de leaderboard, fila)         │
│          Object storage (traces grandes, replays)                      │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 14.2 **[DECISÃO 1 — a mais importante deste documento]** Duas camadas de execução

**O problema.** O briefing pede oito linguagens (Python, JS/TS, C, C++, C#, Java, Go, Rust) **e** visualização dinâmica do código do aluno enquanto ele executa. Essas duas exigências, tomadas juntas e literalmente, significam construir um instrumentador de execução para cada uma das oito linguagens. Para dimensionar: o Python Tutor levou anos e usa **Valgrind** para C/C++ e um backend próprio baseado em depuração para Java — e ainda assim tem limitações declaradas (`fopen()` não suportado, por exemplo). Isso é um projeto de pesquisa inteiro por linguagem, não uma feature.

**A decisão.** Separar execução em duas camadas com contratos diferentes:

| | **Tier V — Visualizado** | **Tier J — Julgado** |
|---|---|---|
| **Linguagens** | Python, JavaScript/TypeScript | C, C++, C#, Java, Go, Rust + as duas do Tier V |
| **Onde roda** | Browser, Web Worker (Pyodide / QuickJS-wasm) | Servidor, sandbox isolado (Judge0) |
| **O que devolve** | Trace de eventos semânticos completo | Veredito, tempo de CPU, memória, stdout |
| **Latência** | ~0 (sem rede) | 1-4s |
| **Custo marginal** | Zero | CPU do container |
| **Para que serve** | **Aprender.** Trilhas, Módulo 0, exercícios guiados, diff de trace, predição | **Competir e provar.** Desafios, partidas, ranking |

**Por que isso é a decisão certa e não uma desculpa:**

1. **Preserva 100% da tese pedagógica.** Aprendizado acontece em Python e JS — que são, não por acaso, as duas linguagens em que um iniciante deve estar quando está construindo a notional machine. Rafael não precisa de Rust; ele precisa entender ponteiro.
2. **Preserva 100% da ambição competitiva.** Diego compete em C++ ou Rust se quiser. O que a competição exige é veredito correto, tempo e memória — e isso o juiz entrega para as oito.
3. **Custo zero e latência zero onde importa mais.** A visualização, que é usada centenas de vezes por sessão, não custa infraestrutura nenhuma. O juiz, usado dezenas de vezes, custa e escala separadamente.
4. **Degradação graciosa.** Se o juiz cair, o produto inteiro de aprendizado continua funcionando (RNF-11). Se tudo dependesse do servidor, um container fora do ar mataria a plataforma.
5. **O caminho para o futuro está aberto e documentado.** Tier V2 (visualização de C/C++ via Valgrind, Java via JDI) é conhecido, viável e caro — está em §10.4, com a arquitetura preparada: o backend só precisa emitir eventos no mesmo vocabulário do `@cbleague/core`. O motor não muda.

**Como isso é comunicado ao usuário** — honestamente e sem letra miúda: o seletor de linguagem mostra um ícone de "olho" nas linguagens visualizáveis, com tooltip *"Python e JavaScript rodam no seu navegador e mostram a execução passo a passo. As demais rodam no juiz e devolvem veredito, tempo e memória."*

---

### 14.3 **[DECISÃO 2]** Backend em ASP.NET Core, motor em TypeScript puro

Confirmando a preferência do time por .NET, com um limite claro.

**O que vai para .NET:** identidade, catálogo, progressão, FSRS, orquestração de partidas, rating, gateway de submissão, painéis. Tudo que é regra de negócio, persistência e autoridade.

**O que **não** vai para .NET:** o motor de visualização. Ele permanece em TypeScript puro (`@cbleague/core`), pelas razões já estabelecidas no Blueprint §4 e que continuam válidas: WebAssembly não tem acesso direto ao DOM, e uma animação a 60fps com dezenas de elementos atravessando a ponte de interop do Blazor trava. Além disso, o motor é a peça com valor open-source do projeto, e o público dela está no npm.

**Consequência prática — contrato entre as duas linguagens.** O vocabulário de eventos do trace é definido uma vez em TypeScript e gerado para C# a partir do mesmo esquema (JSON Schema como fonte da verdade, geração no CI). Nunca escrito duas vezes à mão. **ADR-002.**

| Alternativa considerada | Por que não |
|---|---|
| Blazor WASM no front | Ponte de interop mata a animação; bundle em MB; ecossistema de visualização todo em JS. Blueprint §4. |
| Backend em Node/Fastify | Time prefere .NET e tem competência nele. Não há ganho técnico que justifique contrariar isso. |
| Supabase como backend | Ótimo para MVP rápido, mas conflita com a escolha do time e com a orquestração de partidas com estado, que quer um serviço autoritativo. Postgres continua sendo o banco. |

---

### 14.4 **[DECISÃO 3]** Tempo real com SignalR e servidor autoritativo

**Modelo:** o servidor é a única fonte de verdade. O cliente é uma projeção otimista com reconciliação.

```
   Cliente                        Servidor (Match Orchestrator)
      │                                    │
      │──── intent (submit, ação) ────────▶│
      │                                    │  valida, aplica, avança o tick
      │◀─── snapshot autoritativo ─────────│  (10 Hz de estado; eventos imediatos)
      │  reconcilia estado local           │
```

- **Cronômetro:** sempre do servidor (RF-48). O cliente interpola entre snapshots. Manipular o relógio local não muda nada.
- **Canal:** SignalR sobre WebSocket, com fallback automático. Redis backplane quando houver mais de uma instância — o backplane resolve fan-out, **não** consistência de estado; o estado da partida vive num único orquestrador por partida.
- **Isolamento de estado:** cada partida é uma entidade com estado próprio e afinidade a uma instância. Isso mantém a porta aberta para migrar para um modelo de ator (Orleans, ou Durable Objects) sem reescrever o produto.
- **Interface própria:** todo realtime passa por uma interface `IMatchTransport` no front e no back. Trocar SignalR por outra coisa deve custar uma implementação, não uma reescrita. **ADR-004.**
- **Anti-vazamento:** o snapshot enviado a um jogador **nunca** contém o código do adversário (RF-46). Filtragem por destinatário no servidor, com teste automatizado obrigatório.
- **Reconexão:** buffer de eventos por jogador com janela de 60s; ao reconectar, o cliente recebe o snapshot completo mais os eventos perdidos.

---

### 14.5 **[DECISÃO 4]** Ranking com Glicko-2

| Sistema | Incerteza | Inatividade | Times | Convergência | Complexidade | Veredito |
|---|---|---|---|---|---|---|
| **Elo** | não modela | trata mal | por média | 15-30 jogos | baixa | Transparente, mas ignora que o usuário some por 3 semanas na época de prova |
| **Glicko-2** | RD + volatilidade | **excelente** | por média | 15-30 jogos | média | **Escolhido** |
| **TrueSkill / TrueSkill2** | σ | parcial | **nativo** | 10-15 jogos | alta | Otimizado para times; o CB League é 1v1 no MVP e V1 |
| **Rating de performance (Codeforces)** | — | — | nativo N-way | rápida | média | Feito para contests com centenas de participantes simultâneos, não para 1v1 contínuo |

**Por que Glicko-2:**

1. **A base é estudantil e a atividade é sazonal.** Semana de prova = duas semanas sem ninguém. O RD que cresce com a inatividade é exatamente o mecanismo correto: quem volta é reavaliado rápido, sem ser punido nem premiado por ter sumido.
2. **Cold start.** Com poucos jogadores no início, `RD = 350` faz as primeiras partidas moverem muito o rating, e o sistema converge sem precisar de K-factor especial (REG-16).
3. **Trick Towers com 3-4 jogadores** é resolvível com decomposição em pares — não é o caso ideal do Glicko-2, mas é aceitável e é modo secundário. Se a experiência multi-jogador virar central, TrueSkill2 entra em reavaliação, e o ADR já registra isso como gatilho.
4. **É auditável.** Diego consegue ler a página "por que meu rating mudou" e verificar a conta. Com TrueSkill isso é bem mais difícil de explicar.

**ADR-005**, com gatilho de revisão explícito: *se ≥40% das partidas passarem a ser com 3+ jogadores, reavaliar TrueSkill2.*

---

### 14.6 **[DECISÃO 5]** Big O medido, não analisado

Análise estática de complexidade é indecidível no caso geral, e heurísticas de contagem de laços aninhados erram de forma humilhante (um `for` que roda 3 vezes vira O(n)). Um sistema que dá ou tira pontos com base numa heurística errada perde a confiança do Diego na primeira partida.

**Medição empírica por escalonamento** (REG-12) resolve isso com uma propriedade que a análise estática nunca terá: **quando não sabe, sabe que não sabe** (REG-13 — R² < 0,90 ⇒ classe indeterminada, `Q = 0.5` neutro, e a UI diz isso).

Detalhe de implementação por tier:
- **Tier V:** o instrumentador já emite eventos `cost` — a contagem de operações é exata e livre de ruído de máquina. Medição de altíssima qualidade.
- **Tier J:** mede-se tempo de CPU no sandbox, mediana de 3 execuções, com o container isolado de vizinhos ruidosos. Qualidade menor, e é por isso que REG-13 existe.

---

### 14.7 Estrutura de repositório

```
cb-league/
├── apps/
│   ├── web/                  Next.js — a aplicação
│   └── api/                  ASP.NET Core — solução .NET
├── packages/
│   ├── core/                 @cbleague/core — motor, TS puro, zero deps de UI
│   ├── react/                @cbleague/react — bindings finos
│   ├── design-system/        tokens, componentes, movimento, som
│   ├── algorithms/           algoritmos instrumentados (o catálogo)
│   └── schema/               JSON Schema do trace → gera tipos TS e C#
├── content/                  lições, desafios, casos de teste (versionados)
├── infra/                    docker-compose, juiz, deploy
└── docs/
    ├── architecture.md   requirements.md   scope.md
    ├── design-system.md  frontend-architecture.md
    ├── visualizer-architecture.md   realtime.md
    ├── security.md       roadmap.md
    └── adr/              ADR-000 … ADR-00N
```

### 14.8 ADRs previstos para o início

| ADR | Decisão | Status |
|---|---|---|
| ADR-000 | Monorepo, gerenciador de pacotes, convenções | a escrever |
| ADR-001 | Arquitetura de motor baseada em trace | **decidida** (Blueprint §5) |
| ADR-002 | .NET no back, TS puro no motor, esquema compartilhado | **decidida** (§14.3) |
| ADR-003 | Duas camadas de execução (Tier V / Tier J) | **decidida** (§14.2) |
| ADR-004 | SignalR + servidor autoritativo + interface de transporte | **decidida** (§14.4) |
| ADR-005 | Glicko-2 como sistema de rating | **decidida** (§14.5) |
| ADR-006 | Big O por medição empírica | **decidida** (§14.6) |
| ADR-007 | SVG como renderer primário, WebGL só se necessário | a escrever |
| ADR-008 | CodeMirror 6 em vez de Monaco | a escrever |

---

## 15. RISCOS

Escala: probabilidade e impacto de 1 (baixo) a 5 (crítico). **Prioridade = P × I.** Riscos com prioridade ≥15 têm dono nomeado e revisão quinzenal.

| ID | Risco | P | I | Prio | Mitigação | Gatilho de ação |
|---|---|:-:|:-:|:-:|---|---|
| **R-01** | **Construir algo lindo que não ensina.** Foi o que aconteceu com 54% dos sistemas do meta-estudo. | 4 | 5 | **20** | Predição obrigatória desde a primeira lição (P1 do Blueprint); teste presencial no Módulo 0 na semana 12; estudo A/B em F13 | Se no teste da semana 12 as pessoas não melhorarem, revisar o loop antes de escalar conteúdo |
| **R-02** | **Escape do sandbox / execução de código malicioso.** Fork bomb, exfiltração, mineração, escrita em FS. | 3 | 5 | **15** | Juiz em host isolado, sem rede, container efêmero, limites de CPU/memória/processos/tempo, rate limit por usuário, nunca exposto ao browser (§26) | Qualquer escape ⇒ desligar Tier J, produto de aprendizado continua (RNF-11) |
| **R-03** | **Complexidade do motor de visualização subestimada.** Um layout de árvore com rebalanceamento animado é difícil. | 4 | 4 | **16** | Prova com 3 algoritmos estruturalmente diferentes até a semana 8; marco de risco com decisão forçada (§13.1) | Se exigir código especial por algoritmo, refazer o vocabulário de eventos na semana 8 |
| **R-04** | **Cheating.** Segunda aba com LLM, conluio entre contas, código colado. | 5 | 3 | **15** | Similaridade MOSS/JPlag, sinais comportamentais, revisão humana, salas privadas sem rating, espectador com atraso. **Nunca sanção automática** (REG-25) | Se >5% das partidas forem sinalizadas, revisar o desenho da competição, não o detector |
| **R-05** | **Escopo maior que o time.** Oito linguagens, três modos, FSRS, eventos de IA. | 5 | 4 | **20** | Este documento. Contraescopo explícito (§11), cortes pré-decididos (§13.1), releases com data | Semana 26: se R2 não estiver estável, Trick Towers sai. Decidido agora, sem discussão depois |
| **R-06** | **Performance de frontend com muitos elementos animados.** | 3 | 4 | **12** | SVG até ~500 nós, orçamento de frame monitorado no CI, virtualização, WebGL só se medido como necessário | p95 de frame time > 16,7ms em cenário de referência ⇒ investigar antes de adicionar conteúdo |
| **R-07** | **Direito autoral de enunciados.** Copiar do LeetCode/Codeforces é infração. | 3 | 5 | **15** | Enunciados próprios + datasets com licença explícita; planilha de proveniência auditável (RNF-15) | Nenhum problema entra no catálogo sem campo de licença preenchido |
| **R-08** | **Realtime instável: latência, dessincronia, reconexão.** | 4 | 3 | **12** | Servidor autoritativo, snapshots, buffer de reconexão de 60s, testes com latência e perda de pacote injetadas | Divergência visual detectada ⇒ o cliente reconcilia pelo snapshot, sempre |
| **R-09** | **Gamificação corroer a motivação** (o problema do Duolingo). | 3 | 4 | **12** | REG-20..24; recompensa diegética; pesquisa qualitativa sobre *por que* a pessoa voltou | Se a pesquisa mostrar "voltei pelo streak" como razão dominante, reduzir a saliência do streak |
| **R-10** | **Base de jogadores insuficiente para matchmaking.** Ninguém na fila às 3h da manhã. | 4 | 3 | **12** | Fallback para desafio assíncrono contra o replay de outra pessoa; janela de rating que alarga; eventos de horário marcado | p50 de espera > 60s ⇒ ativar fallback por padrão |
| **R-11** | **Custo de infraestrutura estourar** com juiz e realtime. | 3 | 3 | 9 | Tier V tira a maior parte da carga do servidor; quota por usuário; limite de partidas simultâneas; monitorar antes de otimizar | Custo > US$30/mês ⇒ reduzir quota antes de reduzir qualidade |
| **R-12** | **Acessibilidade tratada como polimento final** e virar dívida impagável. | 4 | 3 | 12 | axe-core no CI desde a semana 2; RNF-03..05 como critério de aceitação de componente, não de release | Componente sem estado de foco e sem ARIA não passa em code review |
| **R-13** | **Rotatividade do time acadêmico** entre semestres. | 3 | 4 | 12 | Documentação viva (RNF-13), ADRs, onboarding de repositório testado, pareamento | Saída de membro ⇒ transferência documentada de área |
| **R-14** | **Medição de Big O ruidosa** gerar pontuação percebida como injusta. | 3 | 4 | 12 | Mediana de 3 execuções, R² mínimo, classe indeterminada com valor neutro (REG-13), página de auditoria | Reclamações sobre pontuação ⇒ endurecer o limiar de confiança, não afrouxar |
| **R-15** | **Módulo 0 ser chato.** É o mais importante e o mais fácil de errar: ensinar "o que é uma variável" pode virar aula. | 3 | 5 | **15** | Prototipagem própria, teste com pessoas reais na semana 12, cada lição com ≤4 passos sem interação | Se ≥30% abandonarem o Módulo 0, é redesenho, não ajuste |

---

## 16. MÉTRICAS

**Princípio:** a plataforma mede **aprendizado**, não engajamento. Toda métrica de engajamento vem acompanhada de uma métrica de guarda que detecta engajamento vazio.

### 16.1 Métricas de aprendizado (as que importam)

| ID | Métrica | Definição | Alvo |
|---|---|---|---|
| **M-A01** | Ganho pré/pós | Diferença de acerto entre pré-teste e pós-teste do módulo | ≥ +30 pontos percentuais |
| **M-A02** | **Retenção de 7 dias** | Acerto em item de revisão do mesmo padrão 7 dias depois | ≥ 70% |
| **M-A03** | Acurácia de predição | % de predições corretas na primeira tentativa, por módulo | Curva ascendente ao longo da trilha |
| **M-A04** | Transferência | Acerto em problema-impostor (parece padrão X, é Y) | ≥ 55% — é a métrica mais difícil e a mais valiosa |
| **M-A05** | Tempo até domínio | Sessões até um padrão atingir estabilidade FSRS | Tendência de queda ao longo do tempo |
| **M-A06** | Evolução de complexidade | % de submissões que melhoram de classe de Big O em nova tentativa | ≥ 25% |
| **M-A07** | Autonomia | % de desafios resolvidos sem dica, por nível de andaime | Crescente com o fading |

### 16.2 Métricas de produto

| ID | Métrica | Alvo |
|---|---|---|
| **M-P01** | Conclusão de onboarding | ≥ 80% |
| **M-P02** | Conclusão do Módulo 0 | ≥ 70% de quem começa |
| **M-P03** | Conclusão de trilha | ≥ 50% de quem começa a trilha |
| **M-P04** | D1 / D7 / D30 | ≥ 45% / ≥ 30% / ≥ 15% |
| **M-P05** | Sessões por semana (ativos) | mediana ≥ 3 |
| **M-P06** | Partidas por jogador ativo/semana | ≥ 2 |
| **M-P07** | Taxa de abandono de partida | ≤ 8% |
| **M-P08** | Replays compartilhados por usuário ativo | ≥ 0,5/mês (proxy de valor percebido) |
| **M-P09** | Tempo mediano por desafio, por dificuldade | dentro da faixa esperada ±30% |
| **M-P10** | Tentativas medianas até acerto | 2-4 (fora disso, calibração errada) |

### 16.3 Métricas de guarda *(detectam quando o produto está enganando a si mesmo)*

| ID | Guarda | O que denuncia | Limiar de alarme |
|---|---|---|---|
| **M-G01** | Engajamento sem aprendizado | Sessões sobem e M-A02 fica parada | Δ sessões > +20% com Δ retenção < +2% |
| **M-G02** | Streak vazio | % de dias de streak mantidos com o mínimo absoluto de esforço | > 30% |
| **M-G03** | Farming de dificuldade | % de sessões só com problemas abaixo do nível de domínio | > 25% |
| **M-G04** | Frustração | Abandono de desafio após ≥5 tentativas sem resolver | > 15% |
| **M-G05** | Percepção de injustiça | Aberturas da tela "por que perdi pontos" seguidas de saída da sessão | > 10% |
| **M-G06** | Fadiga do visualizador | % de usuários que passam a pular a animação | > 40% ⇒ a animação virou obstáculo |

### 16.4 Métricas técnicas

| ID | Métrica | Alvo |
|---|---|---|
| **M-T01** | LCP / INP nas 5 telas principais | ≤ 2,5s / ≤ 200ms |
| **M-T02** | p95 de frame time durante animação de 200 elementos | ≤ 16,7ms |
| **M-T03** | Tempo até o primeiro frame do trace (Tier V) | ≤ 400ms |
| **M-T04** | p95 de veredito (Tier J) | ≤ 4s |
| **M-T05** | p95 de latência de evento de partida | ≤ 150ms |
| **M-T06** | Taxa de reconexão bem-sucedida | ≥ 98% |
| **M-T07** | **Custo por algoritmo adicionado** | ≤ 3h — a métrica que valida a arquitetura inteira |
| **M-T08** | Violações críticas de acessibilidade no CI | 0 |

---

## 17. FLUXOS PRINCIPAIS

### 17.1 Jornada completa (feliz)

```
  Descoberta (link de replay compartilhado, sem conta)
      │
      ▼
  Experimenta a visualização · faz 1 predição · acerta
      │
      ▼
  Cadastro (3 telas) → Onboarding (objetivo + diagnóstico de 5 questões, ≤90s)
      │
      ▼
  ┌─────────────────── MÓDULO 0 · A MÁQUINA ────────────────────┐
  │  célula → variável → atribuição → cópia vs. referência →     │
  │  laço no tempo → frame de pilha                              │
  │  (predição obrigatória a cada ~4 passos)                     │
  └──────────────────────────┬───────────────────────────────────┘
                             ▼
  TRILHA 1 · loop PRIMM por lição
      Predict → Run → Investigate → Modify → Make
                             │
                             ▼
  Escreve implementação própria → executa → **tem um bug**
      │
      ▼
  Diff de trace aponta o passo divergente NO DESENHO → corrige → XP
      │
      ▼
  Desafios (guiado → semi-guiado → livre) → domínio do assunto sobe
      │
      ▼
  Convite contextual: "você domina busca binária. Quer testar contra alguém?"
      │
      ▼
  Fila → pareamento → SPEED CODE → resolve → vitória
      │
      ▼
  Tela de resultado auditável (fórmula com os números reais) → rating sobe
      │
      ▼
  Dia seguinte: sessão de revisão montada pelo FSRS, com problema-impostor
      │
      ▼
  Liga sobe · conquista · nova trilha desbloqueada
```

### 17.2 Fluxos de exceção *(estes é que definem a qualidade percebida)*

| Fluxo | Comportamento exigido |
|---|---|
| **Primeiro acesso sem conta** | Visualização e 3 exercícios funcionam. O convite ao cadastro aparece **depois** do primeiro sucesso, nunca antes. |
| **Código com erro de sintaxe** | Editor marca a linha antes de executar. Nenhuma requisição é feita. Mensagem em português, apontando a linha e o que se esperava. |
| **Código com erro lógico** | Executa. Trace parcial renderizado. Ponto de divergência marcado. Pergunta socrática: *"no passo 12 você esperava que `j` fosse 4. Ele é 5. Onde ele mudou?"* Nunca "Wrong Answer". |
| **Código com loop infinito** | Detecção por orçamento de passos (Tier V) ou timeout (Tier J). Mostra os primeiros N passos + *"seu código passou de 100.000 passos — provavelmente há um laço que não termina. Veja o padrão que se repete:"* com o ciclo destacado. |
| **Código que estoura memória** | Mesmo tratamento: trace parcial + explicação + o ponto onde a alocação cresceu. |
| **Abandono no meio da lição** | Estado salvo automaticamente. Ao voltar: *"você parou aqui"* com opção de continuar ou recomeçar. Nunca perde código escrito. |
| **Queda de conexão fora de partida** | Modo degradado: Tier V continua funcionando 100% (roda no browser). Banner discreto de "sem conexão", fila de sincronização ao voltar. |
| **Queda de conexão durante partida** | Cronômetro do servidor continua correndo (regra declarada antes da partida). Reconexão em ≤60s recupera tudo. Acima de 60s: derrota por abandono, com o adversário informado. |
| **Adversário desconecta** | O jogador é informado imediatamente e recebe a opção de encerrar com vitória ou aguardar 60s. Rating ajustado normalmente. |
| **Empate** | REG-05. Tela de empate com o desempate explicado. |
| **Derrota** | Tela sem linguagem de culpa. Foco no que foi aprendido: onde a solução divergiu, qual foi a diferença de complexidade, qual padrão treinar. Botão "revanche" e botão "estudar isto". |
| **Ninguém na fila** | Após 60s: oferece disputa assíncrona contra o replay de outra pessoa, com o tempo dela como alvo. Nunca deixa o usuário esperando indefinidamente. |
| **Juiz indisponível** | Competição pausada com aviso honesto. Aprendizado Tier V intacto. Nada de tela branca. |
| **Servidor indisponível** | Página de status própria, com o que ainda funciona e o que não funciona. |
| **Usuário travado** (≥5 tentativas falhas) | O sistema oferece — sem ser pedido — voltar à visualização daquele conceito. Frustração é falha de calibração (REG-24), não do usuário. |

---

## 18. UX — PRINCÍPIOS E REQUISITOS

### 18.1 Os quatro princípios não-negociáveis *(herdados do Blueprint §3)*

| | Princípio | Consequência verificável |
|---|---|---|
| **P1** | **Nunca deixe a pessoa só assistir** | Nenhuma animação roda >4 passos sem exigir ação. Erro não pune — erro **abre** a explicação. |
| **P2** | **Ensine a máquina antes do algoritmo** | Módulo 0 não é pulável. Mesmo vocabulário visual em todo o produto. |
| **P3** | **Um único campo de visão** | A linha de código ativa se **liga por um traço** ao elemento que está tocando. Não é destaque lateral. |
| **P4** | **O andaime tem que morrer** | Todo apoio tem contador e some sozinho. O usuário nunca configura isso. |

### 18.2 Requisitos de UX

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **UX-01** | Predição bloqueante | P0 | A predição toma o rodapé inteiro e desabilita os controles de reprodução até ser respondida. |
| **UX-02** | Erro de predição é oportunidade | P0 | Errar abre a explicação do porquê, com a animação do passo em câmera lenta. Zero linguagem de punição. |
| **UX-03** | Ligação física código↔estado | P0 | Traço desenhado entre a linha ativa e os elementos referenciados, atualizado a cada passo. |
| **UX-04** | Invariante sempre visível | P0 | Frase do invariante em tipografia serifada, posição fixa, atualizada por evento. |
| **UX-05** | Custo como forma, não número | P1 | Contadores de operação renderizados como barras que crescem; o número é secundário. |
| **UX-06** | Controle total da linha do tempo | P0 | Passo a passo, rebobinar, velocidade, e **arrastar** a timeline. Teclado: setas, espaço, Home/End. |
| **UX-07** | Três estados sempre distinguíveis | P0 | *Código atual*, *estado visual possível* e *estado esperado* têm tratamento visual distinto e legenda permanente. |
| **UX-08** | Feedback em ≤100ms | P0 | Toda ação do usuário produz resposta visual em ≤100ms, mesmo que o resultado demore. |
| **UX-09** | Movimento com peso | P1 | Springs com antecipação, impacto e assentamento (~280ms por passo). Nunca `ease-in-out` de 200ms. |
| **UX-10** | Som funcional, não decorativo | P2 | A altura da nota em `compare` codifica qual valor é maior (sonificação real). Desligável, off por padrão na primeira sessão. |
| **UX-11** | Densidade sem entulho | P0 | Cada elemento na tela tem função declarada. Revisão de design rejeita elemento decorativo. |
| **UX-12** | Onboarding ≤90s | P0 | Do cadastro à primeira predição respondida em ≤90 segundos. |
| **UX-13** | Convite à competição é contextual | P1 | Só aparece após domínio demonstrado no assunto. Nunca como pop-up genérico. |
| **UX-14** | Derrota sem humilhação | P0 | Tela de derrota foca no aprendizado e em ação seguinte. Zero linguagem de culpa em qualquer texto do produto. |
| **UX-15** | Colapso responsivo com estado preservado | P0 | Em <900px, editor e visualizador viram abas; trocar de aba não perde posição na timeline nem código. |
| **UX-16** | Toda espera é explicada | P0 | Nenhum spinner sem rótulo. "Compilando", "na fila (3º)", "executando 12/20 casos". |

### 18.3 Direção visual — "Arcade de Precisão" *(estabelecida no Blueprint §6)*

A direção está definida e é a base do `design-system.md` a ser produzido na Fase 4. Resumo operacional do que ela proíbe e do que ela exige:

**Proibido** — gradientes de marca, glassmorphism, Inter/Geist como display, ícone de sparkle, orbes desfocados, sombras difusas, o preset escuro de shadcn, animação de 200ms com ease-in-out. Esses são os marcadores concretos de "tela genérica de IA".

**Exigido** — superfícies chapadas; nove cores com significado semântico fixo e nunca decorativo (âmbar = comparando, sempre, nos 200 problemas); cantos de 4px; borda sólida de 2px na cor do estado; sombra de offset sólido sem blur; grade rígida de 8px; três vozes tipográficas (grotesca condensada para display, monoespaçada para valores, **serifada** para prosa); movimento com springs e impacto.

**A regra que amarra tudo:** se uma cor aparece na tela, ela está dizendo alguma coisa. Isso é o que reduz carga cognitiva extrínseca — depois de dez minutos, a pessoa lê a cor sem pensar. E é por isso que gradiente é proibido: um gradiente entre âmbar e magenta significaria o quê?

---

## 19. REQUISITOS DE FRONTEND (FE)

### 19.1 Escolha de stack — comparação com critérios

Critérios ponderados pelo que **este** produto exige: animação de alta frequência, editor de código embutido, visualização customizada, tempo real, e uma biblioteca reutilizável distribuível.

| Critério (peso) | React/Next.js | Vue/Nuxt | SvelteKit | Blazor WASM |
|---|:-:|:-:|:-:|:-:|
| Ecossistema de visualização e animação (5) | **5** | 3 | 3 | 1 |
| Editor de código maduro (CodeMirror/Monaco) (4) | **5** | 4 | 4 | 2 |
| Performance em animação de alta frequência (5) | 4 | 4 | **5** | 1 |
| Tamanho de bundle inicial (3) | 3 | 4 | **5** | 1 |
| Distribuição da biblioteca (npm) (4) | **5** | 3 | 3 | 1 |
| Disponibilidade de talento / curva do time (4) | **5** | 3 | 2 | 3 |
| Maturidade de teste e a11y (3) | **5** | 4 | 3 | 3 |
| **Total ponderado (máx. 140)** | **123** | 100 | 101 | 43 |

**Escolha: Next.js 15 + React 19 + TypeScript strict.** Svelte ganha em performance bruta e bundle, e perde no que mais importa aqui: ecossistema de visualização, maturidade do CodeMirror integrado, distribuição de biblioteca e curva do time acadêmico. A diferença de performance é recuperável — e é recuperada — pelo fato de o motor ser TS puro fora do ciclo de render do React (FE-04). Blazor está fora pelas razões de §14.3.

### 19.2 Bibliotecas — decisão e justificativa

| Necessidade | Escolha | Alternativas descartadas | Por quê |
|---|---|---|---|
| Editor de código | **CodeMirror 6** | Monaco | Monaco é ~5× maior, foi feito para IDE completa e é difícil de estilizar dentro de um design system próprio. CodeMirror 6 é modular e a extensão de decoração é exatamente o que a ligação código↔estado (UX-03) precisa. |
| Animação | **Motion** + scheduler próprio no core | GSAP, react-spring | Springs de verdade e licença permissiva. O scheduler de timeline é nosso porque o trace é a fonte da verdade, não o motor de animação. |
| Renderização | **SVG** (nativo, sem lib) até ~500 nós; **PixiJS** só se medido | D3 como renderer, Canvas puro | D3 entra apenas como biblioteca de **layout e escala** (`d3-hierarchy`, `d3-force`, `d3-scale`), nunca manipulando o DOM. Quem manipula o DOM é o React. |
| Estado global | **Zustand** | Redux, Jotai, Context puro | O trace é uma máquina de estados; Redux é peso morto. Context puro re-renderiza demais durante animação. |
| Tempo real | **@microsoft/signalr** atrás de `IMatchTransport` | socket.io | Casa com o backend .NET. A interface própria (§14.4) mantém a troca barata. |
| Estilo | **CSS Modules + tokens em CSS custom properties** | Tailwind, styled-components | Tokens do design system precisam ser a única fonte de valores; classes utilitárias facilitam demais escrever valores soltos, que é exatamente o que queremos impedir. |
| Testes | **Vitest** (unidade) + **Playwright** (E2E) + **axe-core** (a11y) + snapshot de trace | Jest, Cypress | — |
| Documentação de componente | **Storybook** | — | O design system precisa ser navegável fora do app. |

### 19.3 Requisitos de frontend

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **FE-01** | TypeScript strict em todo o código | P0 | `strict: true`, zero `any` implícito, CI bloqueia. |
| **FE-02** | Arquitetura por feature, não por tipo de arquivo | P0 | `features/challenge/`, não `components/` + `hooks/` globais. |
| **FE-03** | Componentes ≤200 linhas | P0 | Acima disso, revisão exige justificativa escrita. |
| **FE-04** | Motor fora do ciclo de render do React | P0 | A animação roda em `requestAnimationFrame` sobre o scene graph; React não re-renderiza por frame. Verificável no profiler: 0 re-renders durante reprodução contínua. |
| **FE-05** | Execução de usuário sempre em Worker | P0 | Nenhum código de usuário toca a thread principal. Teste: laço infinito no Tier V não trava a UI. |
| **FE-06** | Orçamento de performance no CI | P0 | Bundle da rota principal ≤ 250KB gzip (sem Pyodide, carregado sob demanda). Falha no CI se exceder. |
| **FE-07** | Carregamento sob demanda do runtime pesado | P0 | Pyodide (~6MB) só é baixado quando o usuário escolhe Python, com progresso visível. |
| **FE-08** | Estado de realtime desacoplado da UI | P0 | Trocar SignalR por outro transporte não toca em nenhum componente. |
| **FE-09** | Estados de tela completos | P0 | Todo componente com dados tem os 5 estados desenhados: vazio, carregando, erro, parcial, pleno. Storybook cobre os 5. |
| **FE-10** | Rotas com carregamento progressivo | P0 | Nenhuma tela em branco por mais de 300ms; skeleton com o formato do conteúdo real. |
| **FE-11** | Persistência otimista local | P1 | Código do editor salvo em IndexedDB a cada 2s; fechar a aba não perde trabalho. |
| **FE-12** | Zero dependência nova sem ADR | P0 | Toda nova dependência exige justificativa, análise de tamanho e alternativa considerada. |

---

## 20. REQUISITOS DA BIBLIOTECA DE VISUALIZAÇÃO (VIS)

**`@cbleague/core` é o ativo mais valioso do projeto.** É ele que decide se adicionar o 40º algoritmo custa 3 horas ou 3 dias.

### 20.1 Arquitetura em pipeline

```
   algoritmo instrumentado (generator)
              │
              ▼
      ┌───────────────┐   array imutável de eventos puros
      │    TRACE      │   determinístico · rebobinável · serializável · difável
      └───────┬───────┘
              ▼
      ┌───────────────┐   estado lógico → posições, cores, formas
      │    LAYOUT     │   grid (arrays) · linear (listas) ·
      │               │   reingold-tilford (árvores) · force (grafos) · matriz (DP)
      └───────┬───────┘
              ▼
      ┌───────────────┐   interpolação por springs entre keyframes
      │    RENDER     │   SVG (primário) · WebGL (só se medido)
      └───────────────┘
```

### 20.2 Requisitos

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **VIS-01** | Vocabulário fechado de eventos | P0 | ~20 verbos: `alloc`, `write`, `read`, `free`, `pointer`, `link`, `compare`, `branch`, `swap`, `mark`, `call`, `return`, `line`, `say`, `predict`, `invariant`, `cost`. Adicionar um verbo exige ADR. **A restrição é a feature.** |
| **VIS-02** | Trace imutável e determinístico | P0 | Mesmo código + mesma entrada ⇒ trace idêntico byte a byte. Snapshot testing de 100% do catálogo. |
| **VIS-03** | Navegação O(1) na timeline | P0 | Snapshots a cada k eventos; ir a qualquer passo em ≤16ms num trace de 10.000 eventos. |
| **VIS-04** | Sistema de layout plugável | P0 | Adicionar uma estratégia de layout não toca no renderer nem no gravador de trace. |
| **VIS-05** | Renderer trocável | P0 | A interface do renderer permite substituir SVG por WebGL sem tocar em layout ou trace. |
| **VIS-06** | Motor de springs próprio | P0 | Antecipação, impacto e assentamento configuráveis por token de movimento. Respeita `prefers-reduced-motion`. |
| **VIS-07** | Zero dependência de framework | P0 | RNF-09. Roda em Node puro, sem DOM, num teste do CI. |
| **VIS-08** | Serialização de trace | P0 | Trace vira JSON e volta sem perda. Base do replay por URL (RF-24) e do snapshot testing. |
| **VIS-09** | Esquema de entrada editável | P0 | Todo algoritmo declara o esquema da sua entrada (tipo, limites, editabilidade), e a UI de edição é gerada a partir dele. **Isto é o que garante engajamento nível 4 por construção.** |
| **VIS-10** | Diff de traces | P1 | Dados dois traces, retorna o índice do primeiro evento divergente e a natureza da divergência. Base do EDU-09 (feedback por diff) e do RF-26 (comparação lado a lado). |
| **VIS-11** | Trace parcial é válido | P0 | Um trace interrompido por erro é um objeto de primeira classe, renderizável, com causa e ponto de interrupção. **Não é caso de exceção — é caso de uso.** |
| **VIS-12** | Orçamento de execução | P0 | Limite de passos e de memória; ao estourar, o trace é truncado com marcador explícito e detecção de ciclo repetido. |
| **VIS-13** | Vocabulário visual por estrutura | P1 | Metáfora física consistente e reutilizada: array = blocos numa trilha (índice **fora**, valor **dentro**); lista = blocos com cabos elásticos; pilha = cartas empilhadas; árvore = móbile pendurado; hash = painel de escaninhos; grafo = constelação; pilha de chamadas = cartas à direita; heap = árvore e array espelhados. |
| **VIS-14** | Acessibilidade da visualização | P0 | Toda estrutura tem representação textual navegável por teclado e anunciável por leitor de tela; cada passo emite descrição textual em região `aria-live`. **Uma pessoa cega precisa conseguir seguir o algoritmo.** |
| **VIS-15** | Escalabilidade declarada | P1 | 60fps com até 200 elementos animados; degradação documentada e graciosa acima disso; teto de 500 nós em SVG. |
| **VIS-16** | API pública versionada | P2 | Versionamento semântico; a biblioteca é publicável no npm independentemente do app. |

### 20.3 Cobertura de estruturas e algoritmos por release

| Release | Estruturas | Algoritmos |
|---|---|---|
| **R1 (MVP)** | array, ponteiro/cursor, pilha de chamadas | busca linear, busca binária, bubble, selection, insertion, merge, quick, two-pointers |
| **R2 (V1)** | lista simples, lista dupla, pilha, fila, fila circular, árvore binária, BST, AVL, grafo | travessias de árvore, inserção/remoção em BST, rotações AVL, BFS, DFS, ordenação topológica, Dijkstra, sliding window |
| **R3 (V2)** | hash table, heap, fila de prioridade, grade de DP, DSU | hashing e colisão, heapify, heapsort, DP (memo e tabulação), union-find, guloso |
| **Futuro** | trie, segment tree | A*, Prim, Kruskal, fluxo máximo |

---

## 21. REQUISITOS DE MULTIPLAYER (RT)

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **RT-01** | Servidor autoritativo | P0 | Nenhum estado de partida é decidido pelo cliente. Teste: cliente adulterado não altera resultado. |
| **RT-02** | Cronômetro do servidor | P0 | Relógio do servidor é a verdade; cliente interpola. Alterar o relógio do SO não muda nada. |
| **RT-03** | Snapshot + eventos | P0 | Estado a 10Hz; eventos discretos (submissão, ataque, evento) entregues imediatamente. |
| **RT-04** | Filtragem por destinatário | P0 | O payload de cada jogador nunca contém o código do adversário. **Teste automatizado obrigatório** que inspeciona o payload. |
| **RT-05** | Presença | P0 | Estados: na fila, pareado, conectado, digitando, submetendo, desconectado, abandonou. |
| **RT-06** | Reconexão com buffer de 60s | P0 | Reconectar em ≤60s recupera código, cronômetro, placar e histórico de eventos. |
| **RT-07** | Tolerância a latência | P0 | Partida jogável e justa com 200ms de RTT e 2% de perda de pacote. Testado com injeção de latência. |
| **RT-08** | Reconciliação sem "teletransporte" | P1 | Correção de estado local é interpolada, nunca um salto visual brusco. |
| **RT-09** | Espectador com atraso | P2 | Atraso fixo de 30s; nunca expõe código ao vivo. |
| **RT-10** | Ordenação total de eventos | P2 | Todo evento tem número de sequência do servidor; o cliente descarta fora de ordem. |
| **RT-11** | Sincronia da torre | P2 | Estado da torre de ambos os jogadores converge para o do servidor em ≤1 snapshot. Divergência visual máxima observada: 1 bloco. |
| **RT-12** | Rate limit no canal | P0 | Limite de mensagens por conexão por segundo; excesso derruba a conexão com motivo. |
| **RT-13** | Registro de partida | P1 | Toda partida gera log completo e reproduzível: submissões, eventos, sementes, decisões de pontuação. |

---

## 22. REQUISITOS DO SISTEMA DE COMPETIÇÃO (COMP)

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **COMP-01** | Speed Code | P0 | Problema de 5-10min. Pesos `w_t=0.60, w_e=0.15, w_q=0.25`. Vitória por correção → tempo → eficiência. |
| **COMP-02** | LeetCode | P1 | Problema de 20-40min. Pesos `w_t=0.25, w_e=0.20, w_q=0.55`. Penalidade fixa por tentativa errada. |
| **COMP-03** | Trick Towers | P2 | Torre por blocos; blocos ganhos = `floor(SCORE_rodada / limiar)`; ataques e habilidades com custo. |
| **COMP-04** | Fórmula única e versionada | P0 | Uma implementação de `SCORE` (§9.2), parametrizada por modo. Cobertura de teste 100%. |
| **COMP-05** | Auditoria de pontuação | P0 | Tela pós-partida decompõe cada termo com o valor real. Zero pontos inexplicados. |
| **COMP-06** | Matchmaking por rating com janela crescente | P0 | Janela inicial ±100 de rating, +50 a cada 15s, teto ±400, fallback em 60s. |
| **COMP-07** | Paridade de problema | P0 | Ambos recebem o mesmo problema, mesmos casos de teste, no mesmo instante de servidor. |
| **COMP-08** | Paridade de linguagem | P0 | Cada jogador escolhe sua linguagem livremente entre as 8. A pontuação normaliza eficiência **dentro da linguagem** (comparar tempo de Python com tempo de Rust seria fraude estatística). |
| **COMP-09** | Desistência | P0 | Desistir é sempre possível, encerra a partida e conta como derrota. Nunca prende o usuário. |
| **COMP-10** | Antifarm | P0 | REG-18: margem de vitória entra limitada a `[0.5, 1.0]`. Partidas repetidas contra o mesmo adversário em janela curta têm efeito decrescente no rating. |
| **COMP-11** | Trick Towers — mecânicas | P2 | Construir (padrão) · Atacar (remove blocos do adversário) · Escudo (bloqueia o próximo ataque) · Acelerar (dobra blocos da próxima rodada, com risco). Cada uma com custo, tempo de recarga e contrapartida — nenhuma é dominante. |
| **COMP-12** | Trick Towers — condição de vitória | P2 | Vence quem tiver a torre mais alta ao fim do tempo, ou quem derrubar a do adversário a zero. Empate por altura resolve pela soma de `SCORE`. |
| **COMP-13** | Balanceamento auditável | P2 | Todo parâmetro de mecânica vive em configuração versionada; mudanças de balanceamento são registradas e datadas. |

---

## 23. REQUISITOS DO SISTEMA EDUCACIONAL (EDU)

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **EDU-01** | Predição obrigatória | P0 | Ponto de predição declarado **no algoritmo**, não no front. Cada algoritmo publicado tem ≥1. Máximo de 4 passos sem interação. |
| **EDU-02** | Erro abre explicação | P0 | Predição errada nunca subtrai pontos; abre a explicação com câmera lenta do passo. |
| **EDU-03** | Invariantes explícitos | P0 | Cada algoritmo declara seus invariantes; a UI os exibe e marca quando valem. Nenhum concorrente faz isso. |
| **EDU-04** | Custo sentido, não decorado | P0 | Contador de operações visível durante a execução; comparação lado a lado de duas classes de complexidade. |
| **EDU-05** | Módulo 0 obrigatório | P0 | 6 lições; não pulável; pós-teste com ≥75% de acerto médio em teste com 20 pessoas. |
| **EDU-06** | PRIMM completo | P0 | As 5 fases em toda lição; lint de conteúdo bloqueia publicação incompleta. |
| **EDU-07** | Engajamento nível 4 por construção | P0 | Toda visualização tem entrada editável (VIS-09). Impossível publicar sem. |
| **EDU-08** | Fading de problemas completos | P1 | ≥1 sequência de 4 etapas (completo → 1 buraco → metade → em branco) por módulo. |
| **EDU-09** | Feedback por diff de trace | P0 | O erro é apontado no desenho, no primeiro passo divergente, com pergunta socrática. Nunca "Wrong Answer". |
| **EDU-10** | FSRS sobre padrões | P1 | Estado de memória mantido por **padrão algorítmico**, não por problema. ≥12 padrões catalogados em R2. |
| **EDU-11** | Intercalação forçada | P1 | Nenhuma sessão tem dois problemas consecutivos do mesmo padrão. Verificado por teste do montador de sessão. |
| **EDU-12** | Problema-impostor | P1 | Toda sessão de revisão contém ≥1 problema que aparenta o padrão X e é do padrão Y. É a métrica M-A04. |
| **EDU-13** | Domínio decai | P1 | A barra de domínio reflete o estado FSRS e **cai** sem revisão, comunicado sem culpabilizar. |
| **EDU-14** | Andaime com contador | P1 | Níveis 0/1/2; -1 após 4 acertos sem dica; +1 após 2 erros. Automático e invisível. |
| **EDU-15** | Trilhas por lente | P1 | Iniciante / Faculdade / Entrevista sobre o mesmo módulo, sem duplicar o trace. |
| **EDU-16** | Teoria a serviço da prática | P0 | Nenhum bloco de texto contínuo acima de 120 palavras em qualquer lição. Lint de conteúdo verifica. |
| **EDU-17** | Diagnóstico de entrada | P0 | 5 questões posicionam o usuário na trilha; ≥70% de posicionamento correto em teste com 20 pessoas. |
| **EDU-18** | Validação pedagógica | P2 | Estudo A/B (O1/KR1.1) executado e publicado no repositório, com resultado — inclusive se for negativo. |

---

## 24. REQUISITOS DE GAMIFICAÇÃO (GAM)

**Postura declarada:** o produto usa princípios de motivação com base em evidência — competência, autonomia e relação (Self-Determination Theory) — e recusa explicitamente mecânicas que capturam atenção sem entregar aprendizado. A afirmação simplista "mais dopamina = mais engajamento" não orienta nenhuma decisão aqui; o que orienta é a diferença entre recompensa que **acompanha** a atividade e recompensa que **substitui** a atividade.

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **GAM-01** | Recompensa diegética primária | P0 | A resposta audiovisual da própria visualização é a recompensa principal. Se um teste de usabilidade mostrar o olhar indo ao contador de XP antes da animação, a hierarquia visual está errada e é corrigida. |
| **GAM-02** | XP mede aprendizado | P0 | REG-20. Teste: 2h de sessão sem concluir nada gera 0 XP. |
| **GAM-03** | Streak exige trabalho real | P1 | REG-21. Teste: abrir e fechar a lição mais fácil não mantém o streak. |
| **GAM-04** | Congelamento automático e limitado | P1 | 2 por mês, aplicados automaticamente, não compráveis, não acumuláveis. |
| **GAM-05** | Sem mecânicas predatórias | P0 | REG-23. Lista de proibições verificada em revisão de produto a cada release. |
| **GAM-06** | Dificuldade na zona de flow | P1 | Alvo de 70-85% de acerto esperado. M-P10 fora da faixa 2-4 tentativas dispara recalibração. |
| **GAM-07** | Progresso visível e honesto | P0 | Barras de progresso refletem estado real; domínio decai (EDU-13). Nunca um progresso que só sobe para agradar. |
| **GAM-08** | Metas de curto e médio prazo | P1 | Cada sessão tem meta declarada e alcançável; cada semana tem um marco. |
| **GAM-09** | Conquistas por comportamento valioso | P1 | Conquistas por: melhorar a própria complexidade, acertar impostor, revisar em dia, ensinar (compartilhar replay). Nenhuma por tempo de tela. |
| **GAM-10** | Autonomia real | P1 | Ordem flexível dentro da trilha; escolha de lente; entrada editável; poder pular a competição inteira e usar só o aprendizado. |
| **GAM-11** | Notificação respeitosa | P1 | No máximo 1 por dia, desativável em 1 clique, nunca com linguagem de culpa ou de perda. |
| **GAM-12** | Métrica de guarda ativa | P1 | M-G01..G06 monitoradas. Se o engajamento sobe e o aprendizado não, a mecânica responsável é revista — não celebrada. |

---

## 25. REQUISITOS DE EVENTOS DINÂMICOS (EVT)

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **EVT-01** | Catálogo fechado e versionado | P2 | Cada evento tem id, gatilho, efeito declarativo, duração e custo de impacto. Nada gerado em tempo de execução. |
| **EVT-02** | Seletor determinístico | P2 | PRNG com semente `hash(match_id, tick)`. Mesma semente ⇒ mesma sequência, reproduzível em teste. |
| **EVT-03** | Orçamento de impacto | P2 | REG-32: nenhum evento >20% do score potencial; soma da partida ≤35%. Validado por teste de propriedade sobre 10.000 partidas simuladas. |
| **EVT-04** | Simetria | P2 | Todo evento é ofertado a ambos, no mesmo instante, com o mesmo enunciado. |
| **EVT-05** | Auditoria completa | P2 | Log consultável com semente, gatilho, estado no disparo e efeito aplicado. A partida é reproduzível a partir dele. |
| **EVT-06** | Aviso e antecipação | P2 | Todo evento tem 3s de antecipação visual antes de valer. Surpresa é sobre o **conteúdo**, nunca sobre a **regra**. |
| **EVT-07** | Recusável sem punição | P2 | Eventos de risco/recompensa podem ser recusados; recusar mantém o estado, nunca penaliza. |
| **EVT-08** | Sem IA no caminho crítico | P2 | REG-34. A política de seleção é heurística determinística. Nenhuma chamada a modelo durante a partida. |
| **EVT-09** | Papel do LLM, se houver | P3 | Apenas geração **offline** de variações de enunciado, revisadas por humano antes de entrar no catálogo. Nunca pontua, arbitra ou escolhe vencedor. |

**Catálogo inicial proposto** (R3): Desafio Relâmpago (micro-problema de 30-60s por bônus) · Bônus de Eficiência (a rodada pesa `w_q` dobrado) · Reversão (a rodada vale para quem está atrás) · Multiplicador (×1,5 na próxima rodada) · Tempo Congelado (30s de pausa no cronômetro, uso único) · Risco/Recompensa (aceita? acerto vale o dobro, erro custa metade).

---

## 26. REQUISITOS DE SEGURANÇA (SEC)

**Premissa inegociável:** todo código enviado por usuário é hostil até prova em contrário. Não existe execução de código arbitrário no servidor principal, em nenhuma circunstância, em nenhuma fase do projeto.

### 26.1 Isolamento da execução

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **SEC-01** | Host dedicado para o juiz | P0 | O juiz roda em host separado, sem acesso ao banco, ao cache ou à rede interna. |
| **SEC-02** | Container efêmero por submissão | P0 | Container destruído após cada execução; nenhum estado sobrevive entre submissões. |
| **SEC-03** | Sem rede no sandbox | P0 | Rede desabilitada no container. Teste: submissão que tenta `curl`/socket falha por indisponibilidade de rede, não por firewall. |
| **SEC-04** | Limites de recurso | P0 | CPU (2s padrão), memória (256MB), processos/threads (limite de PIDs), tamanho de saída (64KB), tempo de parede (10s). Todos aplicados via cgroups. |
| **SEC-05** | Filesystem isolado e somente leitura | P0 | Exceto um diretório temporário com quota. Teste: escrita fora do tmp falha. |
| **SEC-06** | Usuário sem privilégio | P0 | Execução como usuário não-root, sem capabilities, com seccomp restringindo syscalls. |
| **SEC-07** | Nunca exposto ao browser | P0 | O juiz só é alcançável pelo gateway de submissão do backend. Teste de rede confirma que a porta não é acessível externamente. |
| **SEC-08** | Fila com quota | P0 | Rate limit por usuário (10 submissões/min) e por IP; fila com prioridade e teto global. |
| **SEC-09** | Checklist de payloads maliciosos | P0 | 20 payloads conhecidos (fork bomb, alocação infinita, `/etc/passwd`, socket, `subprocess`, escape de container, bomba de saída, bomba de compilação) executados no CI. **Todos devem falhar sem afetar o host.** |
| **SEC-10** | Tier V também é isolado | P0 | Código de usuário no browser roda em Web Worker com `postMessage` tipado; sem acesso a `window`, DOM, cookies ou storage. |

### 26.2 Segurança da aplicação

| ID | Requisito | Prio | Critério de aceitação |
|---|---|---|---|
| **SEC-11** | Autorização por recurso | P0 | Toda rota verifica propriedade/papel no servidor. Nenhuma decisão de acesso no cliente. |
| **SEC-12** | Segredos fora do repositório | P0 | Varredura de segredos no CI; nenhuma chave commitada. |
| **SEC-13** | Cabeçalhos de segurança | P0 | CSP restritiva (com as exceções necessárias e documentadas para WASM), HSTS, `X-Content-Type-Options`, `Referrer-Policy`. |
| **SEC-14** | Validação de entrada em ambos os lados | P0 | Validação no cliente por UX; validação no servidor por segurança. Sempre as duas. |
| **SEC-15** | Sem vazamento de código do adversário | P0 | RT-04. Teste automatizado que inspeciona todo payload de partida. |
| **SEC-16** | Auditoria de ações sensíveis | P1 | Log de submissões, mudanças de rating, ações administrativas e sinalizações. |
| **SEC-17** | Dependências monitoradas | P0 | Verificação de vulnerabilidades no CI; atualização de dependência crítica em ≤7 dias. |
| **SEC-18** | Rate limit geral da API | P0 | Por usuário e por IP, com resposta 429 e `Retry-After`. |
| **SEC-19** | Proteção contra abuso de conta | P1 | Verificação de e-mail obrigatória para entrar em partidas com rating; limite de contas por IP. |
| **SEC-20** | Plano de resposta a incidente | P1 | Runbook escrito para: escape de sandbox, vazamento de dados, indisponibilidade. Testado uma vez em simulação. |

---

## 27. REQUISITOS DE PERFORMANCE (PERF)

| ID | Requisito | Alvo | Prio | Como é medido |
|---|---|---|---|---|
| **PERF-01** | LCP nas 5 telas principais | ≤ 2,5s (3G rápido) | P0 | Lighthouse CI a cada PR |
| **PERF-02** | INP | ≤ 200ms | P0 | Lighthouse CI + RUM |
| **PERF-03** | Bundle da rota principal | ≤ 250KB gzip | P0 | Orçamento no CI (falha o build) |
| **PERF-04** | Frame time durante animação de 200 elementos | p95 ≤ 16,7ms | P0 | Cenário de referência automatizado no CI |
| **PERF-05** | Latência de digitação no editor | p95 ≤ 16ms em 300 linhas | P0 | Teste de performance do editor |
| **PERF-06** | Primeiro frame do trace (Tier V) | ≤ 400ms | P0 | Instrumentação no cliente |
| **PERF-07** | Navegação na timeline | ≤ 16ms para qualquer passo em trace de 10.000 eventos | P0 | Benchmark do core |
| **PERF-08** | Veredito do juiz (Tier J) | p95 ≤ 4s | P0 | Métrica do backend |
| **PERF-09** | Latência de evento de partida | p95 ≤ 150ms | P0 | Telemetria de realtime |
| **PERF-10** | Consulta do catálogo com filtros | ≤ 200ms com 500 problemas | P0 | Teste de carga |
| **PERF-11** | Carregamento do Pyodide | sob demanda, com progresso, ≤ 8s em 3G rápido | P0 | Medição no cliente |
| **PERF-12** | Memória do cliente em sessão longa | sem crescimento sustentado em 30min de uso contínuo | P1 | Teste de vazamento no CI |
| **PERF-13** | Partidas simultâneas suportadas | 100 partidas (200 jogadores) numa instância | P1 | Teste de carga antes de R2 |
| **PERF-14** | Degradação graciosa | acima dos limites declarados, reduz taxa de animação antes de perder correção | P1 | Cenário de estresse |

---

## 28. CRITÉRIOS DE ACEITAÇÃO

### 28.1 Definition of Ready — nada entra em desenvolvimento sem isto

Uma tarefa só é iniciada quando tem: requisito com ID rastreável neste documento · critérios de aceitação escritos em Dado/Quando/Então · design ou wireframe quando há UI · dependências resolvidas · estados de erro e vazio definidos · estimativa acordada pelo time.

### 28.2 Definition of Done — nada é considerado pronto sem isto

Uma entrega está pronta quando: os critérios de aceitação passam · testes de unidade e de integração escritos e verdes · a11y verificada (teclado + axe-core limpo) · responsividade verificada de 360px a 2560px · os 5 estados de tela implementados (vazio, carregando, erro, parcial, pleno) · orçamento de performance respeitado · documentação atualizada no mesmo PR · code review aprovada por outra pessoa · e nenhum valor de estilo escrito fora dos tokens do design system.

### 28.3 Critérios de aceitação por release

**R1 — MVP (semana 14).** Aceito quando os 10 itens da §12.3 forem verificados por uma pessoa de fora do time, ao vivo, sem intervenção; e quando `RF-90` (algoritmo novo em ≤3h, zero linhas de front) for demonstrado cronometrado.

**R2 — V1 (semana 26).** Aceito quando: as 4 trilhas estiverem completas com ≥20 algoritmos e ≥100 desafios · a sessão diária adaptativa montar sessões com intercalação e impostor verificados por teste · o modo LeetCode entregar pontuação auditável com medição de Big O e declaração honesta de indeterminação · ligas e leaderboards estiverem estáveis · e M-P04 (D7 ≥30%) for medido com ≥50 usuários reais.

**R3 — V2 (semana 32).** Aceito quando: Trick Towers rodar 100 partidas consecutivas sem dessincronia · o motor de eventos passar no teste de propriedade de orçamento de impacto sobre 10.000 partidas simuladas · qualquer partida for reproduzível a partir do log · e o **estudo A/B pedagógico estiver executado e publicado no repositório com seu resultado, seja ele qual for.**

### 28.4 O critério que está acima de todos

> Se, ao fim de 32 semanas, a plataforma estiver linda, competitiva, rápida e cheia de conteúdo, **e o estudo A/B mostrar que ela não ensina mais do que assistir a um vídeo**, o projeto falhou no que importava.
>
> É por isso que o estudo de validação é uma entrega, e não uma cortesia.

---

# ANEXOS

## A. Telas principais e prioridade

| Tela | Propósito | Release |
|---|---|---|
| Landing | Apresentar o produto com uma visualização **jogável** na primeira dobra — não um vídeo | R1 |
| Dashboard | Estado do usuário: continuar de onde parou, revisão do dia, convite contextual à partida | R1 |
| Learning / Trilha | Mapa da trilha com pré-requisitos e domínio por módulo | R1 |
| Lição | O coração: código + visualização + predição + invariante, num campo de visão | R1 |
| Challenge Browser | Catálogo filtrável | R1 |
| Challenge | Ambiente de resolução: enunciado, editor, testes, visualização | R1 |
| Visualizer / Replay | Visualização autônoma, compartilhável, sem login | R1 |
| Practice | Sandbox sem enunciado | R1 |
| Matchmaking | Fila com estado honesto e saída sempre disponível | R1 |
| Match (Speed Code) | Arena 1v1 | R1 |
| Resultado | Auditoria da pontuação e da variação de rating | R1 |
| Profile | Perfil público | R1 |
| Ranking | Leaderboards segmentados | R1 (global) / R2 (segmentados) |
| Sessão diária | Sessão adaptativa montada pelo FSRS | R2 |
| Statistics | Estatísticas pessoais e evolução por assunto | R2 |
| Achievements | Conquistas | R2 |
| Trick Towers | Arena das torres | R3 |
| Painel de turma | Visão do professor | R3 |

## B. Componentes — inventário inicial

**Design system (R1):** `Button` · `Input` · `Select` · `Tabs` · `Modal` · `Tooltip` · `Toast` · `Badge` · `ProgressBar` · `Card` · `Menu` · `Skeleton` · `EmptyState` · `ErrorState`

**Domínio — aprendizado (R1):** `CodeEditor` · `TraceTimeline` · `PredictionPrompt` · `InvariantBanner` · `CostMeter` · `StructureCanvas` · `CodeStateLink` · `InputEditor` · `LessonShell` · `PrimmStepper`

**Domínio — desafios (R1):** `ChallengeCard` · `ChallengePanel` · `TestCaseList` · `SubmissionStatus` · `HintLayer` · `ComplexityBadge` · `ComplexityGraph`

**Domínio — competição (R1/R2):** `MatchTimer` · `PlayerCard` · `PlayerStatus` · `ScoreBoard` · `ScoreBreakdown` · `RankBadge` · `MatchmakingQueue` · `ResultPanel`

**Domínio — progressão (R2):** `XPBar` · `MasteryMeter` · `StreakIndicator` · `AchievementCard` · `TrackMap` · `LeaderboardTable`

**Domínio — Trick Towers e eventos (R3):** `Tower` · `TowerBlock` · `AttackAnimation` · `AbilityBar` · `EventBanner` · `EventModal`

## C. Documentação a produzir

`README.md` · `architecture.md` · `requirements.md` · `scope.md` · `design-system.md` · `frontend-architecture.md` · `visualizer-architecture.md` · `realtime.md` · `security.md` · `roadmap.md` · `content-authoring.md` (como escrever um algoritmo instrumentado — é o documento que determina o custo por algoritmo) · `adr/`

## D. Rastreabilidade — resumo

| Categoria | Quantidade | Faixa de IDs |
|---|---|---|
| RF — Requisitos funcionais | 53 | RF-01 … RF-93 |
| RNF — Não funcionais | 15 | RNF-01 … RNF-15 |
| REG — Regras de negócio | 29 | REG-01 … REG-34 |
| UX — Experiência | 16 | UX-01 … UX-16 |
| FE — Frontend | 12 | FE-01 … FE-12 |
| VIS — Visualização | 16 | VIS-01 … VIS-16 |
| RT — Tempo real | 13 | RT-01 … RT-13 |
| COMP — Competição | 13 | COMP-01 … COMP-13 |
| EDU — Educacional | 18 | EDU-01 … EDU-18 |
| GAM — Gamificação | 12 | GAM-01 … GAM-12 |
| EVT — Eventos dinâmicos | 9 | EVT-01 … EVT-09 |
| SEC — Segurança | 20 | SEC-01 … SEC-20 |
| PERF — Performance | 14 | PERF-01 … PERF-14 |
| **Total** | **240** | |

## E. Decisões que este PRD tomou e que precisam do seu aval

| # | Decisão | Impacto se você discordar |
|---|---|---|
| **D1** | **Duas camadas de execução** — 8 linguagens julgadas, 2 visualizadas (§14.2) | É a decisão que torna o projeto viável em 32 semanas. Discordar significa recortar linguagens ou adiar o produto em ≥1 semestre. |
| **D2** | .NET no backend, motor em TS puro (§14.3) | Confirmada com você. Blazor no front está descartado por razões técnicas medidas. |
| **D3** | Glicko-2 em vez de Elo ou TrueSkill (§14.5) | Reversível com custo baixo até R2. |
| **D4** | Big O medido empiricamente, com classe indeterminada quando a confiança é baixa (§14.6) | A alternativa (análise estática) produz injustiça percebida e destrói a confiança na pontuação. |
| **D5** | **Sem classificador de "código feito por IA"** (REG-27) | Diverge do documento de idealização do Gurizes. Substituído por sinais comportamentais que sinalizam para revisão humana, nunca punem automaticamente. |

---

## PRÓXIMO PASSO

Este documento fecha a **Fase 1** do plano de trabalho (visão + escopo + contraescopo). Com o aval — ou com os ajustes que você quiser fazer nas cinco decisões do Anexo E — a Fase 2 produz a **arquitetura geral** (`architecture.md` + ADR-000 a ADR-008), e só depois disso escrevemos a primeira linha de código.

**Nenhum código foi escrito. É deliberado.**
