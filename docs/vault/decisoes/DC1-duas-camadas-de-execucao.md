---
id: DC1
tipo: decisao
area: decisoes
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/adr/ADR-012-juiz-piston.md]
verificado: 2026-11-03
---
# DC1 — Duas camadas de execução

**Resumo:** Python e JS rodam no browser (Web Worker), instrumentados, e produzem trace visualizável.

Python e JS rodam no browser (Web Worker), instrumentados, e produzem trace visualizável. C, C++, C#, Java, Go e Rust rodam **só** no juiz do servidor e devolvem veredito/tempo/memória. Não existe passo a passo para as seis.

## Relacionados
- [[D10-compilador-de-verdade|D10]]
- [[AR-arquitetura-alvo|AR]]
