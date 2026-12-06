---
id: PR10
tipo: problema
area: problemas
status: aberto
prioridade: baixa
depende_de: []
arquivos: [apps/demo/src/conta/armazenamento.ts]
verificado: 2026-11-03
---
# PR10 — O contador de acessos depende de um serviço de terceiros e é forjável

**Resumo:** Serviço público de hobby, sem SLA, e o namespace/chave estão no bundle: qualquer um incrementa com `curl`.

Serviço público de hobby, sem SLA, e o namespace/chave estão no bundle: qualquer um incrementa com `curl`. Trocar por telemetria própria quando houver servidor. **Descoberto em 2026-11-03.**

## Relacionados
- [[P1-contador-de-acessos|P1]]
