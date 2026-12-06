---
id: RN
tipo: codigo
area: codigo
status: vigente
prioridade: alta
depende_de: []
arquivos: [packages/compete/src/rank.ts, packages/compete/src/glicko.ts, packages/compete/src/jogadores.ts, packages/compete/src/eventos.ts, packages/compete/src/conta.ts, packages/compete/src/conquistas.ts, packages/compete/src/caca.ts, packages/compete/src/partida.ts, packages/inferencia/src/forma.ts, packages/inferencia/src/heap.ts, apps/api/src/CBLeague.Api/appsettings.json]
verificado: 2026-11-05
---
# RN — Regras de negócio, lidas do código

**Resumo:** as constantes e fórmulas que definem o jogo (rating, ranks, pareamento, bots, eventos, caça, conta, juiz, inferência), com o arquivo onde cada uma mora.

## Rating (`glicko.ts`) — DC3
Glicko-2 de Glickman (2013). Inicial **1500 / RD 350 / volatilidade 0,06**; escala 173,7178; τ = 0,5. Sem partidas o RD **cresce**. Cada partida vira confrontos 1 / 0,5 / 0 contra cada adversário (`resultado.ts`).

## Ranks (`rank.ts`)
Rating é a verdade, rank é a tradução. Mínimos: Ferro 0 · Bronze 900 · Prata 1150 · Ouro 1400 · Platina 1650 · Diamante 1900 · Mestre 2150 · Grão-mestre 2350 · Desafiante 2550. Três divisões até Diamante (I é a mais alta); de Mestre para cima, só rating.

## Bots e pareamento (`jogadores.ts`)
- Chance de acerto: logística `1/(1+e^(-(rating-exigência)/260))`, exigência fácil 1150 / médio 1650 / difícil 2150, **limitada a 18%–93%** (bot infalível não existe).
- Tempo: `tempoTípico × 0,38 × fator × ruído`; fator `1900/rating` entre 0,45 e 2,2; ruído 0,75–1,45; primeira submissão ×0,45; mínimo 6 s.
- Fila: janela **80 + 55 × segundos** de rating; se faltar candidato, relaxa para toda a base. Determinístico por semente.

## Partida (`partida.ts`) — modos `duelo | torres | caca`
Placar = **casos passados**, monotônico; duração é teto, não meta. Torres: `alturaDeTorre = max(3, ceil(casos × 0,7))`. Espera entre submissões 5 s. **Hoje `submeter(passados)` confia no cliente**: [[PR04-partida-confia-no-cliente|PR04]].

## Caça ao bug (`caca.ts`) — 6 códigos defeituosos
4 achados por código (linha, caso, causa, conserto); 3 códigos por partida; penalidades **10 / 20 / 40 s**, reiniciam por código; mínimo 6 casos.

## Eventos (`eventos.ts`) — desligados, [[PR06-eventos-desligados|PR06]]
6 efeitos: nevoeiro, escudo, demolição (×2 dano), congelamento, caça ao líder, terremoto. Orçamento de impacto **7 (torres) / 4 (duelo)**; intervalo 45 s (torres) / 60 s ± (−12…+25); repetido pesa 1 contra 3; sempre com aviso.

## Conta (`conta.ts`) — [[PR11-conta-em-localstorage|PR11]]
Nome 3–18 caracteres, `[\p{L}\p{N}._-]`. Guardada em `localStorage`, sem e-mail, sem senha.

## Conquistas (`conquistas.ts`)
10: Fundador, Desafiante, Veterano (mil partidas), Dominante, Demolidor, Sequência de dez, Mil problemas, Poliglota, Primeira vitória, Persistente. Raridades: comum, incomum, rara, lendária.

## Juiz (`apps/api`)
Parede **3.000 ms**, compilação **10.000 ms**, memória **262.144 KB**, orçamento da submissão 30.000 ms. Vereditos: Aceito, ErroDeCompilacao, ErroDeExecucao, TempoExcedido, MemoriaExcedida. Caso oculto não devolve esperado. Casos ocultos e gabaritos moram na API (ADR-018); "submeter" sempre vai ao juiz.

## Inferência (`forma.ts`, `heap.ts`)
Classes: sequência, matriz, mapa, lista, lista-dupla, lista-circular, árvore-binária, árvore, dag, grafo, indeterminada. Foto do heap: até **4.000 nós, profundidade 64, 512 campos**. Confiança baixa = indeterminada, nunca chute (DC4 no espírito).

## Relacionados
- [[MC-mapa-do-codigo|MC]] · [[AS-arquitetura-como-construida|AS]]
