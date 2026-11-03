---
id: RG
tipo: decisao
area: decisoes
status: vigente
prioridade: alta
depende_de: []
arquivos: [AGENTS.md]
verificado: 2026-11-03
---
# RG — Regras de código e definição de pronto

**Resumo:** **Sempre:** TypeScript strict; arquitetura por feature; componentes ≤200 linhas; 5 estados (vazio, carregando, erro, parcial, pleno); todo valor de estilo de um token; código de usuário em Web Worker; teste antes de "pronto" (motor ≥85%, rating 100%).

**Sempre:** TypeScript strict; arquitetura por feature; componentes ≤200 linhas; 5 estados (vazio, carregando, erro, parcial, pleno); todo valor de estilo de um token; código de usuário em Web Worker; teste antes de "pronto" (motor ≥85%, rating 100%). **Nunca:** dependência sem ADR; React re-renderizando por frame; código de usuário no servidor principal; código do adversário no cliente; tela quebrada por código errado; scaffolding "para depois"; TODO no lugar de perguntar. **Pronto =** critérios passam, testes verdes, axe sem violação séria, 360–2560px sem rolagem horizontal, 5 estados, orçamento de performance, docs na mesma PR. **Bundle da rota principal ≤250 KB gzip** (hoje 173).

**Onde mora o original:** `C:Usershgc9bDownloadsCLAUDE.md`, **fora do repositório** — ver [[PR12-contrato-fora-do-repo|PR12]]. `AGENTS.md` (versionado) resume as regras.

## Relacionados
- [[PR12-contrato-fora-do-repo|PR12]]
- (nenhum)
