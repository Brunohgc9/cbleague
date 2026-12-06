# CBLeague — o mapa completo para quem vai trabalhar aqui

> Leia este arquivo inteiro antes da primeira linha de código. Ele existe para
> que nenhuma sessão — humana ou de agente — precise reler um histórico de
> conversa para saber o que este projeto é, o que já existe e o que falta.
>
> Fonte da verdade, nesta ordem: `../CLAUDE.md` (o contrato, obrigatório) →
> este arquivo → `docs/interno/sprints.md` → `docs/adr/` → `docs/interno/estetica-lazyvim.md`.

---

## 1. O que é, em uma frase

**Code Behind League** (CBLeague) é uma plataforma onde a pessoa aprende
programação **vendo a máquina executar o próprio código** — a estrutura de dados
se montando, a memória mudando, a pilha de chamadas subindo e descendo — e
depois **disputa isso** contra outra pessoa em tempo real.

Começa por algoritmos e estruturas de dados. A intenção declarada do dono do
produto é chegar a **qualquer tecnologia**: Docker, SQL, .NET. A arquitetura já
foi desenhada para isso (ver §4, "o trace é o contrato").

### A ideia que sustenta tudo

O sistema descobre **o que a pessoa construiu sem perguntar**. Ela escreve um
grafo do jeito dela — objetos com ponteiros, dicionário de listas, o que for —
e a tela responde *"isto é um DAG: um nó é apontado por dois outros"*. Nenhuma
tag, nenhum nome de variável lido, nenhuma pergunta. É isso que ninguém mais
tem, e é o que a competição vai usar: **ver a estrutura do adversário se
montando ao lado da sua**, sem nunca ver o código dele.

---

## 2. Estado atual — o que funciona, com evidência

**579 testes verdes, typecheck limpo** (medido em 2026-11-05; os números abaixo desta
linha são anteriores). Pasta local `cbleague`; o remoto no GitHub ainda se chama
`Brunohgc9/trilho` (renome pendente, ver PR15 no vault). **Estado real e atual:
`docs/interno/vault/00-INDEX.md`.**

| Área | O que funciona | Verificado como |
|---|---|---|
| **Casca LazyVim** | bufferline, statusline, which-key como tela inicial, linha de comando `:`, janela flutuante mais escura que o fundo, 4 temas (`:tema storm/night/moon/day`) | captura de tela |
| **Aprender** | catálogo em árvore (neo-tree) com sprite por estrutura; player com predição a cada 4 passos e andaime que decai; células do vetor em pixel art com bisel | captura de tela |
| **Desafios** | 8 problemas LeetCode, uma página cada; editor CodeMirror com 6 linguagens; **botão de rodar** e submeter; **estrutura, memória e pilha ao vivo** enquanto se digita | captura + teste de ponta a ponta |
| **Inferência** | classifica lista, lista dupla, lista circular, árvore binária, árvore, DAG, grafo, matriz, sequência, mapa; detecta recursão linear, em árvore e mútua; conta subproblema **recalculado** (a lição de memoização) | 65 testes, incluindo traces reais de C# e C |
| **Competição** | lobby, **3 modos só de código** (duelo, Trick Towers e caça ao bug), placar **por caso de teste** que anda durante a partida, bots com progresso parcial determinístico, Glicko-2 pelo confronto direto, ranking e perfil | 63 testes de motor e rating + partida completa no navegador |
| **Sprites** | logo, 9 escudos de rank, 10 medalhas, 8 ícones de estrutura, blocos de torre, herói, cenário — tudo SVG por grade de caracteres, colorido por token | folha de contato: `node scripts/folha.mjs` |

### O bug que estava desligando o produto (resolvido em 09/09)

Os painéis de estrutura, memória e pilha ficavam **mudos com uma solução correta
na tela**. Causa: um exercício de LeetCode só **declara** a função — ninguém
escreve a chamada —, então nada executava. Medido: 1 instante sem chamada, 8
com. A execução ao vivo passou a chamar a função com o **primeiro exemplo do
enunciado**. Se isso regredir, o produto inteiro parece quebrado.

---

## 3. Como rodar

```bash
# na raiz do repo (esta pasta)
npm install
npm run dev --workspace @cbleague/demo    # http://localhost:5183
npm test                                  # 314 testes
npm run typecheck
npm run build                             # reporta o tamanho dos chunks
node scripts/folha.mjs apps/demo/public/folha.html   # folha de contato dos sprites
```

Conta é local, sem senha: digite um nome na tela de entrada. Atalhos: `a`
aprender · `c` desafios · `d` competir · `:` comando · `?` atalhos · `esc` início.

**Portas:** a boa é sempre a **5183**. Se aparecer em 5184–5187, é servidor
antigo de sessão anterior — mate e suba de novo.

**Verificar no navegador não é opcional.** O bug do editor renderizando um
caractere por linha passou por typecheck e por 292 testes. Bug de layout só
aparece olhando.

---

## 4. Arquitetura

```
apps/demo/              a aplicação (React + Vite)
  src/casca/            bufferline, statusline, which-key, roteador por hash
  src/aprender/         catálogo em árvore + player
  src/desafios/         página de problema, editor CodeMirror, worker de execução
  src/competicao/       lobby, partida, perfil, ranking
packages/core/          motor: protocolo de trace (21 verbos), timeline, layouts
packages/inferencia/    o classificador — o coração do produto
packages/visual/        a biblioteca de front: Estrutura, Memoria, Pilha
packages/pixel/         sprites por grade de caracteres → SVG
packages/react/         o player de algoritmo (CBLeaguePlayer)
packages/tokens/        tokyonight storm + rampas de sprite, tudo em --tr-*
packages/compete/       motor de partida (placar por caso), Glicko-2, bots,
                        desafios, conquistas, IA mock
packages/algorithms/    o catálogo de algoritmos instrumentados
emitters/               dotnet/ e c/ — programas que emitem trace em NDJSON
docs/                   sprints, ADRs, estética, plano
```

### O trace é o contrato (ADR-003)

O visualizador **nunca executa código**. Ele desenha um fluxo de eventos NDJSON
com 21 verbos: `group node drop set link unlink read cmp swap point mark unmark
branch push pop line say predict inv cost fault`. Quem emitir isso aparece na
tela — JavaScript instrumentado no browser, C# e C via os emissores, e no futuro
um `docker build` ou um plano de query SQL. **É por isso que a plataforma pode
ser "qualquer tecnologia" sem reescrever o motor.**

### A inferência tem duas fontes e um classificador (ADR-010 + adendo)

```
JavaScript ──acorn──▶ heap fotografado ─┐
                                        ├──▶ vértices + arestas ──▶ classificar
C#, C, Java, Python… ──emissor──▶ trace ─┘
```

O classificador recebe **vértices e arestas** e não sabe de onde vieram. Mede
grau de entrada e ciclo (Ghiya & Hendren, POPL '96). Ciclo domina grau de
entrada; grau de entrada domina número de ponteiros. `{v, esq, dir}` é árvore
binária num programa e DAG no outro — **a diferença não está no código.**

Duas famílias de grafo, porque estudante escreve dos dois jeitos: por referência
(`{valor, vizinhos: [...]}`) e por adjacência (`g[a].push(b)`). A prova de que um
dicionário é adjacência: a maioria dos destinos também é chave (≥ 60%).

Quando a evidência é fraca, `confianca < 0.5` e a tela **não afirma o nome**.
Ensinar errado é pior que calar.

### Execução do código do aluno

**Sempre em Web Worker.** Nunca na thread principal. `apps/demo/src/desafios/
executor.worker.ts`. O `acorn` (ADR-011) só carrega ali — a rota principal não
paga por ele. O código é instrumentado por **emenda por deslocamento**: nada é
reimpresso, a linha 7 do erro é a linha 7 do editor.

### Duas velocidades

- **A análise de estrutura é automática** (400 ms depois da última tecla). É o
  produto: a estrutura aparecendo enquanto se escreve.
- **Rodar os testes é explícito** (botão, `Ctrl+Enter`). Veredito a cada tecla
  ensina a escrever para agradar o teste.

Quem for "automatizar tudo de novo": foi assim, e mudou por isso.

---

## 5. As decisões que não se reabrem sem ADR nova

| ADR | Decisão | Por quê |
|---|---|---|
| **003** | Python e JS no browser; C, C++, C#, Java no juiz server-side | segurança e o contrato |
| **006** | Big O medido **empiricamente**, nunca por análise estática | é o juiz do duelo de otimização |
| **009** | sinal de IA **nunca** pune; só sinaliza | também vale para a IA que nomeia algoritmo |
| **010** | estrutura inferida da **memória em execução**, nunca do código | mesmo código, estruturas diferentes |
| **011** | `acorn` para instrumentar JS, só no Worker | zero deps, 228 KB, fora da rota principal |
| **012** *(em curso)* | juiz = **Piston**, não Judge0 | MIT vs AGPL-3.0; usa `isolate`; mais leve |
| **013** | editor = **CodeMirror 6**, não Monaco | orçamento de 250 KB gzip na rota principal |
| **014** *(planejada)* | Gemini como **segunda camada**: nomeia e explica, só para exibir | ver §7 |

---

## 6. Estética — as regras que reprovam trabalho

A referência é o **LazyVim** com a paleta **tokyonight storm**, mais pixel art
de jogo 2D no **conteúdo**. Estudo completo com capturas: `docs/interno/estetica-lazyvim.md`.

**A lei que amarra as duas metades:** a moldura é monocromática, a cor mora no
conteúdo. Numa floresta inteira em verde, a bicicleta vermelha é o assunto. Num
vetor inteiro cinza, o âmbar é a comparação. Mesmo gesto.

Regras duras:

- **Zero hex solto.** Todo valor vem de token `--tr-*` (`packages/tokens`).
- **Nenhuma borda de 2px em painel, nenhuma sombra.** Separação é fio de 1px e
  fundo um degrau mais escuro. Flutuante é mais **escuro** que o fundo, nunca
  mais claro.
- **A cor de destaque em painel vira traço interno:** `box-shadow: inset 2px 0 0 …`.
  Botão pode ter borda colorida; painel não. A pergunta: a moldura está em
  volta de conteúdo, ou a moldura **é** o objeto?
- **Canto reto.** `--tr-radius: 0`; 4px só na borda do flutuante.
- **Comentário e meta-texto em itálico.** Assinatura do tokyonight.
- **Sprite é SVG por grade de caracteres**, colorido por token, em rampa de 5
  degraus onde a sombra puxa para o fundo do tema (`scripts/rampas.mjs`). Nada
  de PNG — não troca de cor com o tema.
- **Luz vem de cima e da esquerda, sempre.** Vale para sprite e para a célula
  do vetor. É a única convenção de iluminação do produto.
- **Nenhum estado se distingue só por cor.** Nove escudos, nove emblemas; dez
  medalhas, dez formas. Teste prova que apagando a cor continuam distintos.

Proibido: gradiente, blur, glassmorphism, sombra difusa, emoji como ícone,
ícone de sparkle, `200ms ease-in-out`.

---

## 7. O que falta — as sprints

Plano completo com diagnóstico e fontes: `docs/interno/sprints.md`. Comando para
executar uma sprint inteira com a barra de qualidade: `/sprint` (em
`.claude/commands/sprint.md`; funciona em qualquer ferramenta que leia o
arquivo como prompt).

### O diagnóstico, com o nome que a literatura dá

**Taxonomia de engajamento de Naps (2003):** assistir não ensina; o ganho vem do
nível de engajamento. A página de desafios está no nível 5 (construir); a área
de aprender estava no nível 2 (assistir). Acertamos o mais difícil e erramos o
mais fácil. O P1 do contrato — nenhuma animação roda 4 passos sem exigir ação —
já está em vigor desde 10/09.

**Gamificação (meta-análise):** ponto, medalha e ranking movem motivação
extrínseca; o que move a intrínseca é competência, autonomia e vínculo. Regra:
toda recompensa cosmética tem que ser **legível como prova** do que a pessoa fez.

### Ordem

| # | Sprint | Estado | O que entra |
|---|---|---|---|
| — | Editor de verdade | **feita** | botão de rodar, CodeMirror, 6 linguagens |
| — | Inferência poliglota | **feita** | classificador lê trace; provado com C# e C |
| — | Arnês dos desafios | **feita** | toda solução de referência roda contra os próprios casos |
| **1** | Aprender sobe de nível | **em curso** | ✅ predição a cada 4 passos · ✅ andaime que decai · ✅ célula em pixel art · ⬜ **código real nas 6 linguagens** (hoje é pseudocódigo em português) · ⬜ catálogo em rota por lição · ⬜ nível "mudar" para árvore e grafo · ⬜ Módulo 0 |
| **3** | Inferir o **algoritmo** | pendente | BFS, DFS, busca binária, dois ponteiros, janela, DP, backtracking, guloso — pela assinatura da execução, não pelo código. Mais **ADR-014**: Gemini como segunda camada, no backend, lendo `GEMINI_API_KEY` do ambiente, rotulado como opinião, o determinístico vence quando os dois falam |
| **2** | Biblioteca 8 → 40 | pendente | 3 por estrutura, 6 recursivos, 4 com memo vs. ingênuo; esqueleto nas 6 linguagens |
| **4** | Competição só de código | **em curso** | ✅ 19 quizzes e a "decisão rápida" **cortados** · ✅ placar por caso de teste, monotônico · ✅ bot com progresso parcial · ✅ Trick Towers como pele do mesmo motor · ✅ **caça ao bug**: achar a linha, o caso, a causa e **consertar** · ✅ **estrutura do adversário ao lado da sua**, inferida da execução · ✅ rastro da execução correta no fim da caça · ⬜ eventos aleatórios religados ao motor novo · ver `docs/specs/SPEC-002` §7 |
| **5** | Identidade e progressão | pendente | avatar em peças **conquistadas** por feito nomeado; títulos escassos; NFT projetado como registro assinável, implementado depois |
| **6** | Polimento de jogo | pendente | o momento da descoberta ("isto é um DAG") vira um momento; antes/depois com memo; juice honesto |
| — | Juiz multilinguagem | worktree | `apps/api` (.NET 9) + Piston em Docker; ver §9 |

### Limitação honesta que a tela precisa dizer

Em JavaScript a estrutura aparece **enquanto se digita**. Nas outras cinco,
**depois de rodar** no juiz — e só para linguagens com emissor (hoje C# e C;
C++, Java e Python ainda não têm). É a diferença entre tempo real e um clique de
distância, não entre ter e não ter.

---

## 8. Regras de trabalho

Do `CLAUDE.md`, as que mais reprovam:

- TypeScript `strict`, zero `any` implícito, **nenhum `TODO`** — requisito
  ambíguo: escolha o mais simples e escreva por quê.
- **Nenhuma dependência** sem ADR com tamanho e alternativa considerada.
- Componentes ≤ 200 linhas.
- Teste antes de "pronto". Motor ≥ 85%; rating e pontuação 100%.
- **Zero re-render do React por quadro de animação.** O renderizador do player é
  imperativo (`packages/react/src/renderer.ts`); não quebre isso.
- Nunca envie o código do adversário ao cliente. Classificação não é código.
- Comentários e nomes em **português do Brasil**, explicando **por quê**.
- Commit com mensagem que explica a **decisão**, não o diff.

O dono do produto, com estas palavras: *"não me importo tempo, me importo mais
com qualidade"*.

### Sobre a chave do Gemini

Não colar credencial vinda de chat. Chave em frontend é pública — qualquer
visitante abre o DevTools e leva. A camada de IA (ADR-014) roda no backend e lê
`GEMINI_API_KEY` do ambiente. Configurar uma vez: `setx GEMINI_API_KEY "…"`.

---

## 9. Armadilhas conhecidas

**A colisão de nome de classe CSS.** Já quebrou **quatro vezes**, e nenhuma deu
erro — todas deram resultado errado em silêncio: `.aba`, `.entrada` (um campo
virou label de 746px), `.editor` (o CodeMirror renderizou um caractere por
linha), e o escopo `.cbleague` nunca aplicado na raiz (por isso existiram 22
hexes soltos). O CSS da aplicação não tem prefixo. Antes de criar qualquer
classe:

```bash
grep -rn "\.NOME\b" apps/demo/src packages/*/src --include=*.css
```

**A coluna implícita de um grid é `auto`.** E `auto` cresce com o conteúdo. A
`.casca` não declarava coluna, então a barra de abas (409px de conteúdo)
esticava a coluna e **o documento inteiro** ganhava rolagem horizontal em
360px — mesmo com `overflow-x: auto` na barra, porque a barra nunca era
obrigada a encolher. `grid-template-columns: minmax(0, 1fr)` no pai e
`min-inline-size: 0` no item. Mesma família das colisões de CSS: nenhum erro,
só resultado errado.

**Estado de React chaveado por id que muda.** `<Competicao key={conta?.id}>`:
gravar o resultado promovia o visitante a conta, a chave mudava, o React
remontava — e a tela de resultado sumia no quadro em que aparecia. Antes de
chavear por um id, pergunte se esse id pode mudar durante a vida do componente.

**Dois `launch.json`.** O que o preview usa é `../.claude/launch.json` (um nível
acima do repo), não o de dentro. Já enganou uma vez.

**Build de pacote antes de typecheck.** Os pacotes se consomem por `dist/`. Se
`typecheck` reclamar de export que existe no `src`, é `npm run build --workspace
@cbleague/<pacote>` primeiro.

**Shell e escapes.** Scripts com `\n`, crase e `${}` dentro de heredoc/`node -e`
são mangled pelo Git Bash no Windows. Para edição de arquivo, use a ferramenta
de edição, não `sed`/heredoc.

**Agentes em paralelo.** Cinco agentes Opus em paralelo estouraram o limite de
sessão e deixaram trabalho pela metade, sem commit. Se paralelizar: menos
agentes, modelo mais barato no mecânico, e instrução explícita de **commitar
cedo**.

### Trabalho pendente em worktrees (não commitado, não integrado)

| Worktree | O que tem | Estado |
|---|---|---|
| `agent-a536f57eb7aed191f` | `apps/api/` (.NET 9), `infra/` (compose com Piston), ADR-012, cliente `juiz.ts` | 6 arquivos, parcial |
| `agent-a6a50e585c30e837e` | perfil editável, `AvatarDePecas.tsx`, `ConquistasDoPerfil.tsx`, registro de resolvidos | 18 arquivos, parcial |
| `agent-a993e27a219e6ac93` | reestruturação do catálogo de desafios em `catalogo/` | 2 arquivos, começo |

Ficam em `.claude/worktrees/`. Integrar **um por vez**, verificando cada um.
Os outros dois worktrees já foram integrados.

---

## 10. Fontes

- Ghiya & Hendren, *Is it a Tree, a DAG, or a Cyclic Graph?*, POPL '96
- Naps et al., *Exploring the Role of Visualization and Engagement in CS Education*, 2003
- Fagerholt & Lorentzon, *Beyond the HUD* (a taxonomia de UI de jogo)
- Jonasson & Purho, *Juice it or lose it*, 2012
- tokyonight.nvim — `lua/tokyonight/colors/*.lua` é a fonte da paleta
