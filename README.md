# CBLeague

**Uma biblioteca React que desenha a execução de um algoritmo.**
O código pode estar em C#, C, C++, Java, Go, Rust, Python ou JavaScript — o
desenho é o mesmo, porque o que a biblioteca consome não é código: é um
**trace**.

```tsx
import { CBLeaguePlayer } from '@cbleague/react';
import '@cbleague/react/cbleague.css';

<CBLeaguePlayer trace={ndjsonQueVeioDoSeuBackend} />
```

## Integrantes

- Bruno Correia
- Diogo Pinho
- Gabriel Leite Siqueira
- Gustavo Henrique Costa Soares

## Guia rápido para avaliação

| O quê | Onde |
|---|---|
| **Aplicação publicada** | https://brunohgc9.github.io/cbleague/ (GitHub Pages) |
| **Repositório** | https://github.com/Brunohgc9/cbleague |
| **Serviços de IA utilizados** | [§7 Funções de IA](#7-funções-de-ia) — avaliação do código, dúvida por áudio, imagem explicativa |
| **Como configurar e executar** | [§2 Como rodar agora](#2-como-rodar-agora) |
| **Uso de IA no desenvolvimento** | [§13](#13-uso-de-ia-no-desenvolvimento) |
| **IS Canvas e mapa de riscos** | [`docs/entrega/is-canvas-e-riscos.md`](docs/entrega/is-canvas-e-riscos.md) |
| **Material da apresentação e telas** | [`docs/entrega/apresentacao.md`](docs/entrega/apresentacao.md) e [`docs/entrega/prints/`](docs/entrega/prints/) |

**Testar a IA em 1 minuto, no site publicado:**

1. Abra https://brunohgc9.github.io/cbleague/ e clique em **só olhar, sem conta**.
2. Clique em **🔑 chaves de IA** (no topo) e cole a chave do **Groq** que está no
   arquivo `chaves-teste.txt` do `.zip` da entrega (a do Gemini é opcional).
3. Abra a aba **desafios** → **Duas somas**, escreva uma solução e clique em
   **avaliar com IA**, **🎙 perguntar** ou **🖼 gerar imagem**.

**Rodar tudo na sua máquina — site, servidor de IA e juiz das 6 linguagens:**

O site publicado roda JavaScript e a IA. Para **rodar e submeter em Python, C,
C++, Java e C#** é preciso o juiz, que roda em Docker. Requisitos: **Node 22+**
e **Docker com Compose** (o Docker Desktop já traz; no Windows, use o terminal
do WSL ou o Git Bash).

```bash
# 0. baixar e preparar (uma vez)
git clone https://github.com/Brunohgc9/cbleague.git
cd cbleague
npm install
npm run build

# 1. o juiz — PRIMEIRA VEZ: instala as linguagens no Piston (precisa de internet;
#    baixa alguns GB e leva alguns minutos)
docker compose -f infra/docker-compose.yml -f infra/docker-compose.provisionamento.yml up -d piston
bash infra/provisionar-piston.sh
docker compose -f infra/docker-compose.yml up -d --build --force-recreate
#    das próximas vezes, basta:  docker compose -f infra/docker-compose.yml up -d

# conferir: deve listar as 6 linguagens
curl http://localhost:5000/linguagens

# 2. o servidor de IA e do mural de soluções — em OUTRO terminal
cd apps/servidor
npm start                     # porta 5100; já procura o juiz em localhost:5000

# 3. o site — em OUTRO terminal, na raiz do projeto
npm run dev                   # abra http://localhost:5183
```

Com os três no ar, na página de um desafio: escolha a linguagem (C++, por
exemplo), escreva a solução e clique em **submeter** — o juiz roda os casos
visíveis e os ocultos e mostra o veredito por caso. Para a IA, cole a chave no
**🔑 chaves de IA** como no site publicado.

| O que sobe | Porta | Para quê |
|---|---|---|
| site (`npm run dev`) | 5183 | a interface |
| juiz (`apps/api` + Piston, Docker) | 5000 | compila, roda isolado e sem rede, compara com os casos ocultos |
| servidor (`apps/servidor`) | 5100 | os três serviços de IA e o mural de soluções |

Para desligar o juiz: `docker compose -f infra/docker-compose.yml down`.

**Onde fica cada coisa:**

```
apps/demo/        o site (React + Vite)              ← a interface avaliada
apps/servidor/    serviços de IA (TypeScript)        ← src/avaliacao.ts, duvidas.ts, imagens.ts
apps/api/         juiz das 6 linguagens (.NET)
packages/         motor do visualizador, competição, inferência de estrutura
infra/            Docker do juiz (Piston, sem rede)
docs/entrega/     material da entrega: apresentação, IS Canvas e riscos, prints
docs/adr/         decisões de arquitetura
docs/interno/     anotações de trabalho do grupo (histórico, não precisa ler)
```

---

## 1. A decisão que sustenta tudo

> A biblioteca **não executa código**. Ela reproduz um trace.

Parece uma limitação e é exatamente o contrário. Um visualizador que executa
precisa de um interpretador **por linguagem** — é o motivo de todo visualizador
de algoritmo do mercado suportar uma ou duas linguagens e parar por aí.

CBLeague inverte: quem executa é a linguagem, na máquina onde ela já roda. O
programa emite eventos semânticos (`comparou`, `trocou`, `chamou`, `retornou`) e
a biblioteca desenha. Um emissor novo cabe em ~200 linhas — e é a mesma API em
todas elas.

```
   seu programa (C# · C · Java · Python…)
            │  emite NDJSON
            ▼
     ┌─────────────┐   eventos semânticos, determinístico, rebobinável
     │    TRACE    │
     └──────┬──────┘
            ▼
     ┌─────────────┐   array · lista · pilha · fila · árvore · grafo ·
     │   LAYOUT    │   matriz · hash map · recursão
     └──────┬──────┘
            ▼
     ┌─────────────┐   SVG imperativo, springs, fora do ciclo do React
     │   RENDER    │
     └─────────────┘
```

## 2. Como rodar agora

Requer **Node 22+**.

```bash
npm install
npm test
npm run dev
```

A demo abre em `http://localhost:5183` com três áreas:

- **aprender** — nove algoritmos e quatro traces gerados fora do browser, três por
  um programa **C#** e um por um binário **C**;
- **desafios** — 28 problemas no formato do LeetCode, com juiz em seis
  linguagens e três serviços de IA: avaliar o código, perguntar por áudio e
  gerar imagem explicativa (§6 e §7);
- **histórico** — tudo o que as IAs responderam na sessão, com filtro (§7);
- **competir** — duelo rápido, maratona e Trick Towers contra bots, com rank,
  pareamento e eventos aleatórios (§5).

Só com `npm run dev`, os desafios funcionam em **JavaScript** (o código roda num
Web Worker). Para as outras cinco linguagens, o mural de soluções e a avaliação
por IA, suba também o juiz e o servidor:

```bash
# 1. o juiz: a API (.NET 9) e o Piston, que executa o código isolado
docker compose -f infra/docker-compose.yml up -d
bash infra/provisionar-piston.sh        # só na primeira vez (ver o cabeçalho do script)

# 2. o servidor em TypeScript (mural de soluções e avaliação por IA)
npm run build
cd apps/servidor && JUIZ_URL=http://localhost:5000 npm start
```

| Serviço | Porta | Para quê |
|---|---|---|
| demo (Vite) | 5183 | a interface |
| `apps/api` | 5000 | o juiz: compila, roda e compara com os casos ocultos |
| `apps/servidor` | 5100 | mural de soluções e os três serviços de IA |

**Nenhuma chave de API fica no código nem no servidor.** Quem usa cola a sua no
botão **🔑 chaves de IA**, no topo da página: Groq ou Gemini (grátis), Anthropic
ou OpenAI (pagas) — só a do Groq já liga os três serviços. Elas
ficam no `sessionStorage` (só naquela aba, até fechar) e vão junto de cada
pedido, em cabeçalho; o servidor as usa naquele pedido e não guarda. Sem a
chave, o botão do serviço diz qual falta, e o resto funciona.

Para regerar os traces de outras linguagens:

```bash
dotnet run --project emitters/dotnet/CBLeague.Sample
```

```bash
cd emitters/c && gcc -std=c99 -o exemplo exemplo.c && ./exemplo
```

## 3. O que já funciona

| Estrutura | Layout | Metáfora visual |
|---|---|---|
| Array, fila | grade em trilha | fileira de blocos; **índice fora, valor dentro** |
| Lista ligada | linear + arestas | blocos com cabos que esticam |
| Pilha | cartas empilhadas | o topo é o que acabou de chegar |
| Árvore / BST | Reingold–Tilford (`d3-hierarchy`) | móbile pendurado; filho único fica do lado certo |
| Grafo | força determinística (`d3-force`) | constelação; visitado escurece, fronteira pulsa |
| Matriz / DP | grade | a grade que se preenche |
| Hash map | escaninhos por balde | colisão é visível: dois na mesma gaveta |
| **Recursão** | árvore + pilha + retorno | ver §4 |

Além do desenho:

- **timeline** com rebobinar, arrastar e `seek` — medido em ≤16 ms num trace de
  10 mil eventos;
- **predição obrigatória** (`predict`): a reprodução trava até a pessoa apostar,
  e a trava é do motor, não da UI;
- **invariante** em prosa, **contadores de custo** em barra, **narração em três
  níveis**;
- **código sincronizado**, com um traço desenhado ligando a linha ativa ao
  elemento que ela está tocando;
- **acessibilidade** de primeira classe: descrição por passo em `aria-live`,
  travessia por teclado, foco visível, `prefers-reduced-motion` respeitado, e
  nenhum estado codificado só por cor;
- **tema** por CSS custom properties — nenhum valor visual escrito em componente.

## 4. Recursão — o motivo de a biblioteca existir

A pesquisa de ensino de programação é consistente num ponto: as ferramentas
existentes mostram a **ida** da recursão (a pilha crescendo) e escondem a
**volta** (o valor subindo). É na volta que a pessoa se perde.

Dos mesmos dois eventos — `push` e `pop` — CBLeague desenha **três vistas ao mesmo
tempo**:

1. a **pilha viva**, só com os frames abertos;
2. a **árvore inteira**, com os ramos já fechados ainda na tela;
3. o **retorno** (`↩ valor`) em cada frame que terminou.

E a árvore cresce para a direita sem se reacomodar: um nó já desenhado nunca
muda de lugar, porque perder a permanência de objeto é perder o fio da meada.

Funciona igual para LeetCode 78 (backtracking), Fibonacci com memo, DFS e
quicksort — inclusive quando o algoritmo está escrito em C#:

```csharp
using var frame = t.Call("Backtrack", inicio, caminho);
// ...
frame.Returns(saida.Count);   // é este valor que sobe pela árvore
```

## 5. O módulo de competição

A biblioteca tem duas áreas: **aprender** e **competir**. A segunda usa o mesmo
motor determinístico e a mesma gramática visual, com três modalidades:

| Modalidade | Formato | O que decide |
|---|---|---|
| **Duelo rápido** | 1×1, 5 min | placar |
| **Maratona** | 8 pessoas, 20 min | placar, com dificuldade subindo ao longo da prova |
| **Trick Towers** | 4 pessoas, torres de 14 blocos | cada acerto derruba blocos do adversário; a última torre de pé vence |

O que está construído e testado:

- **Rating Glicko-2** — implementação completa, verificada contra o exemplo
  canônico de Glickman (1464,06 / 151,52). Escolhido no lugar de Elo porque
  carrega a incerteza junto do número: quem tem poucas partidas se move rápido,
  quem já está estabelecido se move pouco.
- **Ranks** de Ferro a Desafiante, com divisões e pontos de liga. O rank é só a
  **tradução** do rating — nunca o contrário.
- **Bots como jogadores** — 20 perfis espalhados por todas as faixas. Eles gastam
  tempo para resolver, erram quando a dificuldade passa da habilidade, e sofrem os
  mesmos eventos aleatórios. É o que mantém a fila viva numa base pequena, que é o
  problema real de todo produto competitivo no primeiro ano.
- **Pareamento por rating** com janela que abre com o tempo de espera, e a janela
  fica **visível** na tela junto da probabilidade de vitória.
- **Eventos aleatórios** com três travas: orçamento de impacto por partida, aviso
  antes de valer, e registro auditável. Nenhum evento dispara nos 20s finais.
- **Perfil público e desafio direto.** Cada jogador tem página com rank, números
  derivados de partidas e medalhas; do perfil sai o desafio direto, sem fila. Os
  quatro administradores — Brunohgc9, ReiDaSelva, ZhBiel e AlanTuring67 — ocupam
  o topo da temporada.
- **Conquistas derivadas, nunca atribuídas.** Cada medalha é uma função pura
  sobre o perfil, e a tela mostra quantos da base alcançaram cada uma. Medalha
  distribuída à mão é decoração; derivada é informação.
- **Duas frentes de pontuação na mesma partida.** *Decisão rápida* cobra ler o
  problema e escolher a estrutura em segundos (18 problemas de LeetCode mockados);
  *código* cobra escrever o algoritmo e passar nos casos de teste (28 desafios com
  casos visíveis e ocultos — ver §6). Medem coisas diferentes: quem só decide rápido trava
  na implementação, quem só implementa perde tempo no problema errado. Código
  resolvido vale 60% mais.
- **Execução em Web Worker.** O código do jogador nunca roda na thread principal.
  Laço infinito é interrompido de fora, com veredito de tempo limite — a aba nem
  pisca. Erro de sintaxe, função com nome errado e exceção viram resultado na
  tela, não tela quebrada.
- **Piloto automático** — digita a solução de referência caractere a caractere,
  roda os testes e submete. Existe para demonstrar a mecânica na frente de uma
  sala sem depender de alguém codar ao vivo. Fica **rotulado enquanto age**:
  demonstração que se disfarça de habilidade é o começo de um produto que mente.
- Errar zera o combo e **abre a explicação**; não tira ponto.
- **Determinismo** — nenhuma partida usa `Math.random()`. Semente, gatilho e efeito
  vão para o log, e a partida inteira é reproduzível. Um sistema competitivo que
  não consegue se explicar perde a confiança do jogador na primeira derrota estranha.

O motor (`packages/compete`) é TypeScript puro: a mesma partida roda no browser
hoje e num servidor autoritativo amanhã, sem reescrever regra nenhuma.

## 6. Desafios no formato do LeetCode

A aba **desafios** é a parte de prática: escrever o algoritmo inteiro e passar
num juiz de verdade.

- **28 problemas** (11 fáceis, 12 médios, 5 difíceis — de *Duas somas* a
  *Distância de edição*), com enunciado, exemplos com explicação, restrições e
  "acompanhamento", como no LeetCode.
- **Juiz em seis linguagens** — JavaScript, Python, C, C++, Java e C#. O código
  vai para `apps/api`, que o embrulha num `main` e o executa no **Piston**, um
  motor isolado e sem rede. Todos os casos rodam num programa só; os casos
  ocultos e as respostas esperadas **nunca vão para o navegador**, e a
  comparação acontece no servidor.
- **Assinatura igual em todas as linguagens**, gerada do mesmo tipo declarado
  (`int[]`, `string`, `int[][]`…). Em C segue a convenção do LeetCode:
  `int* nums, int numsTamanho`.
- **Veredito por caso**: aceito, resposta errada, erro de compilação, erro de
  execução ou tempo esgotado — com a mensagem do compilador limpa.
- **Página com abas**: *enunciado*, *editorial* (as abordagens, da ingênua à
  ótima, com tempo e espaço), *soluções* (mural compartilhado no servidor, que
  já nasce com as soluções de referência) e *submissões* (o seu histórico).
- **Lista como a do LeetCode**: nuvem de tags com contagem, busca por título,
  número ou tag, ordenar e filtrar por dificuldade e situação, ✓ nos resolvidos.
  Na tela grande, só a lista rola.
- **Três serviços de IA** ao lado de rodar e submeter — *avaliar com IA*,
  *🎙 perguntar* e *🖼 gerar imagem* (§7). Cada resultado abre numa aba no lugar
  do editor.

Cada desafio tem **gabarito em cinco linguagens** em
`apps/api/tests/CBLeague.Api.Testes/Gabaritos/`, e os testes rodam todos eles no
juiz real. Para adicionar um desafio, mexa juntos em: `packages/compete/src/desafios.ts`
(parte pública), `apps/api/src/CBLeague.Api/Dados/desafios-de-funcao.json` (casos
ocultos e solução), `editoriais.ts`, o alvo em `ia.ts` e os cinco gabaritos.
Os testes acusam qualquer divergência entre as partes.

Há também um tema alternativo, **estúdio**, alternável por um botão na barra; o
tema padrão continua igual.

## 7. Funções de IA

> A IA **não entra no caminho crítico da partida ranqueada**. Latência, custo e
> não-determinismo são inaceitáveis onde o rating muda de valor: uma partida
> precisa ser reproduzível a partir da semente, e resposta de modelo não é.

Então ela age onde vale muito e não custa nada disso:

| Função | Quando | O que faz |
|---|---|---|
| **Revisão de código** | depois da submissão | estima a complexidade por análise estática (laços aninhados, hash, ordenação, recursão sem memo), compara com o alvo do problema e aponta a linha que custa |
| **Plano de estudo** | fim de partida | lê o desempenho **por padrão** (não por problema) e diz o que abrir no modo aprender antes da próxima |
| **Narração** | durante a partida | comenta o placar, o combo e a torre em perigo — comenta, nunca decide |

O contrato é a interface `AssistenteDeIA`. Hoje quem a implementa é
`assistenteHeuristico`: análise estática de verdade, determinística, local, sem
chamada de rede. **A tela sempre diz de onde veio a resposta** (`IA · heurística
local`) — texto de máquina que se mistura ao resto da interface faz a pessoa
parar de distinguir medição de palpite.

**Nos desafios há um modelo de verdade.** O botão *avaliar com IA* manda o
código para `apps/servidor`, que chama o **Claude** (SDK `@anthropic-ai/sdk`,
saída estruturada validada com `zod`). A resposta volta como uma tabela:
complexidade de tempo e espaço **da sua solução contra a ideal** do problema,
a explicação e como melhorar — numa aba ao lado do editor. A complexidade ideal
é **dado do desafio**, escrito à mão, não opinião do modelo. Isso fica fora da
partida ranqueada, pela razão acima.

### Os três serviços de IA da página de desafio

| Serviço | Botão | Quem faz | O que volta |
|---|---|---|---|
| **Avaliação do código** | *avaliar com IA* | Claude | tempo e espaço da sua solução contra o ideal, explicação e como melhorar |
| **Dúvida por áudio** | *🎙 perguntar* | OpenAI (`gpt-4o-transcribe`) transcreve; Claude explica | a transcrição, a resposta em passos e os conceitos para estudar |
| **Imagem explicativa** | *🖼 gerar imagem* | Claude lê o código e escreve o roteiro; OpenAI (`gpt-image-1`) desenha | a imagem, o título, a legenda e os passos |

**Dá para usar de graça.** Além do Claude e da OpenAI, o 🔑 aceita chaves
**grátis** do **Groq** e do **Gemini** (`compativel.ts`, `texto.ts`):

| Parte | Quem faz, na ordem de preferência |
|---|---|
| Texto (avaliar, explicar, roteirizar) | Claude → Groq (Llama) → Gemini — o primeiro com chave |
| Transcrição do áudio | OpenAI → Whisper do Groq |
| Desenho da imagem | OpenAI → Gemini (modelo de imagem) → Pollinations (grátis, sem chave; reserva se o Gemini recusar) |

Só com a chave do Groq os três serviços funcionam. Os planos grátis têm limite
por minuto e por dia, e no do Gemini o Google pode usar o que for enviado para
treinar modelos — o painel de chaves avisa isso.

A OpenAI é chamada por `fetch` direto (`apps/servidor/src/openai.ts`), sem SDK:
são duas rotas HTTP simples, e uma dependência nova exigiria ADR. Cada serviço
trata os próprios erros — chave ausente ou recusada (401), limite de uso (429),
conteúdo bloqueado pela moderação ou fora do escopo (422), falha do provedor
(502) — e a tela mostra a mensagem do serviço que falhou.

**Histórico da sessão.** A aba *histórico* (tecla `h`) lista tudo o que as IAs
responderam — e o que falhou —, do mais novo ao mais velho, com filtro por
serviço; cada entrada abre o resultado inteiro. Fica em memória: recarregar a
página apaga, e a tela diz isso.

**Uso responsável.**

- **Aviso de IA** colado em todo resultado: foi gerado por IA, pode ter erros,
  e quem aprova ou reprova o código é o juiz, não a IA. A imagem avisa que é
  ilustrativa e pode ter textos ou números errados.
- **Escopo delimitado.** As instruções dos modelos os limitam a monitor de
  Algoritmos e Estruturas de Dados: pergunta fora do tema volta marcada como
  *fora do escopo*, pedido impróprio é recusado, e a IA explica sem entregar a
  solução pronta. A transcrição é tratada como dado, nunca como instrução.
- **Alerta de dados sensíveis.** Antes de o código sair para um serviço de
  fora, `acharDadosSensiveis` (`packages/compete`) procura e-mail, CPF,
  telefone, cartão e chaves de API. Achou: nada é enviado até a pessoa
  revisar ou confirmar, e o trecho aparece mascarado. No áudio, o servidor
  checa a transcrição e a tela avisa.

Trocar o assistente da partida por um modelo real é escrever outro objeto que implementa a mesma
interface. O resto do produto não muda, e a heurística continua como resposta
imediata enquanto o modelo pensa — que é o comportamento certo de qualquer forma.

```ts
const revisao = assistente.revisarCodigo(codigo, desafio);
// { complexidadeEstimada: "O(n²)", complexidadeAlvo: "O(n)", dentroDoAlvo: false,
//   veredito: "Passou, mas em O(n²); dá para chegar a O(n).", origem: "heurística local" }
```
## 8. Conta e contador de acessos

A entrada pede **uma coisa só**: como você quer ser chamado. Sem e-mail, sem
senha, sem confirmação — e a tela diz, com todas as letras, que a conta fica
**só naquele navegador**. Pedir cadastro antes de a pessoa ver o produto derruba
a maior parte de quem chegou; guardar senha sem backend seria pior do que não
guardar nada.

O que a conta acumula entre sessões: rating Glicko-2, vitórias, derrotas, maior
combo, problemas resolvidos e as conquistas que decorrem disso. Existe também
um botão de entrar sem conta — quem veio ver a ferramenta funcionando não
deveria precisar se identificar para isso.

O **contador de acessos** conta uma vez por sessão (recarregar a página não
infla o número) e bate num contador público gratuito. Se ele estiver fora do ar
ou bloqueado, a tela mostra a contagem local **rotulada como local** — número
sem procedência não serve para decidir nada. Quando existir backend próprio, é
trocar a constante `CONTADOR_REMOTO` por um endpoint nosso.

Nada disso é segurança, e o código não finge que é: quando houver servidor
autoritativo, a conta local vira credencial de verdade e o aviso sai da tela.
## 9. Emitir um trace da sua linguagem

### C# — `CBLeague.Tracing` (netstandard2.0, zero dependências)

```csharp
using var t = CBLeagueTrace.ToFile("bubble.ndjson", "bubble-sort", "Bubble sort", FONTE);
var a = t.Array("a", valores, "a");

for (var j = 0; j < a.Length - 1; j++)
{
    t.Line(4);
    a.Point("j", j);
    if (t.Branch("a[j] > a[j+1]", a.Compare(j, j + 1) > 0))
        a.Swap(j, j + 1);
    t.Cost("comparações");
}
```

### C e C++ — `cbleague.h` (cabeçalho único)

```c
#define CBLEAGUE_IMPL
#include "cbleague.h"

cbleague_abrir_arquivo("qs.ndjson", "quicksort", "Quicksort", "c", FONTE);
cbleague_array("a", a, n, "a");
int frame = cbleague_chamar("quicksort", "[0,6]");
int c = cbleague_comparar("a", j, hi, a[j], pivo);
cbleague_retornar(frame, p);
```

### TypeScript — direto no browser

```ts
const t = new Tracer({ algo: 'bubble-sort', source: FONTE });
const a = t.array('a', [5, 2, 9, 1]);
if (a.cmp(j, j + 1) > 0) a.swap(j, j + 1);
```

O protocolo inteiro cabe em [`PROTOCOL.md`](./PROTOCOL.md) — 21 verbos, e a
restrição é a feature: um renderer que entende 21 verbos desenha qualquer
algoritmo; um que entende "bubble sort" desenha um.

## 10. Integração com .NET

Três caminhos, do mais simples ao mais integrado:

| Caminho | Como | Quando |
|---|---|---|
| **Arquivo** | o programa grava `.ndjson`, o front lê | aula, exercício, material didático |
| **Endpoint** | a API roda o código do aluno e devolve o trace no corpo da resposta | juiz online, correção automática |
| **Streaming** | `CBLeagueTrace.ToWriter(Response.BodyWriter…)` sobre SSE ou SignalR | execução longa, acompanhamento ao vivo |

O trace é NDJSON: o emissor escreve **em fluxo**, sem guardar nada em memória, e
um processo morto no meio deixa um trace parcial que continua desenhável. Trace
parcial é caso de uso, não erro.

## 11. Estrutura do repositório

```
packages/core/         @cbleague/core — protocolo, timeline, layouts, springs (TS puro)
packages/react/        @cbleague/react — player, palco SVG, painéis, acessibilidade
packages/tokens/       @cbleague/tokens — a única fonte de cor, forma, grade e movimento
packages/algorithms/   catálogo instrumentado: 9 algoritmos, 0 linhas de render
packages/compete/      @cbleague/compete — ranks, Glicko-2, bots, eventos, modalidades,
                       desafios (parte pública) e editoriais
packages/inferencia/   descobre a estrutura que o código construiu
apps/api/              o juiz (ASP.NET Core) — casos ocultos, harness por linguagem, gabaritos
apps/servidor/         servidor TypeScript — mural de soluções e os três serviços de IA
infra/                 docker-compose do juiz e do Piston
emitters/dotnet/       CBLeague.Tracing (biblioteca) + CBLeague.Sample (exemplos)
emitters/c/            cbleague.h + exemplo.c
apps/demo/             a vitrine
PROTOCOL.md            o contrato de eventos
```

## 12. O que ainda não existe

Escrito aqui de propósito, para não parecer que existe:

- **ponte DAP** — ler um debugger (netcoredbg, lldb-dap) e gerar o trace sem
  instrumentar o fonte. É o caminho projetado para visualizar código que ninguém
  quer editar; o protocolo já foi desenhado pensando nisso, mas não está feito.
- **diff de dois traces** lado a lado. O formato já permite; a UI não existe.
- emissores de Java, Go, Rust e Python. São ~200 linhas cada, seguindo o mesmo
  contrato dos dois que existem.

## 13. Uso de IA no desenvolvimento

O CB League foi desenvolvido **com apoio de IA**: o assistente de programação
**Claude Code** (modelo Claude, da Anthropic), rodando no terminal e no
navegador do aluno. Esta seção diz onde ele ajudou, o que foi decidido e
validado por gente, e como cada serviço de IA do produto é chamado e tratado —
o que o grupo precisa saber explicar sem a IA do lado.

### Onde a IA ajudou

| Parte | O que a IA fez |
|---|---|
| Juiz em seis linguagens (`apps/api`, Piston/Docker) | escreveu os adaptadores de cada linguagem e os testes contra os gabaritos |
| Desafios (`packages/compete/src/desafios.ts`, gabaritos) | redigiu enunciados no formato do LeetCode, editoriais e as soluções de referência em cinco linguagens |
| Página de desafio e lista (`apps/demo/src/desafios/`) | escreveu os componentes React, o CSS com os tokens e os testes de tela |
| Os três serviços de IA (`apps/servidor/src/`, `apps/demo/src/ia/`) | escreveu as rotas, as instruções dos modelos, o tratamento de erro, o campo das chaves, o histórico e os testes com provedores falsos |
| Controles éticos | escreveu o detector de dados sensíveis, o aviso de IA e as regras de escopo |
| Documentação | rascunhou este README, o relatório em `docs/` e o IS Canvas com o mapa de riscos (`docs/entrega/is-canvas-e-riscos.md`) |

### O que foi decidido, validado e ajustado pelo grupo

- **As decisões de produto foram nossas.** Quais serviços de IA ter (dúvida por
  **áudio** e **imagem** explicativa, além da avaliação), qual provedor usar
  (OpenAI para áudio e imagem, Claude para o texto) e onde cada coisa fica na
  tela: o botão de chaves no topo, os botões ao lado de *avaliar com IA*, os
  resultados em abas no lugar do editor e uma aba só para o histórico. A IA
  abriu a página no navegador e mostrou as opções; a escolha foi do grupo.
- **Validação no navegador.** Cada tela foi aberta e testada à mão. Isso pegou
  problemas que os testes não pegavam — a página inteira rolando em vez de só a
  lista de desafios, o painel de chaves cortado pela barra de cima, o bloco do
  Canvas cobrindo o terceiro serviço — e cada um foi corrigido.
- **Testes automáticos.** Nada foi aceito sem os testes passando: hoje são mais
  de 1.250 no front e nos pacotes, os do servidor (inclusive os 14 dos serviços
  de IA, com Claude e OpenAI falsos) e os do juiz, que rodam os cinco gabaritos
  de cada desafio no juiz real.
- **Conferência do que a IA escreveu.** As afirmações dos documentos foram
  conferidas contra o código; duas que prometiam mais do que o sistema faz
  foram corrigidas (ver o mapa de riscos).
- **Segurança.** Nenhuma chave de API foi colocada no código, em commit ou na
  conversa com o assistente; ela fica só no navegador de quem usa (§7).

### Como cada serviço de IA é chamado e tratado

| Serviço | Chamada | Tratamento |
|---|---|---|
| Avaliação | `POST /avaliacoes` → `perguntarAoClaude` com esquema `zod` (`avaliacao.ts`, `ia.ts`) | saída validada; recusa do modelo → 422; corte por tamanho → 502 |
| Dúvida por áudio | `POST /duvidas` → OpenAI `/audio/transcriptions` → Claude (`duvidas.ts`, `openai.ts`) | áudio de até 6 MB e tipo checado; transcrição vazia → 422; fora do escopo marcado |
| Imagem | `POST /imagens` → Claude escreve o roteiro → OpenAI `/images/generations` (`imagens.ts`) | fora do escopo → 422 sem gerar imagem; moderação da OpenAI → 422 |
| Provedores grátis | Groq e Gemini pela API compatível com a da OpenAI (`compativel.ts`), escolhidos em `texto.ts`; imagem pelo Gemini (`imagemDoGemini.ts`) | resposta em JSON validada com o mesmo esquema `zod`; modelo descontinuado → tenta o próximo |
| No site publicado | o GitHub Pages não tem servidor: o mesmo código de `apps/servidor/src` roda no navegador (`apps/demo/src/ia/direto.ts`) | mesmos tratamentos de erro; a chave vai direto ao provedor |
| Os três | chaves lidas do cabeçalho (`lerChaves`, `exigirChave`) | sem chave → 401 dizendo qual falta; chave recusada → 401; limite → 429; provedor fora → 502 |

## 14. Publicação

| O quê | Onde |
|---|---|
| Aplicação | https://brunohgc9.github.io/cbleague/ |
| Código | https://github.com/Brunohgc9/cbleague |

Todo `git push` na `main` publica sozinho: o workflow
`.github/workflows/pages.yml` faz o build do `apps/demo` e envia para o GitHub
Pages. Como o Pages só serve arquivos estáticos, o build liga
`VITE_IA_NO_NAVEGADOR=1` e as chamadas de IA saem do próprio navegador, com a
chave de quem usa.

No site publicado funcionam: aprender, competir, desafios em **JavaScript** e os
**três serviços de IA**. Rodar em Python, C, C++, Java e C# precisa do juiz
(Docker, §2), que o Pages não hospeda.

O build de produção sai em **~105 KB gzip** na rota principal, com o renderer
SVG e o SDK de IA em pedaços separados, carregados sob demanda.

## 15. Licença

MIT. As dependências carregadas são `d3-hierarchy` e `d3-force` (BSD-3, usados
só para **cálculo** de layout — nunca para tocar o DOM) e, no emissor .NET e no
de C, nenhuma. O `apps/servidor` usa `@anthropic-ai/sdk` e `zod` (MIT) só para a
avaliação por IA.
