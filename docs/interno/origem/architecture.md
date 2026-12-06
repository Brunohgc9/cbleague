# Arquitetura geral

**ADRs:** 000, 002, 003, 004, 005, 006

## 1. Visão em camadas

```
┌───────────────────────────────────────────────────────────────────────┐
│  CLIENTE — Next.js 15 · React 19 · TypeScript strict                  │
│  ┌─────────────┬──────────────┬───────────────┬────────────────────┐  │
│  │ Design      │ CodeMirror 6 │ @cbleague/    │ IMatchTransport    │  │
│  │ System      │ (editor)     │ react         │ (SignalR por trás) │  │
│  └─────────────┴──────────────┴───────┬───────┴─────────┬──────────┘  │
│  ┌─────────────────────────────────────▼──────────────┐  │            │
│  │  @cbleague/core — TypeScript PURO, zero framework  │  │            │
│  │  eventos · trace · layout · timeline · springs     │  │            │
│  └─────────────────────────────┬──────────────────────┘  │            │
│  ┌──────────────────────────────▼─────────────┐          │            │
│  │  Web Worker — Tier V                        │          │            │
│  │  Pyodide (Python) · QuickJS-wasm (JS/TS)   │          │            │
│  └─────────────────────────────────────────────┘          │            │
└────────────────────────────┬───────────────────────────────┼───────────┘
                             │ HTTPS/REST                     │ WebSocket
┌────────────────────────────▼───────────────────────────────▼───────────┐
│  BACKEND — ASP.NET Core (.NET 9)                                       │
│  Identity · Catálogo · Progressão+FSRS · Match Orchestrator · Rating   │
│  Submission Gateway (rate limit, quota, fila)   ·   SignalR Hub        │
└────────────────────────────┬───────────────────────────────────────────┘
                             │ fila — nunca chamada direta do browser
┌────────────────────────────▼───────────────────────────────────────────┐
│  JUIZ — Tier J · host isolado, sem rede, container efêmero             │
│  C · C++ · C# · Java · Go · Rust · Python · JavaScript                 │
└────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│  DADOS — PostgreSQL · Redis (backplane, cache, fila) · Object storage  │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. As duas camadas de execução (ADR-003)

| | **Tier V — Visualizado** | **Tier J — Julgado** |
|---|---|---|
| Linguagens | Python, JavaScript/TypeScript | C, C++, C#, Java, Go, Rust + as duas do Tier V |
| Onde roda | Browser, Web Worker | Servidor, sandbox isolado |
| Devolve | Trace de eventos semânticos | Veredito, tempo de CPU, memória, stdout |
| Latência | ~0 | 1-4 s |
| Custo marginal | zero | CPU do container |
| Serve para | **Aprender** | **Competir e provar** |

Consequência de resiliência: **se o juiz cair, o produto de aprendizado continua 100% funcional** (RNF-11). Nunca acople a trilha ao servidor de execução.

Como isso aparece na UI: o seletor de linguagem mostra um ícone de olho nas linguagens visualizáveis, com tooltip explicando a diferença. Honestidade, não letra miúda.

## 3. Contrato entre TypeScript e C# (ADR-002)

O vocabulário de eventos do trace é definido **uma vez**, em JSON Schema (`packages/schema`), e os tipos de TS e as classes de C# são **gerados no CI** a partir dele.

Nunca escreva o mesmo tipo à mão nas duas linguagens. Divergência entre front e back nesse contrato é a classe de bug mais cara que este projeto pode ter.

## 4. Módulos do backend

| Módulo | Responsabilidade | Notas |
|---|---|---|
| **Identity** | Contas, sessões, papéis | Verificação de e-mail obrigatória para partidas com rating |
| **Catalog** | Problemas, lições, casos de teste, licenças | Conteúdo versionado em `content/`, carregado na inicialização |
| **Progress** | Progresso, XP, domínio, agendador FSRS | O estado FSRS é por **padrão algorítmico**, não por problema |
| **Submission Gateway** | Rate limit, quota, validação, fila para o juiz | **Único** componente que fala com o juiz |
| **Match Orchestrator** | Estado autoritativo de partida, cronômetro, eventos | Uma partida = uma entidade com afinidade a uma instância |
| **Rating** | Glicko-2, ligas, temporadas | Pura, testável, cobertura 100% |
| **Scoring** | A fórmula de `SCORE` (PRD §9.2), parametrizada por modo | Pura, testável, cobertura 100% |

Regra: **Rating e Scoring são funções puras.** Sem I/O, sem relógio, sem aleatoriedade não semeada. É o que permite testá-las exaustivamente e o que permite ao usuário auditar a própria pontuação.

## 5. Dados — modelo mínimo

```
User ─┬─< Submission >─ Problem ─< TestCase
      ├─< PatternMemory (FSRS: stability, difficulty, due)  ← por PADRÃO
      ├─< MatchPlayer >─ Match ─< MatchEvent
      ├─  RatingState (rating, rd, volatility, updatedAt)
      └─< Achievement

Problem ─< ProblemPattern >─ Pattern
Lesson  ─  Module ─ Track
```

Pontos que costumam ser errados e aqui não podem ser:

- `PatternMemory` é ligado a **Pattern**, não a Problem. É a base de EDU-10 e do maior diferencial do produto.
- `MatchEvent` guarda **semente, gatilho e efeito** — a partida precisa ser reproduzível a partir dele (RT-13, EVT-05).
- `Submission` guarda a linguagem, e a normalização de eficiência é feita **dentro da linguagem** (COMP-08). Comparar tempo de Python com tempo de Rust seria fraude estatística.

## 6. Ambientes

| Ambiente | Front | Back | Juiz | Banco |
|---|---|---|---|---|
| Local | `next dev` | `dotnet run` | docker-compose | Postgres em container |
| Staging | deploy de preview | container | container isolado | instância separada |
| Produção | edge | container | **host dedicado, sem rede interna** | gerenciado |

O juiz **nunca** compartilha host com o banco ou com a API. Ver `security.md`.

## 7. Decisões registradas

| ADR | Decisão |
|---|---|
| [000](./adr/ADR-000-monorepo.md) | Monorepo e convenções |
| [001](./adr/ADR-001-trace-engine.md) | Motor baseado em trace |
| [002](./adr/ADR-002-dotnet-backend-ts-core.md) | .NET no back, TS puro no motor |
| [003](./adr/ADR-003-dois-tiers-execucao.md) | Duas camadas de execução |
| [004](./adr/ADR-004-realtime-signalr.md) | SignalR + servidor autoritativo |
| [005](./adr/ADR-005-glicko2.md) | Glicko-2 |
| [006](./adr/ADR-006-bigo-empirico.md) | Big O medido empiricamente |
| [007](./adr/ADR-007-svg-primeiro.md) | SVG como renderer primário |
| [008](./adr/ADR-008-codemirror.md) | CodeMirror 6 |
| [009](./adr/ADR-009-sem-detector-ia.md) | Sem detector de código gerado por IA |
| [010](./adr/ADR-010-ferramentas-de-desenvolvimento.md) | Ferramentas de desenvolvimento e gerenciador de pacotes |
