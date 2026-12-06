---
id: PR12
tipo: problema
area: problemas
status: resolvido
prioridade: media
depende_de: []
arquivos: [CLAUDE.md, AGENTS.md]
verificado: 2026-11-05
---
# PR12 — O contrato do projeto (CLAUDE.md) morava fora do repositório

**Resumo:** o `CLAUDE.md` com as regras de código e as 5 decisões está em `C:\Users\hgc9b\Downloads\CLAUDE.md`, um nível acima do repositório; só o `AGENTS.md` é versionado.

Quem clonar o repositório, abrir uma máquina nova ou iniciar uma ferramenta que não suba a árvore de diretórios **não recebe as regras** — nem o orçamento de performance, nem a lista de estética proibida, nem a definição de "pronto". O `AGENTS.md` resume o essencial, mas não é o contrato.

**Opções (decisão do Bruno):** (a) mover o `CLAUDE.md` para a raiz de `trilho/` e commitar — o Claude Code o lê de lá; (b) mantê-lo fora e tratar o `AGENTS.md` como a cópia oficial. A opção (a) é a que eu faria. **Não copiei** sozinho: duas cópias divergem, e o arquivo é dele.

**Descoberto em 2026-11-03**, pelo validador do vault (`npm run vault`), ao checar que o caminho citado existia.

## Relacionados
- [[RG-regras-de-codigo|RG]]
