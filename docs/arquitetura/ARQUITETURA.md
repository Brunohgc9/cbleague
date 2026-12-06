# CBLeague — Arquitetura-alvo

> **Reconciliação (2026-11-05).** Esta proposta foi escrita **sem ler** `docs/interno/origem/`. Duas correções: (1) a preferência por .NET na origem (`origem/ADR-002`) se justifica por **competência do time**, não por motivo pessoal; (2) faltam aqui os módulos Identity (contas próprias), Progress (FSRS por padrão), Scoring e o transporte SignalR atrás de `IMatchTransport`. Mapa completo: `docs/interno/vault/decisoes/OR-origem-e-divergencias.md`.

> **Estado:** proposta para decisão · **Autor:** revisão de arquitetura sem os vieses do projeto · **Data:** 2026-11-03
>
> Este documento responde a uma pergunta: *se eu começasse o backend hoje, com o
> que o produto já provou e sem herdar nenhuma decisão por inércia, o que eu
> construiria?* As decisões que contradizem o `AGENTS.md` estão marcadas, com o
> custo de cada uma. **Nada aqui foi implementado.** É para você aprovar, cortar
> ou trocar.

---

## 0. Resumo em um minuto

**O que construir:** um **monólito modular** com **servidor autoritativo** para
as partidas, mais **um único serviço separado**: o juiz, num domínio de segurança
isolado. Dados em **PostgreSQL** (verdade) + **Redis** (efêmero) + **object
storage** (blobs imutáveis). Tempo real por **WebSocket**. Autenticação **de
terceiros**, nunca própria.

**O que muda em relação ao que existe:**

| # | Hoje | Alvo | Por quê |
|---|---|---|---|
| 1 | O cliente diz quantos casos passaram (`submeter(passados)`) | O **servidor** julga e o motor só registra o veredito | Numa partida ranqueada, confiar no cliente é trapaça de uma linha |
| 2 | 44 casos ocultos (26 + 18) e 13 gabaritos (7 soluções + 6 códigos corretos da caça) no bundle do navegador | Só no servidor | "Caso oculto" que está no devtools não é oculto |
| 3 | Casos de teste escritos duas vezes (TS e C#) | Uma fonte, versionada, com parte pública e parte privada | Duas fontes divergem em silêncio |
| 4 | Conta, rating e ranking em `localStorage` | PostgreSQL | Limpar o navegador apaga o rating; e rating no cliente é rating falsificável |
| 5 | Backend em C# (decisão D2) | **TypeScript** no núcleo — *decisão sua, ver §4.2* | O motor de partida, o Glicko-2 e 579 testes já são TypeScript e precisam rodar no servidor |
| 6 | — | Sem P2P | Economiza ~US$ 1–10/mês e custa a integridade do ranking (ver §7) |

**O que eu NÃO construiria agora:** Kafka, Kubernetes, microsserviços, CQRS
completo, multi-região, blockchain, P2P. Cada um tem o gatilho que o justificaria
em §9.

**A decisão que é sua e que eu não deveria tomar sozinho:** a linguagem do
núcleo (§4.2). A recomendação técnica é TypeScript; o motivo para escolher C# é
legítimo e pessoal. As duas rotas estão custeadas.

---

## 1. Os vieses que removi

Você pediu para tirar os seus. Os meus entram na mesma conta, e é justo listá-los:

| Viés | Origem | Como ele distorcia |
|---|---|---|
| **V1 — .NET por default** | D2, escrita no `CLAUDE.md` no primeiro dia | A decisão nunca foi comparada com alternativa. Ela também serve um objetivo pessoal seu (aprender .NET), que é válido, mas é critério de carreira e não de arquitetura |
| **V2 — Custo afundado** | `apps/api` tem 1.010 linhas e 41 testes | O trabalho existe e funciona; isso não é argumento para o próximo passo |
| **V3 — "O produto é uma demo"** | Tudo nasceu local, sem servidor | A arquitetura atual é a de um protótipo, e foi bem desenhada **como protótipo**. Servir 10 mil pessoas é outro problema |
| **V4 — Confiar no cliente** | A SPEC-002, que eu escrevi | O motor de partida recebe `passados` do cliente. Funciona na demo e não sobrevive ao primeiro jogador mal-intencionado |
| **V5 — Arquitetura de vitrine** | Todo desenho "de grande empresa" | Kafka, Kubernetes e microsserviços impressionam e custam. Para uma pessoa mantendo o produto, a arquitetura grande **é** o risco |

O critério que usei no lugar: **a menor arquitetura que torna o ranking
honesto e aguenta o próximo degrau de escala**, com o gatilho explícito de
quando crescer.

---

## 2. O que dirige a arquitetura

Não é a lista de funcionalidades. São quatro propriedades.

**P-1 — O resultado de uma partida ranqueada tem que ser verdadeiro.** Rating é a
moeda do produto. Se um jogador consegue forjar "12 de 12 casos", o ranking
inteiro perde valor, e o produto é um jogo competitivo. Isso decide o juiz, o
motor autoritativo e o que pode estar no navegador.

**P-2 — Executar código de desconhecidos é a superfície de ataque.** Todo o resto
do sistema é CRUD e mensagens. O juiz é o único lugar onde um erro vira
comprometimento de infraestrutura.

**P-3 — A partida é pequena, curta e determinística.** Duas a quatro pessoas, oito
minutos, eventos de poucas centenas de bytes, e o motor já é reproduzível por
semente. Isso torna o tempo real **barato** — e é o argumento contra
sobre-engenharia nele.

**P-4 — O motor já existe em TypeScript e é o mesmo no cliente e no servidor.**
`partida.ts`, `resultado.ts` e `glicko.ts` foram escritos sem React e sem DOM
justamente para rodar dos dois lados. É a propriedade mais valiosa da base atual
e a que mais pesa na escolha de linguagem.

### Metas, com números (premissas minhas — valide)

| Fase | Jogadores/mês | Simultâneos (pico) | Partidas/dia | Submissões/dia |
|---|---|---|---|---|
| 1 — Piloto em sala | 1 mil | 50 | 500 | 6 mil |
| 2 — Aberto | 20 mil | 500 | 5 mil | 60 mil |
| 3 — Escala | 200 mil | 5 mil | 50 mil | 600 mil |

| Requisito | Meta |
|---|---|
| Evento de placar (servidor → cliente) | p95 < 300 ms. Não é jogo de reflexo |
| Submissão → veredito | p95 < 6 s (JS/Python) · < 12 s (linguagens compiladas) |
| Disponibilidade | 99,5% na fase 1 (≈ 3,6 h/mês) · 99,9% na fase 3 |
| Partida em curso sobrevive à queda de um nó | **sim** — snapshot + log reproduzível |
| Perda de dados aceitável (RPO) | ≤ 5 min (Postgres com recuperação a ponto no tempo) |
| Tempo para voltar (RTO) | ≤ 1 h na fase 2 |
| Custo de infraestrutura | fase 1 ≤ US$ 150/mês (estimativa, §8) |

---

## 3. Visão de componentes

```mermaid
flowchart LR
  subgraph B[Navegador]
    SPA["SPA React<br/>motor de visualização (TS)"]
    WK["Web Worker<br/>execução local de JS/Python<br/><b>só feedback — nunca é veredito</b>"]
  end

  CDN["CDN estático<br/>app + conteúdo PÚBLICO"]

  subgraph N["Núcleo — monólito modular (um deploy)"]
    API["API HTTP"]
    RT["Tempo real (WebSocket)"]
    CTA["Contas e perfil"]
    PAR["Partidas<br/>motor autoritativo"]
    MM["Matchmaking"]
    RAT["Rating Glicko-2"]
    SUB["Submissões<br/>orquestrador do juiz"]
    CON["Conteúdo"]
    IA["Gateway de IA"]
  end

  PG[("PostgreSQL<br/>fonte da verdade")]
  RD[("Redis<br/>efêmero")]
  OS[("Object storage<br/>blobs imutáveis")]
  Q[["Fila de julgamento"]]
  IDP["Provedor OIDC<br/>(terceiro)"]
  LLM["API de LLM<br/>(terceiro)"]

  subgraph J["DOMÍNIO ISOLADO — sem rede de entrada, sem credenciais do núcleo"]
    W["Workers do juiz"]
    SB["Sandbox<br/>isolate → microVM"]
  end

  SPA -- "HTTPS" --> CDN
  SPA -- "REST + WS" --> API
  SPA <-- "WS" --> RT
  SPA -.-> WK
  API --> CTA & CON & SUB
  RT --> PAR
  PAR --> RAT
  MM --> PAR
  CTA --> IDP
  IA --> LLM
  N --> PG
  N --> RD
  N --> OS
  SUB -- "enfileira" --> Q
  Q -- "o worker PUXA" --> W
  W --> SB
  W -- "veredito" --> Q
  W -. "casos privados<br/>(URL assinada, curta)" .-> OS
```

**Duas coisas que o diagrama diz e valem ser lidas devagar.** O juiz **puxa** o
trabalho da fila — não existe seta do núcleo para ele. Se o núcleo for
comprometido, não há caminho de rede até o juiz; se o juiz for comprometido, ele
não tem credencial de nada além de uma fila e uma URL assinada que expira. E o
Web Worker do navegador aparece **tracejado**: ele continua existindo, para a
visualização e para a prática, mas nada que ele calcula entra no ranking.

### Fluxo de uma submissão ranqueada

```mermaid
sequenceDiagram
  autonumber
  participant C as Navegador
  participant A as Núcleo (Partidas)
  participant Q as Fila
  participant W as Worker do juiz
  participant S as Sandbox

  C->>A: submeter(código, partidaId)  [WS ou POST]
  A->>A: valida janela de espera + limite por conta
  A->>Q: enfileira {hash(código), desafio@versão}
  A-->>C: aceita (aguardando veredito)
  Q->>W: entrega o trabalho (pull)
  W->>W: cache por hash(código, versão)? sim → pula
  W->>S: executa com limites (tempo, memória, SEM rede)
  S-->>W: resultados por caso
  W->>Q: veredito {passou[], tempos[]}
  Q->>A: veredito
  A->>A: motor.registrar(veredito)  ← aqui o placar anda
  A-->>C: caso-passou ×N, estado do adversário (WS)
```

O passo 11 é a mudança central: **o motor deixa de receber `passados` do cliente e
passa a receber um veredito assinado pelo juiz.** O resto do motor, incluindo a
monotonicidade do placar e o desempate, não muda uma linha.

---

## 4. As decisões, uma por uma

### 4.1 Estilo: monólito modular, não microsserviços

| | Monólito modular | Microsserviços |
|---|---|---|
| Consistência entre partida, rating e perfil | Uma transação | Saga ou consistência eventual |
| Quem opera | 1 pessoa | 1 pessoa × N serviços |
| Custo fixo mensal | 1 deploy | N deploys, N pipelines, N dashboards |
| Evolução | Módulos com fronteira clara; extrai-se um depois | Fronteira já paga, mesmo errada |

**Escolha: monólito modular**, com **uma** exceção deliberada, o juiz, porque ele
é um *domínio de segurança*, não um domínio de negócio. Ele é separado por causa
do risco, não do tamanho.

Os módulos têm fronteira de código (cada um expõe uma interface e esconde o
banco) para que extrair um deles seja mecânico. O primeiro candidato natural é
o **tempo real**, e o gatilho é medido: quando o custo de manter conexões
abertas começar a competir com o de atender requisições HTTP no mesmo processo
(ver §9).

### 4.2 Linguagem do núcleo — **a decisão que é sua**

Esta é a única decisão em que eu contradigo o `AGENTS.md` (D2: "ASP.NET Core
para o backend"), então ela leva o argumento inteiro.

**O argumento a favor de TypeScript:**

O servidor autoritativo precisa executar **a mesma lógica** que o cliente já
executa: o motor de partida, o cálculo de rating, o pareamento por janela, a
semente determinística, a ordenação de desempate. Está tudo escrito, testado
(579 testes) e — de propósito — sem dependência de UI. O comentário de abertura
de `partida.ts` registra a intenção: o arquivo foi escrito para rodar também no
servidor *"no dia em que o servidor virar a autoridade"*. Esse dia é este.

Em C#, existem dois caminhos, e os dois são mais caros:

1. **Portar** `partida.ts` (567 linhas), `resultado.ts` (132), `glicko.ts` (170),
   `jogadores.ts` (290) e `eventos.ts` (168) — **cerca de 1.300 linhas** — e
   **mantê-los sincronizados para sempre**. Cada regra nova do
   motor passa a ser duas implementações e um teste de conformidade entre elas.
2. **Não portar**, e deixar o cliente com o motor que ele usa para prever e o
   servidor com outro. É o caminho em que as duas telas discordam do placar, e
   ninguém sabe qual está certa.

**O argumento a favor de C#:** tipagem forte (TypeScript `strict` empata),
desempenho (irrelevante nesta escala: o gargalo é o juiz, não o servidor de
partida), maturidade corporativa (não é um critério deste produto) e —
disclosure — **o seu objetivo de aprender a stack**. Esse último é um motivo
real e não deve ser descartado por ser pessoal; só não deve ser vendido como
argumento de arquitetura.

**Recomendação técnica: TypeScript** (Node, com Fastify ou NestJS). **Se você
preferir C#**, o caminho é viável e está custeado:

| | TypeScript | C# / ASP.NET Core |
|---|---|---|
| Motor de partida | Reaproveitado, 0 linhas novas | Portar ~1.300 linhas + testes |
| Conformidade com o cliente | Automática (é o mesmo código) | Teste *golden-master*: o TS gera logs a partir de sementes, o C# tem que reproduzi-los byte a byte, no CI, para sempre |
| Tempo real | `ws` ou uWebSockets + Redis | **SignalR** (muito bom; é o melhor argumento a favor) |
| Estimativa de esforço do núcleo | 1× | ~1,6–2× (a diferença é o porte e a conformidade) |
| Manutenção contínua | 1 base de regras | 2 bases de regras |

**E o `apps/api` que já existe?** É só o juiz: 3 endpoints, sem banco, fala com o
Piston. Ele pode **ficar em C#** sem prejuízo, porque o juiz é um serviço isolado,
fino e estável, e a linguagem de um serviço assim importa pouco. O custo real do
que existe hoje não é a linguagem: é o `CatalogoDeDesafios.cs`, que duplica os
casos de teste (§4.7).

### 4.3 Dados: relacional para a verdade, o resto onde cabe

```mermaid
flowchart TB
  subgraph PG["PostgreSQL — fonte da verdade"]
    direction LR
    a["contas e perfis"]
    b["rating (por conta)"]
    c["partidas e participantes"]
    d["submissões (metadados)"]
    e["conquistas"]
    f["conteúdo: desafios, lições"]
  end
  subgraph RD["Redis — efêmero; pode ser perdido"]
    direction LR
    g["fila do matchmaking"]
    h["ranking: sorted sets"]
    i["presença"]
    j["estado quente da partida"]
    k["limites de taxa"]
  end
  subgraph OS["Object storage — imutável"]
    direction LR
    l["código submetido"]
    m["log de eventos da partida<br/>(NDJSON, é o replay)"]
    n["traces"]
    o["casos privados"]
  end
```

**Por que relacional como verdade.** O que o produto guarda é relacional por
natureza: uma partida tem participantes; cada participante tem submissões e uma
variação de rating; o rating de N pessoas tem que mudar **juntos ou nenhum**
quando a partida fecha (transação); o perfil agrega conquistas e histórico (junção);
o ranking é uma consulta ordenada. Integridade referencial e transação são o que
impede "rating atualizado, partida não registrada" — uma classe de defeito que no
mundo de documentos vira reconciliação manual.

**Por que não um banco de documentos (Mongo, Cosmos, Dynamo).** Não há padrão de
acesso aqui que seja *um documento grande lido por chave* e que precise de
escrita horizontal. O que é semi-estruturado — a definição de um desafio, o
payload de um evento — cabe em `JSONB`, no mesmo Postgres, sem uma segunda
superfície operacional. Adicionar um banco de documentos hoje compra
flexibilidade que o produto não pediu e cobra backup, monitoramento, esquema
implícito e custo.

**Onde o não-relacional entra, e por quê:**

| Armazenamento | O que guarda | Por que ali |
|---|---|---|
| **Redis** | fila do matchmaking (sorted set por rating), ranking (ZSET), presença, estado quente da partida, limites de taxa, pub/sub entre nós | Tudo que é efêmero, de baixíssima latência, e que pode ser reconstruído |
| **Object storage** | código submetido, log de eventos da partida, traces, casos privados | Blobs imutáveis, baratos, com regra de expiração. O **log da partida é o replay** — e como o motor é determinístico, ele é auditável |
| **Analítico** (depois) | eventos de produto | Quando o volume justificar (~dezenas de milhões de linhas): ClickHouse ou BigQuery. Antes disso, uma tabela particionada por mês no Postgres basta |

**Event sourcing?** Não como arquitetura. O que fica é a parte barata e valiosa:
**o log de eventos de cada partida é guardado como registro**, porque o motor já
o produz e porque ele torna a partida reproduzível e auditável. Não há CQRS, não
há reconstrução de agregados a partir de eventos, não há broker. Seria
arquitetura de vitrine (V5).

#### Modelo de dados (alto nível)

```mermaid
erDiagram
  CONTA ||--|| PERFIL : tem
  CONTA ||--o{ RATING : possui
  CONTA ||--o{ PARTICIPACAO : joga
  PARTIDA ||--|{ PARTICIPACAO : reune
  PARTIDA }o--|| DESAFIO_VERSAO : usa
  PARTICIPACAO ||--o{ SUBMISSAO : faz
  CONTA ||--o{ CONQUISTA_DESBLOQUEADA : ganha
  DESAFIO ||--|{ DESAFIO_VERSAO : versiona

  CONTA { uuid id PK
          text provedor_sub
          text apelido
          timestamptz criada_em }
  RATING { uuid conta_id FK
           text modo
           real rating
           real rd
           real volatilidade }
  PARTIDA { uuid id PK
            text modo
            bigint semente
            timestamptz iniciou_em
            text fim_tipo
            text log_ref }
  PARTICIPACAO { uuid partida_id FK
                 uuid conta_id FK
                 int casos_passados
                 int tentativas
                 real delta_rating }
  SUBMISSAO { uuid id PK
              text hash_codigo
              text linguagem
              text veredito
              int casos_passados
              int tempo_ms }
```

Duas decisões de produto escondidas aqui, e elas são suas: **rating por modo ou
único** (o diagrama assume por modo; muda uma coluna), e se a **identidade é
persistente para visitantes** (§4.5).

### 4.4 Tempo real: WebSocket, com uma ressalva honesta

**Padrão.** Cada partida é um **ator de escritor único**: um objeto em memória,
num nó, dono do estado daquela partida. Ele recebe submissões e vereditos,
chama o motor, emite eventos. Estado quente em Redis a cada evento (snapshot +
índice do log). A sala é encontrada por `partidaId` (registro de salas em Redis).
Um nó que cai perde só as partidas que ele segurava, e elas retomam de outro nó a
partir do snapshot.

**Reconexão.** O cliente reenvia o último índice de evento que viu; o servidor
devolve o resto do log. Isso é de graça porque o log existe e é determinístico.

**Entre nós.** Redis pub/sub (ou Streams) como *backplane*, com afinidade de sessão
por `partidaId`.

| Opção | Veredito |
|---|---|
| **WebSocket** (`ws`/uWebSockets, ou **SignalR** se C#) | **Escolhida.** Bidirecional, presença e *heartbeat* naturais, reconexão com retomada |
| **SSE + HTTP POST** | **Rejeitada, mas viável na fase 1.** As ações do cliente são raras (submeter, desistir) e o servidor só empurra placar. É mais simples de operar (atravessa qualquer proxy, sem afinidade). Rejeitei por presença, por espectadores e porque a troca depois custa mais que a escolha agora. Se você quiser a fase 1 mais barata, é um corte legítimo |
| **gRPC-Web / WebTransport** | Rejeitadas. Maturidade de navegador e ferramental piores, sem ganho para o volume |
| **Polling** | Rejeitada: latência de placar pior e carga de requisição maior que uma conexão aberta |

**Números (premissas):** um evento ≈ 150 B; uma partida de 8 min com 2 jogadores
move ≈ 50 KB contando *heartbeats*. 5 mil partidas/dia ≈ 250 MB/dia ≈ **7,5 GB/mês**.
Uma conexão aberta custa na ordem de 10–20 KB de memória; 10 mil conexões ficam
em torno de 100–200 MB num processo. **O tempo real deste produto é barato.**
Esse fato é o que decide a questão do P2P (§7).

### 4.5 Identidade: terceirizada, nunca própria

Não escrever autenticação. **Provedor OIDC** (Auth0, Clerk, Cognito, Entra ID, ou
Keycloak auto-hospedado, o que o orçamento preferir) com JWT de vida curta e
*refresh*. O produto armazena só o `sub` do provedor e o apelido.

- **Visitante** continua existindo: sessão anônima, sem rating persistente, que
  pode virar conta mantendo o histórico daquela sessão.
- **LGPD.** O público é universitário, mas pode incluir menores. Minimizar dados
  pessoais (apelido, sem e-mail obrigatório se o provedor permitir login social),
  endpoint de exclusão de conta, base legal documentada. **É requisito, não
  detalhe**, e muda o que se pode logar.
- O que hoje chamamos de "conta" (nome em `localStorage`) vira **só um perfil de
  visitante**.

### 4.6 O juiz: um domínio de segurança, não um serviço

**Princípios** (o que o `docker-compose.yml` atual já acerta e o que falta):

| Princípio | Estado hoje | Alvo |
|---|---|---|
| Sem rede para o código do usuário | ✅ `Piston` sem rede externa | Mantido |
| O juiz não tem credencial do núcleo | — (não há núcleo ainda) | Obrigatório: só fila + URL assinada |
| O trabalho é **puxado**, nunca empurrado | ❌ a API chama o Piston direto | Fila com *pull* pelos workers |
| Sandbox por execução, descartável | ✅ `isolate` | Fase 3: microVM (Firecracker) ou gVisor |
| Veredito por caso, assinado | ❌ | O motor só aceita veredito com origem verificável |
| Casos privados só aqui | ❌ (estão no bundle — §4.7) | Nunca saem do domínio do juiz |

**Ranqueado sempre re-julga no servidor.** O Web Worker do navegador continua
rodando o código para visualizar e para a prática; **só o veredito do juiz entra
no placar**. Isso custa computação — e é o único lugar onde esse produto gasta
dinheiro de verdade (§8) — mas é o preço de o ranking existir.

**Contenção de custo e abuso:**

- **Cache por `hash(código, desafio@versão, linguagem)`.** Resubmeter o mesmo
  código não executa de novo. O custo cai exatamente onde o abuso aconteceria.
- **Limite por conta e global**, com o veredito `juiz-indisponivel` (que já existe
  no contrato da SPEC-001) como válvula: sob carga, a fila recusa, não degrada.
- **Prática não-ranqueada** pode usar a execução local e custar **zero** de juiz.
  Só a partida ranqueada e a submissão final de um desafio contam.
- **Pool aquecido** de sandboxes por linguagem para cumprir p95 < 6 s; JavaScript
  e Python sobem em centenas de ms, C# e Java são os caros (compilação).

**Escolha de motor, sem viés:** **Piston** continua certo para a fase 1 (MIT, usa
`isolate`, já provisionado). Judge0 foi descartado na SPEC-001 por AGPL e histórico
de CVE, e o argumento se mantém. Para a fase 3, microVMs (Firecracker, via um
provedor gerenciado de sandboxes ou auto-hospedado) dão isolamento de kernel
próprio por execução, que é o que se quer quando o público for hostil.

### 4.7 Conteúdo: uma fonte, duas metades

Hoje existe o problema da seção 0: casos em TS **e** em C#, e o bundle inteiro
no navegador. A correção é uma só: **conteúdo é dado versionado**, validado por
JSON Schema, e cada desafio tem **duas metades**:

| Metade | Contém | Vai para |
|---|---|---|
| **Pública** | enunciado, assinatura, exemplos, casos visíveis, dificuldade, tags | CDN, no bundle do navegador |
| **Privada** | casos ocultos, solução de referência, código `correto` da caça, causas certas | **Só** o servidor / juiz |

O que isso resolve de uma vez: os 44 casos ocultos e os 13 gabaritos que hoje
qualquer pessoa lê no devtools; a duplicação TS/C#; e o versionamento (uma
partida registra `desafio@versão`, então corrigir um caso não reescreve a
história). A conversão entre "argumentos de função" (TS) e "stdin/stdout" (C#,
Piston) vira um **adaptador gerado**, não duas listas escritas à mão.

**O que o modo caça tem de específico:** o `correto`, a linha do defeito e a causa
certa são exatamente o gabarito. Na caça ranqueada, **o palpite vai ao servidor e
o servidor responde certo/errado** — o gabarito nunca desce. O que hoje funciona
no cliente para a demonstração passa a ser uma chamada de rede, e o motor da caça
(`CacaAoBug`) já está estruturado para isso: ele só precisa que `conferir()` seja
remoto.

### 4.8 Contratos entre as camadas

O trace já é o contrato do visualizador. Estender o princípio: **um esquema por
fronteira, tipos gerados dele.**

| Fronteira | Contrato |
|---|---|
| Visualizador ↔ qualquer linguagem | JSON Schema do trace (já existe, 21 verbos) |
| Navegador ↔ API | OpenAPI |
| Navegador ↔ tempo real | AsyncAPI (as mensagens do WebSocket) |
| Núcleo ↔ juiz | Esquema do trabalho e do veredito |
| Conteúdo | JSON Schema do desafio, nas duas metades |

Em TypeScript, o esquema é a fonte (Zod ou TypeBox) e a validação em tempo de
execução vem junto; em C#, gera-se do JSON Schema.

### 4.9 IA: no servidor, rotulada, fora do caminho crítico

Um módulo **Gateway de IA** dentro do núcleo: chave só no servidor, **orçamento
por usuário**, cache por pergunta normalizada, versão do prompt gravada, provedor
abstraído. Regras que já são do produto e continuam: nunca no caminho do ranking,
sempre rotulada como opinião, o determinístico vence quando os dois falam
(ADR-014, ainda não escrita). **Defesas que a versão no navegador não tinha:**
injeção de prompt via código do usuário (o código é *dado*, nunca instrução) e
abuso de custo (limite duro por conta).

### 4.10 Operação

| Tema | Decisão |
|---|---|
| Observabilidade | OpenTelemetry para métricas, *traces* e logs estruturados; o destino (Grafana Cloud, Azure Monitor, Datadog) se escolhe pelo preço, não pela tecnologia |
| Métricas que importam | submissão→veredito p95; latência de evento de placar p95; profundidade da fila do juiz; taxa de `juiz-indisponivel`; **deriva de rating** (soma dos deltas por partida deveria ser ≈ 0) |
| Hospedagem, fase 1 | PaaS de contêiner (Fly.io, Azure Container Apps, Railway…) + Postgres e Redis gerenciados + front em CDN. **Não** Kubernetes |
| Hospedagem do juiz | Máquinas dedicadas, **sub-rede separada**, sem rota para o banco. Spot onde der |
| Infra como código | Terraform/OpenTofu desde o primeiro dia **para o juiz** (é onde errar custa mais); o resto pode vir depois |
| Ambientes | dev, staging, produção. Staging com um juiz de verdade |
| Migrações | só para frente, versionadas, executadas no deploy |
| Backup | Postgres com recuperação a ponto no tempo; teste de restauração **agendado**, porque backup nunca restaurado não é backup |
| Pipeline | GitHub Actions; o CI roda os 579 testes + a suíte de conformidade do motor |

### 4.11 Segurança — modelo de ameaças

| # | Ameaça | Mitigação | Onde |
|---|---|---|---|
| T1 | Fuga da sandbox / execução remota no juiz | Sem rede, `isolate` → microVM, juiz sem credencial do núcleo, sub-rede própria | §4.6 |
| T2 | **Forjar o resultado** de uma partida | Veredito só do juiz; rating só no servidor; log reproduzível por semente | §3 |
| T3 | **Vazar casos ocultos / gabarito** | Metade privada do conteúdo nunca sai do servidor | §4.7 |
| T4 | Negação de serviço por submissão em massa | Limite por conta e global, cache por hash, fila que recusa | §4.6 |
| T5 | Tomada de conta | Provedor OIDC, JWT curto, sem senha própria | §4.5 |
| T6 | Raspagem de ranking / dados pessoais | Limite de taxa, perfil público mínimo, LGPD | §4.5 |
| T7 | Injeção de prompt / abuso de custo de LLM | Código como dado, orçamento por conta | §4.9 |
| T8 | XSS via apelido ou código renderizado | CSP estrita, nada de `innerHTML`; o visualizador desenha SVG a partir de dados | front |
| T9 | Cadeia de suprimentos | Lockfile, ADR para cada dependência (já é regra), varredura no CI | processo |
| T10 | Vazamento de segredo | Gerenciador de segredos do provedor; **nunca** chave no front (a regra que já existe) | §4.9 |
| T11 | Colusão / smurfing no ranking | Sinais comportamentais **para revisão humana**, nunca punição automática (D5) | produto |

O **T2 é o que muda o produto**, e é por isso que ele aparece no resumo. Todos os
outros são higiene de qualquer sistema; este é a diferença entre um jogo e uma
demonstração.

---

## 5. O que existe hoje → onde cai

| Hoje | Destino |
|---|---|
| `packages/core`, `inferencia`, `visual`, `pixel`, `react`, `algorithms`, `tokens` | **Ficam.** São o front e o motor; nenhum depende de servidor |
| `packages/compete`: `partida`, `resultado`, `glicko`, `jogadores`, `eventos`, `aleatorio` | **Passam a rodar também no servidor** (mesmo código). No cliente viram só previsão/visualização |
| `packages/compete`: `desafios.ts`, `caca.ts` | **Dividem-se**: metade pública fica; metade privada sai do bundle (§4.7) |
| `packages/compete/conta.ts` + `localStorage` | Substituído pelo módulo Contas + OIDC; fica só o perfil de visitante |
| `apps/api` (C#) | Continua como **juiz**, atrás de fila, sem catálogo próprio de casos |
| `infra/docker-compose.yml` | Vira a base do ambiente de desenvolvimento do juiz |
| 579 testes | Rodam no CI e passam a incluir a suíte de **conformidade** cliente↔servidor |

---

## 6. Faseamento, com critério de saída

Cada fase entrega algo que **já vale sozinho** e tem um critério mensurável para
poder dizer que acabou.

### Fase 0 — Fechar as brechas do que existe *(1–2 semanas)*

- Ligar o juiz à tela de desafios (hoje só JavaScript executa).
- **Tirar a metade privada do bundle.** Isto não depende de backend novo: é uma
  decisão de build, e é o que mais urgentemente contradiz uma regra declarada.
- Partir `desafios.ts`/`caca.ts` em público/privado, gerando o `CatalogoDeDesafios`
  do juiz a partir da mesma fonte.
- **Critério de saída:** `grep` por casos ocultos e soluções no `dist/` retorna
  vazio; as 6 linguagens executam e julgam na tela.

### Fase 1 — Contas, rating e histórico no servidor *(3–5 semanas)*

- Núcleo, Postgres, OIDC, módulo de contas, módulo de rating **no servidor**.
- Partida **contra bot** com resultado autoritativo: o servidor julga, o motor
  registra, o rating muda no Postgres.
- Sem tempo real humano ainda. Ranking e perfil passam a ser reais.
- **Critério de saída:** limpar o navegador não apaga o rating; adulterar o
  cliente não consegue alterar um resultado (testado de propósito).

### Fase 2 — Duelo humano em tempo real *(4–6 semanas)*

- WebSocket, matchmaking por janela de rating, ator de partida, reconexão.
- Redis para fila, presença e estado quente.
- **Critério de saída:** uma partida sobrevive à queda e reinício do nó que a
  segura; p95 de evento de placar < 300 ms medido; 500 simultâneos em teste de
  carga.

### Fase 3 — Escala e profundidade *(contínua, guiada por medição)*

- Trick Towers de 4, espectadores, replay navegável, analítico separado,
  microVMs no juiz, extração do módulo de tempo real *se* o gatilho for atingido.
- **Critério de saída:** o que a medição mandar. Esta fase não tem lista fixa de
  propósito — é onde arquitetura especulativa nasce.

---

## 7. P2P para dividir o custo — avaliação

**Resposta curta:** não compensa, e a parte perigosa não é a técnica, é o
ranking. A ideia tem duas leituras e as duas falham por motivos diferentes.

### 7.1 Leitura A — P2P para o **tráfego da partida**

O que seria: os dois navegadores falam entre si (WebRTC) em vez de passar pelo
servidor.

**O que se economiza.** Já está calculado em §4.4: **~7,5 GB/mês** na fase 2,
**~75 GB/mês** na fase 3. A ~US$ 0,09/GB de saída, isso é **menos de US$ 1** e
**cerca de US$ 7** por mês. O tempo real deste produto é barato porque a partida
é pequena (P-3). Não há o que dividir.

**O que se perde — e cada item é verificável:**

| Risco | Por quê | Fonte |
|---|---|---|
| **Integridade do ranking** | Sem servidor com a palavra final, quem controla um dos pares controla o resultado. Em partida ranqueada, a prática da indústria é um servidor autoritativo | [Gameye](https://gameye.com/glossary/authoritative-server/), [Edgegap](https://edgegap.com/blog/cheaters-peer-to-peer-hosting-an-beginners-guide), [revisão acadêmica de trapaça em jogos em rede](https://espace.curtin.edu.au/handle/20.500.11937/10134) |
| **Exposição de IP** | WebRTC revela endereços ao par — inclusive o de quem usa VPN. O IETF documenta isso como característica do protocolo, não como defeito | [RFC 8828](https://datatracker.ietf.org/doc/rfc8828/) |
| **O relay volta a custar** | Entre ~8% e ~25% das conexões não fecham direto (NAT simétrico, redes móveis e corporativas) e **precisam de um servidor TURN**, que retransmite o tráfego — ou seja, você paga o servidor de qualquer jeito | [BlogGeek.me](https://bloggeek.me/webrtcglossary/turn/), [GetStream](https://getstream.io/resources/projects/webrtc/advanced/stun-turn/) |
| **Sem replay, sem auditoria, sem espectador** | O log de eventos que torna a partida reproduzível é do servidor | §4.3 |
| **Bateria e rede móvel** | Cada par mantém conexão e *ICE*; em celular isso pesa | — |

> **Honestidade sobre as fontes.** A faixa de 8–25% de conexões que precisam de
> TURN vem de blogs de fornecedores e **não** de medição pública rigorosa; ela
> varia com o público. A ligação entre exposição de IP e ataque DDoS contra
> jogadores aparece, nas minhas buscas, sobretudo em guias de prática, e não em
> dados independentes de escala. Os dois pontos que não dependem de nada disso e
> sozinhos decidem são: o ganho é de poucos dólares, e o P2P tira a autoridade
> do ranking.

### 7.2 Leitura B — **computação voluntária**: os usuários emprestam CPU para julgar código

Esta é a leitura em que a economia **seria** real, porque o juiz é onde está o
custo. É também onde a ideia é mais perigosa.

| Problema | Por quê |
|---|---|
| **Executar código de terceiros na máquina de quem não consentiu o risco** | É remote code execution por design, na casa do voluntário. Responsabilidade jurídica e de segurança sobre quem aceitou "ajudar" |
| **Resultado não confiável** | Quem julga é o mesmo universo de quem compete. O voluntário pode dizer "12 de 12" para si mesmo ou para um amigo. A saída clássica (BOINC) é **replicação**: executar cada trabalho em 2–3 voluntários e comparar — o que multiplica a computação por 2–3× e **apaga a economia** |
| **Os casos ocultos chegam ao voluntário** | Para julgar, ele precisa ver os casos. O gabarito deixa de ser privado (T3) |
| **Latência** | Voluntário some no meio do trabalho. O alvo é p95 < 6 s; trabalho voluntário não tem prazo |
| **Escala do problema** | A computação do juiz, na fase 2, é da ordem de **1,4 vCPU médios** (§8). É uma máquina pequena. Montar o ecossistema de voluntários custa mais que a máquina |

**Veredito: não.** O que o P2P tenta resolver — custo de servidor — é pequeno e
já tem solução barata e segura.

### 7.3 O que faz mais efeito no custo, sem abrir mão da integridade

Em ordem de retorno:

1. **A prática roda no navegador, de graça** (já é assim: o Web Worker executa
   JS/Python localmente). O juiz só entra no ranqueado e na submissão final.
2. **Cache por hash** do código: resubmissão idêntica não executa.
3. **Limite por conta** e fila que recusa em vez de escalar sem teto.
4. **Instâncias *spot*** para os workers do juiz: o trabalho é reentrante (se o
   nó some, o item volta para a fila).
5. **Escalar a zero** fora do horário de uso, que em produto educacional é
   previsível (aulas).

### 7.4 "Dividir o custo com os usuários" — se o problema é de caixa

Se a pergunta de fundo é *quem paga isto*, o P2P não responde a ela. Os caminhos
que respondem, e que já cabem na regra de que **recompensa cosmética tem que ser
legível como prova** (a que já está no produto):

- **Licença institucional** (escolas e cursos): o público é naturalmente
  institucional, e uma turma inteira paga menos por aluno do que um aluno
  isolado.
- **Patrocínio ou apoio** de quem quer o produto existindo.
- **Itens cosméticos conquistados** (avatar, título) com opção de apoiar — sem
  vender vantagem competitiva.

Isso é decisão de produto e fica fora deste documento; está aqui porque é a
pergunta que o P2P estava tentando responder.

### 7.5 O único uso defensável de P2P que eu enxergo

Distribuição de **ativos estáticos** (WebTorrent, por exemplo) — e mesmo isso
perde para uma CDN, que é barata, rápida e não depende de pares. **Não há uso de
P2P que eu recomende para este produto.**

---

## 8. Custo — ordem de grandeza

> **São estimativas minhas, não cotações.** Os preços variam por provedor e por
> região, e eu não os verifiquei ao vivo. Use para comparar fases entre si e
> para saber **onde está o dinheiro**, não como orçamento. Valide com a
> calculadora do provedor escolhido antes de assumir qualquer valor.

**Premissas de computação do juiz:** ~2 s de CPU por submissão em média (JS/Python
mais rápidos, compilados mais lentos); 12 submissões por partida (6 por jogador).

| | Fase 1 | Fase 2 | Fase 3 |
|---|---|---|---|
| Submissões/dia | 6 mil | 60 mil | 600 mil |
| CPU de juiz (média) | ~0,14 vCPU | ~1,4 vCPU | ~14 vCPU |
| CPU de juiz (pico, ×8) | ~1 vCPU | ~11 vCPU | ~110 vCPU |
| Tráfego de partida | ~0,75 GB/mês | ~7,5 GB/mês | ~75 GB/mês |

| Item | Fase 1 | Fase 2 | Fase 3 |
|---|---|---|---|
| Núcleo (contêiner) | US$ 10–25 | US$ 40–80 | US$ 150–400 |
| Postgres gerenciado | US$ 10–25 | US$ 40–120 | US$ 200–600 |
| Redis gerenciado | US$ 0–10 | US$ 10–40 | US$ 50–150 |
| Juiz (máquinas dedicadas) | US$ 20–40 | US$ 40–120 | US$ 300–1.000 |
| Object storage + CDN | < US$ 5 | US$ 5–20 | US$ 30–100 |
| Identidade (OIDC) | US$ 0 (faixa gratuita) | US$ 0–50 | US$ 100–500 |
| IA (LLM) | sob demanda, com teto por conta | idem | idem |
| Observabilidade | US$ 0 (faixa gratuita) | US$ 0–50 | US$ 100–300 |
| **Total aproximado** | **~US$ 40–110** | **~US$ 150–500** | **~US$ 1,0–3,0 mil** |

**O que a tabela diz:** o juiz e o banco são o custo. O tráfego de partida é
arredondamento — por isso o P2P não aparece como oportunidade.

---

## 9. O que NÃO construir agora, e o gatilho que mudaria isso

| Não construir | Por quê | Gatilho para reconsiderar |
|---|---|---|
| **Kafka / broker de eventos** | Redis Streams ou o próprio Postgres (*outbox*) dão conta do volume; Kafka é operação cara | Mais de ~10 consumidores independentes do mesmo fluxo, ou retenção/replay de dias como requisito de produto |
| **Kubernetes** | Um núcleo, um juiz e dois armazenamentos não precisam de orquestrador | Mais de ~5 serviços com ciclos de deploy independentes, ou necessidade real de *autoscaling* por perfil |
| **Microsserviços** | Uma pessoa; consistência entre partida/rating/perfil | A equipe passar de ~6–8 pessoas **e** um módulo ter ciclo de vida próprio |
| **CQRS / Event Sourcing completo** | O log por partida já dá o que importa | Necessidade de reconstruir estado histórico de agregados além da partida |
| **Multi-região** | Latência de placar de 300 ms é folgada | Base significativa fora da região, medida |
| **Blockchain / NFT *on-chain*** | O registro assinável (I7) resolve o que o produto precisa sem custo de rede | Demanda real e uma razão que não seja a tecnologia |
| **P2P** | §7 | Nenhum que eu consiga imaginar |
| **Aplicativo nativo** | O navegador já cobre, em 360 px | Dados de uso que mostrem que o navegador é o que impede o uso |
| **Extrair o tempo real do núcleo** | O custo de conexão ainda é pequeno | Conexões abertas competindo por CPU com requisições HTTP no mesmo processo, **medido** |

---

## 10. Riscos e perguntas em aberto

**Decisões que são suas:**

1. **Linguagem do núcleo** (§4.2): TypeScript (recomendado) ou C#. Se C#, aprove o
   teste de conformidade *golden-master* como parte do pipeline.
2. **Rating por modo ou único** (§4.3). Muda uma coluna; muda também o que "ser
   Diamante" significa.
3. **Visitante persistente ou não** (§4.5).
4. **Quem paga** (§7.4) — o P2P era uma resposta a isso, e a pergunta continua
   de pé.
5. **Orçamento mensal** que a fase 1 pode custar. As faixas de §8 são o ponto de
   partida da conversa.
6. **Menores e LGPD**: o público é universitário, mas a base legal e a política
   de exclusão precisam existir antes de abrir.

**Riscos que eu vejo e ainda não têm dono:**

| Risco | Impacto | Mitigação proposta |
|---|---|---|
| Escape de sandbox | Comprometimento de infraestrutura | §4.6; **fazer um *threat model* revisado por quem entenda de segurança antes de abrir ao público** — eu não substituo essa revisão |
| Latência de compilados (C#/Java) acima da meta | Experiência ruim em 2 das 6 linguagens | Pool aquecido; se não bastar, aceitar meta maior para compiladas |
| Deriva de rating (soma dos deltas ≠ 0) | Ranking inflado ou deflacionado em silêncio | Métrica e alerta (§4.10) |
| Cobertura de teste nunca medida | O contrato exige 85% no motor e 100% em rating | Instalar medição antes da Fase 1 — o rating vai para o servidor |
| Uma pessoa operando o juiz | Ponto único de falha humana | Runbook e alerta antes de abrir |

---

*Documento gerado a partir da leitura do repositório em 2026-11-03: `AGENTS.md`,
`CLAUDE.md`, `partida.ts`, `desafios.ts`, `apps/api`, `infra/docker-compose.yml`.
Números de §2 e §8 são premissas e estimativas, marcadas como tal.*
