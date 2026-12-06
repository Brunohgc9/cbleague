---
id: AS
tipo: codigo
area: codigo
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/arquitetura/ARQUITETURA.md, docs/interno/origem/architecture.md, packages/core/src/protocol.ts, infra/docker-compose.yml]
verificado: 2026-11-05
---
# AS — Arquitetura como construída (vs. contrato e vs. proposta)

**Resumo:** hoje é um SPA sem servidor de partida: tudo roda no navegador (motor, bots, partida, conta); o único backend é um juiz .NET sem banco e sem tela ligada a ele.

## Como é hoje
```
navegador (apps/demo, React 19)
 ├─ Web Worker: código do usuário (JS) → trace/heap
 ├─ core + inferencia + visual: desenha a máquina
 └─ compete: partida, bots, rating, conta (localStorage)   ← tudo local
apps/api (.NET 9): /submissoes → Piston (sem rede)         ← não ligado a nenhuma tela
```

## Contra o contrato original (`docs/interno/origem/`)
| Contrato | Código | Estado |
|---|---|---|
| D1 duas camadas | JS no Worker ✔; C/C++/C#/Java/Go/Rust só no juiz | juiz pronto, desligado |
| D2 backend .NET, motor TS puro | motor TS puro ✔; backend .NET ✔ (só juiz) | parcial |
| D3 Glicko-2 | `glicko.ts` ✔ | feito |
| D4 Big O empírico | **não existe** | falta |
| D5 sem detector de IA | `ia.ts` é heurístico e só exibe: [[S1-ia-so-para-exibir|S1]] | ok |
| `packages/schema` gera tipos TS e C# | **não existe**; tipos escritos à mão | [[PR13-vocabulario-de-trace-duplicado|PR13]] |
| Servidor autoritativo + SignalR | não existe; partida no cliente | [[PR04-partida-confia-no-cliente|PR04]] |
| Contas próprias, Progress/FSRS, Scoring | só `localStorage`; sem FSRS | falta |

## Contra a proposta (`docs/arquitetura/`)
A proposta (AR) foi escrita **sem ler** `docs/interno/origem/`. Convergências: servidor autoritativo, juiz que puxa da fila sem entrada nem credencial do núcleo, Postgres + Redis, WebSocket. Divergências e omissões: ver [[OR-origem-e-divergencias|OR]].

## Vocabulário de trace
O trilho define 21 verbos (`group node drop set link unlink read cmp swap point mark unmark branch push pop line say predict inv cost fault`); o `cb-league` legado definia 18 em inglês. São incompatíveis: [[PR13-vocabulario-de-trace-duplicado|PR13]]. Contrato: [[T1-trace-como-contrato|T1]].

## Orçamentos
Bundle 173 KB gzip de 250. Demais (frame 16,7 ms, 10.000 eventos, teclado) **nunca foram medidos**: [[PR08-cobertura-nunca-medida|PR08]].

## Relacionados
- [[AR-arquitetura-alvo|AR]] · [[MC-mapa-do-codigo|MC]] · [[RN-regras-de-negocio|RN]]
