---
id: OR
tipo: decisao
area: decisoes
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/interno/origem/LEIA-ME.md, docs/arquitetura/ARQUITETURA.md, docs/adr/ADR-016-linguagem-do-nucleo-do-servidor.md, docs/interno/origem/adr/ADR-002-dotnet-backend-ts-core.md]
verificado: 2026-11-05
---
# OR — Documentos de origem e onde divergem do código e da proposta

**Resumo:** `docs/interno/origem/` (33 arquivos, agosto de 2026) é o planejamento do repositório antigo; o código o seguiu em parte. A proposta de arquitetura foi escrita sem lê-lo e precisa ser reconciliada.

## O que é a origem
PRD, ADR-000..010, arquitetura, tempo real (snapshots a 10 Hz, reconexão em 60 s, teste anti-vazamento), segurança (20 payloads maliciosos), escopo, roadmap de 32 semanas. Veio de `cb-league` (hoje `cb-league-legado`), cópia sem alteração. A numeração de ADR **010 colide**: `origem/ADR-010` (ferramentas) vs. `ADR-010` (inferência de estrutura); ver [[ADR-indice-das-adrs|ADR]].

## Erro a corrigir na proposta
- **ADR-016** apresentou a preferência por .NET como motivo pessoal/de carreira. A `origem/ADR-002` justifica por **competência do time**. A recomendação "TypeScript no núcleo" precisa ser reavaliada com esse fato; continua decisão do Bruno ([[W3-aguardando-o-bruno|W3]]).
- A proposta **omitiu**: Identity (contas próprias), Progress (FSRS por padrão), Scoring, SignalR com `IMatchTransport`. A origem prevê ainda Submission Gateway e Match Orchestrator separados.
- Convergem: servidor autoritativo, juiz isolado sem rede, Postgres, tempo real por WebSocket.

## Divergências código × origem
1. Vocabulário de trace duplicado: [[PR13-vocabulario-de-trace-duplicado|PR13]].
2. Sem `packages/schema` (JSON Schema → TS e C#).
3. Sem Big O empírico (D4).
4. Escopo social/NFT/avatar contra o contraescopo: [[PR14-escopo-vs-contraescopo|PR14]].
5. Partida no cliente em vez de autoritativa: [[PR04-partida-confia-no-cliente|PR04]].

## Relacionados
- [[AR-arquitetura-alvo|AR]] · [[AS-arquitetura-como-construida|AS]] · [[ID-ideia-do-projeto|ID]] · [[DC2-backend-aspnet-core|DC2]]
