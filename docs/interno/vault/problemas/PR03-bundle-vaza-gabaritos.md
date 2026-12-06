---
id: PR03
tipo: problema
area: problemas
status: resolvido
prioridade: alta
depende_de: []
arquivos: [packages/compete/src/desafios.ts, packages/compete/src/caca.ts, apps/api/src/CBLeague.Api/Dados]
verificado: 2026-11-05
---
# PR03 — O bundle do navegador carrega os casos ocultos e os gabaritos

**Resumo:** 44 casos ocultos (26 + 18) e 13 gabaritos (7 soluções de referência + 6 códigos corretos da caça) vão para o navegador.

44 casos ocultos (26 + 18) e 13 gabaritos (7 soluções de referência + 6 códigos corretos da caça) vão para o navegador. Qualquer pessoa os lê no devtools. As specs dizem "o caso oculto continua oculto" — vale só para a interface. **Descoberto em 2026-11-03.** Corrigir é decisão de build, anterior a qualquer backend novo.

**Resolvido em 2026-11-05** (ADR-018, docs/adr/ADR-018-gabaritos-no-servidor.md): casos ocultos e gabaritos moram na API. Correção: a caça não tinha 18 casos ocultos (todos públicos); o segredo é `correto`. **Resta:** os endpoints de gabarito ficam sem barreira até a [[PR04-partida-confia-no-cliente|PR04]].

## Relacionados
- [[C10-competicao-real|C10]]
- [[AR-arquitetura-alvo|AR]]
- [[ADR-indice-das-adrs|ADR]]
