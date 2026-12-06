---
id: D10
tipo: pedido
area: desafios
status: feito
prioridade: alta
depende_de: []
arquivos: [apps/api/src/CBLeague.Api/Juiz/HarnessEmLote.cs, apps/api/src/CBLeague.Api/Juiz/JulgamentoEmLote.cs, infra/docker-compose.yml, apps/demo/src/desafios/linguagens.ts, apps/demo/src/desafios/useTestes.ts, docs/specs/SPEC-001-juiz-multilinguagem.md]
verificado: 2026-11-26
---
# D10 — Compilador de verdade: C#, C, C++, Java, Python, JS

**Resumo:** FEITO em 2026-11-26. Rodar e submeter funcionam nas seis linguagens na página de desafio, contra um Piston real.

## O que foi pedido
Compilar e executar de verdade nas seis linguagens.

## Estado real
- **JavaScript:** como antes — rodar no Worker do browser, submeter no juiz (um pedido por caso).
- **C, C++, C#, Java, Python:** rodar (`POST /desafios/{id}/execucoes`, só os visíveis) e submeter (`/submissoes`, com os ocultos) vão ao juiz. Um programa por submissão com **todos** os casos: o código do aluno + um `main` gerado (`Harness{C,Cpp,CSharp,Java,Python}.cs`) que lê os argumentos do stdin e imprime uma linha marcada por caso. Uma compilação, uma execução.
- Cada desafio declara `parametros` e `retorno` (`int`, `string[]`, `int[][]`…) nos dois lados; o esqueleto da tela e o `main` do juiz saem do mesmo texto. `test/desafios-privados.test.ts` trava a deriva.
- Prova: `GabaritosNasCincoLinguagensTestes` submete uma solução de referência de cada desafio em cada linguagem (35, em `apps/api/tests/.../Gabaritos/`) e exige `aceito` em todos os casos.
- O que só apareceu rodando contra o motor real: SPEC-001 §7.

## O que falta
- A **partida** (Duelo, Trick Towers) e a **caça** continuam só em JavaScript.
- Tempo por caso em C é `clock()` (CPU); nas outras, relógio de parede do próprio processo.

## Relacionados
- [[PR01-juiz-desligado|PR01]]
- [[ADR-indice-das-adrs|ADR]]
- [[AR-arquitetura-alvo|AR]]
