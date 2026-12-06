# ADR-005 — Glicko-2 como sistema de rating

**Status:** aceita · **Data:** 2026-08-18

## Contexto
A base de usuários é estudantil: atividade sazonal (some por duas semanas na época de prova), poucos jogadores no início, e disputas predominantemente 1v1.

## Comparação

| Sistema | Incerteza | Inatividade | Times | Convergência | Complexidade |
|---|---|---|---|---|---|
| Elo | não modela | trata mal | por média | 15-30 jogos | baixa |
| **Glicko-2** | RD + volatilidade | **excelente** | por média | 15-30 jogos | média |
| TrueSkill / TrueSkill2 | σ | parcial | **nativo** | 10-15 jogos | alta |
| Rating de performance (Codeforces) | — | — | nativo N-way | rápida | média |

## Decisão
Glicko-2. `R = 1500`, `RD = 350`, `σ = 0.06`.

## Justificativa
1. **Sazonalidade.** O RD que cresce com a inatividade é exatamente o mecanismo certo: quem volta é reavaliado rápido, sem ser punido nem premiado por ter sumido.
2. **Cold start.** Com `RD = 350`, as primeiras partidas movem muito o rating e o sistema converge sem precisar de K-factor especial. As 5 primeiras partidas exibem "calibrando" em vez do número.
3. **Auditabilidade.** O usuário consegue ler a página "por que meu rating mudou" e conferir a conta. Com TrueSkill isso é bem mais difícil de explicar — e explicabilidade é requisito (RF-49).

## Consequências
+ Resiste ao padrão de uso real da base.
− Trick Towers com 3-4 jogadores exige decomposição em pares. Aceitável: é modo secundário.

## Regra derivada
O **score** da partida determina quem venceu e por quanta margem. O Glicko-2 consome apenas o resultado (1 / 0.5 / 0), com a margem entrando como resultado fracionário limitado a `[0.5, 1.0]` para o vencedor — isso impede rating farming.

## Gatilho de revisão
Se ≥40% das partidas passarem a ser com 3+ jogadores, reavaliar TrueSkill2.
