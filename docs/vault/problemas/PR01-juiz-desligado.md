---
id: PR01
tipo: problema
area: problemas
status: aberto
prioridade: alta
depende_de: []
arquivos: [apps/api, apps/demo/src/desafios/juiz.ts, apps/demo/src/desafios/linguagens.ts]
verificado: 2026-11-03
---
# PR01 — O juiz está pronto e desligado

**Resumo:** O backend compila e tem 41 testes.

O backend compila e tem 41 testes. Nenhuma tela chama `criarClienteDoJuiz` (só a definição e os testes). O seletor do editor oferece 6 linguagens; 5 não executam. A tela é honesta sobre isso — avisa e desliga rodar/submeter —, mas é a maior distância do projeto entre "construído" e "usável". **Resolve:** Fase 0 da arquitetura.

## Relacionados
- [[D10-compilador-de-verdade|D10]]
- [[AR-arquitetura-alvo|AR]]
