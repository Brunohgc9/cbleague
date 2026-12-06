---
id: MC
tipo: codigo
area: codigo
status: vigente
prioridade: alta
depende_de: []
arquivos: [package.json, packages/core/src/index.ts, packages/compete/src/index.ts, packages/inferencia/src/index.ts, apps/demo/src/App.tsx, apps/api/src/CBLeague.Api/Program.cs, infra/docker-compose.yml]
verificado: 2026-11-05
---
# MC — Mapa do código (medido em 2026-11-05)

**Resumo:** monorepo npm com 8 pacotes TS + 1 app React + 1 API .NET; 579 testes TS em 26 arquivos, 41 testes .NET (6 pulados); bundle da rota principal 173 KB gzip de 250.

Números medidos por script (LOC = linhas de fonte, sem testes). Conferir de novo antes de citar: [[X6-contagem-por-grep|X6]].

| Pacote / app | Arq. | LOC | Testes | Deps de runtime |
|---|---|---|---|---|
| `packages/core` (motor, TS puro) | 15 | 2.750 | 30 | d3-force, d3-hierarchy |
| `packages/inferencia` | 8 | 1.856 | 65 | acorn |
| `packages/algorithms` (catálogo) | 6 | 1.750 | 37 | — (usa core) |
| `packages/compete` (partida, rating) | 14 | 3.310 | 324 | — |
| `packages/pixel` (sprites) | 4 | 1.079 | 54 | — |
| `packages/visual` (estrutura, memória, pilha) | 6 | 1.262 | 10 | — (usa inferencia) |
| `packages/react` (bindings) | 6 | 1.672 | 0 | — (usa core) |
| `packages/tokens` (CSS) | 1 | 311 | 0 | — |
| `apps/demo` (a aplicação) | 53 | 8.970 | 59 | react 19, CodeMirror 6 |
| `apps/api` (.NET 9) | 16 | 1.673 | 41 (+6 pulados) | — |

## O que cada pacote faz
- **core**: protocolo de trace (`protocol.ts`), emissor, estado, linha do tempo, cena, animação, andaime que morre (`andaime.ts`), layout (d3). Não conhece React nem DOM.
- **inferencia**: instrumenta JS com acorn, executa, tira foto do heap, **deduz a estrutura pela forma** (11 classes, ver [[RN-regras-de-negocio|RN]]) e a recursão. Ver [[E2-inferencia-por-forma|E2]].
- **algorithms**: 9 algoritmos instrumentados: bst-insert, dfs, lc206-reverse-list, lc1-two-sum, lcs, bubble-sort, insertion-sort, lc78-subsets, fib-memo.
- **compete**: partida (3 modos), caça ao bug, Glicko-2, ranks, bots, eventos, conquistas, conta, desafios (7), assistente de IA heurístico.
- **visual/pixel/react**: desenho das estruturas (células, memória, pilha), sprites, ponte com o motor.
- **apps/demo**: `casca/` (rota por hash, atalhos, linha de comando `:`), `aprender/`, `desafios/` (editor, executor em Web Worker, linhas do tempo), `competicao/`, `conta/` (localStorage).
- **apps/api**: `/saude`, `/linguagens`, `/submissoes`; cliente do Piston, tradutor de veredito, 3 s de parede, 10 s de compilação, 256 MB. **Sem banco.** `infra/docker-compose.yml` tem duas redes (borda/juiz); o Piston não tem rede externa.

## Não está ligado
O juiz não é chamado por nenhuma tela: [[PR01-juiz-desligado|PR01]]. Os eventos aleatórios existem em `eventos.ts` e não disparam na partida: [[PR06-eventos-desligados|PR06]].

## Relacionados
- [[AS-arquitetura-como-construida|AS]] · [[RN-regras-de-negocio|RN]] · [[OR-origem-e-divergencias|OR]]
