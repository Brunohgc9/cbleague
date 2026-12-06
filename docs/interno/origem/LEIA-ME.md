# Documentação de origem (agosto de 2026)

Estes arquivos vieram do primeiro repositório do projeto, `cb-league` (hoje
arquivado como `cb-league-legado`, commit `d5c5bda`). Foram **copiados sem
alteração**; o original continua intacto no legado.

## O que é, e o que não é

É o **planejamento** do CB League: o PRD de 240 requisitos, as ADRs 000–010, a
arquitetura, o modelo de tempo real, a segurança, o escopo e o roadmap de 32
semanas. Foi escrito em 18 de agosto de 2026, **antes de existir código**, para
um projeto acadêmico de grupo de faculdade.

**Não é o estado do produto.** O código foi construído depois, neste repositório,
e divergiu em vários pontos. O mapa das divergências está no vault:
`docs/interno/vault/decisoes/OR-origem-e-divergencias.md`.

## Colisão de numeração de ADRs

As duas linhas de documentação numeraram ADRs de forma independente, e o número
**010 existe duas vezes**:

| Número | Em `docs/interno/origem/adr/` (agosto) | Em `docs/adr/` (código) |
|---|---|---|
| 010 | Ferramentas de desenvolvimento | **Inferência de estrutura** |
| 011–013 | — | acorn · juiz Piston · teste de componente |
| 015–017 | — | servidor autoritativo · linguagem do núcleo · sem P2P |

Regra para citar sem ambiguidade: **ADR da origem** se escreve `origem/ADR-010`;
**ADR do código** se escreve só `ADR-010`. As ADRs 000–009 existem apenas na
origem, e o `CLAUDE.md` as cita (D1→003, D2→002, D3→005, D4→006, D5→009).

## Mapa do que há aqui

| Arquivo | O que tem |
|---|---|
| `prd.md` | Visão, personas, JTBD, 101 RF, 24 RNF, 64 REG, escopo, contraescopo, roadmap, riscos, métricas |
| `architecture.md` | As camadas, as duas camadas de execução, módulos do backend, modelo de dados |
| `realtime.md` | Servidor autoritativo, snapshots, reconexão, anti-vazamento |
| `security.md` | Isolamento do juiz, os 20 payloads maliciosos, LGPD |
| `scope.md` · `roadmap.md` | Releases R1–R3 e as fases F0–F13 com a pergunta de saída de cada uma |
| `design-system.md` · `frontend-architecture.md` · `visualizer-architecture.md` | Estética, front e motor |
| `adr/` | ADR-000 a ADR-010 |
| `tasks/` | As tarefas T-001 a T-008 |
