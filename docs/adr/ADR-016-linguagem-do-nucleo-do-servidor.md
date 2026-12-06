# ADR-016 — Linguagem do núcleo do servidor

> **Reconciliação (2026-11-05).** Esta proposta foi escrita **sem ler** `docs/interno/origem/`. Duas correções: (1) a preferência por .NET na origem (`origem/ADR-002`) se justifica por **competência do time**, não por motivo pessoal; (2) faltam aqui os módulos Identity (contas próprias), Progress (FSRS por padrão), Scoring e o transporte SignalR atrás de `IMatchTransport`. Mapa completo: `docs/interno/vault/decisoes/OR-origem-e-divergencias.md`.

**Data:** 2026-11-03 · **Estado:** **aceita** em 2026-11-09 (Bruno) · **substitui a D2**; fica o `apps/api` em C# como juiz. Pendente na Fase 1: desenhar Identity, Progress e Scoring e o transporte atrás de `IMatchTransport` (ver Reconciliação).

## Contexto

A D2 (`CLAUDE.md`, primeiro dia) diz: *"backend em ASP.NET Core, motor de
visualização em TypeScript puro"*. Ela nunca foi comparada com alternativa, e foi
escrita antes de existir a necessidade de um **servidor autoritativo**
(ADR-015) — que precisa executar a mesma lógica que o cliente executa.

Essa lógica está pronta e testada em TypeScript: `partida.ts` (567 linhas),
`resultado.ts` (132), `glicko.ts` (170), `jogadores.ts` (290), `eventos.ts`
(168), mais a semente determinística. **~1.300 linhas e 579 testes.** O comentário
de abertura de `partida.ts` registra que ele foi escrito para rodar no servidor
no dia em que o servidor fosse a autoridade.

## Alternativas

| | TypeScript no núcleo | C# / ASP.NET Core no núcleo |
|---|---|---|
| Motor, rating, pareamento | **Mesmo código** do cliente | Portar ~1.300 linhas |
| Conformidade com o cliente | Automática | Teste *golden-master* no CI, para sempre: o TS gera logs a partir de sementes e o C# tem que reproduzi-los byte a byte |
| Tempo real | `ws` / uWebSockets + Redis | **SignalR** — o melhor argumento a favor do C# |
| Tipagem | `strict` | Forte |
| Desempenho | Suficiente (o gargalo é o juiz) | Maior, irrelevante nesta escala |
| Bases de regras mantidas | 1 | 2 |
| Esforço do núcleo (estimativa minha) | 1× | ~1,6–2× |
| Objetivo pessoal de aprender .NET | Não atende | **Atende** |

## Decisão recomendada

**TypeScript no núcleo** (Node + Fastify ou NestJS).

O motivo é um só e é de arquitetura: **uma implementação das regras de partida,
rodando nos dois lados.** Em C#, ou se mantêm duas implementações sincronizadas
(a um custo permanente), ou o cliente e o servidor passam a discordar do placar.

## O que esta ADR não diz

Que C# seja uma escolha **errada**. Aprender a stack é um objetivo legítimo, e
se ele pesar mais que a economia de manter uma base de regras, o caminho é
viável. Nesse caso: **aprovar o teste golden-master como parte obrigatória do
pipeline** antes de escrever a primeira linha, porque sem ele a divergência entre
as duas bases é silenciosa.

## O `apps/api` existente

Fica em C# **como juiz**. É um serviço fino, estável, atrás de uma fila, e a
linguagem de um serviço assim importa pouco. O que precisa mudar nele não é a
linguagem: é o `CatalogoDeDesafios.cs`, que duplica os casos (ADR-015).

## Consequências

- Aceita: o `AGENTS.md` e o `CLAUDE.md` perdem a D2 e ganham esta; o núcleo reusa
  `packages/compete` direto.
- Rejeitada: o `CLAUDE.md` permanece, e o plano de portar o motor com
  conformidade entra no roteiro da Fase 1.
