---
id: PR01
tipo: problema
area: problemas
status: aberto
prioridade: alta
depende_de: []
arquivos: [apps/api, apps/demo/src/desafios/juiz.ts, apps/demo/src/desafios/linguagens.ts]
verificado: 2026-11-26
---
# PR01 — O juiz está pronto e desligado

**Resumo:** O backend compila e tem 41 testes.

O backend compila e tem 41 testes. Nenhuma tela chama `criarClienteDoJuiz` (só a definição e os testes). O seletor do editor oferece 6 linguagens; 5 não executam. A tela é honesta sobre isso — avisa e desliga rodar/submeter —, mas é a maior distância do projeto entre "construído" e "usável". **Resolve:** Fase 0 da arquitetura.

**Atualização 2026-11-05:** "submeter" (página de desafio e partida) e a correção da caça já chamam a API (`juizDaApi.ts`). **Correção posterior (2026-11-05):** a API real subia com os catálogos de função vazios (injeção de dependência escolhia o construtor errado) e toda submissão de desafio dava 404; corrigido e coberto por teste ([[PR04-partida-confia-no-cliente|PR04]]). **Falta:** rodar contra um Piston real (Docker parado) e as linguagens compiladas na tela. Ver docs/adr/ADR-018-gabaritos-no-servidor.md.

**Atualização 2026-11-26:** validado contra um Piston real, e as seis linguagens ligadas na página de desafio ([[D10-compilador-de-verdade|D10]]). Rodar de verdade revelou que o C# nunca compilava e o Java estourava o teto de CPU (detalhes na SPEC-001 §7). **Falta:** a partida e a caça usarem as outras linguagens.

## Relacionados
- [[D10-compilador-de-verdade|D10]]
- [[AR-arquitetura-alvo|AR]]
