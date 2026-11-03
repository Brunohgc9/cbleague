---
id: PR03
tipo: problema
area: problemas
status: aberto
prioridade: alta
depende_de: []
arquivos: [packages/compete/src/desafios.ts, packages/compete/src/caca.ts]
verificado: 2026-11-03
---
# PR03 — O bundle do navegador carrega os casos ocultos e os gabaritos

**Resumo:** 44 casos ocultos (26 + 18) e 13 gabaritos (7 soluções de referência + 6 códigos corretos da caça) vão para o navegador.

44 casos ocultos (26 + 18) e 13 gabaritos (7 soluções de referência + 6 códigos corretos da caça) vão para o navegador. Qualquer pessoa os lê no devtools. As specs dizem "o caso oculto continua oculto" — vale só para a interface. **Descoberto em 2026-11-03.** Corrigir é decisão de build, anterior a qualquer backend novo.

## Relacionados
- [[C10-competicao-real|C10]]
- [[AR-arquitetura-alvo|AR]]
- [[ADR-indice-das-adrs|ADR]]
