---
id: PR15
tipo: problema
area: problemas
status: aberto
prioridade: baixa
depende_de: []
arquivos: [AGENTS.md]
verificado: 2026-11-05
---
# PR15 — O repositório no GitHub ainda se chama `trilho`

**Resumo:** a pasta local virou `cbleague`, mas o remoto é `Brunohgc9/trilho`; o renome foi bloqueado pelo classificador e é passo manual do Bruno.

Comandos (rodar fora da sessão): `gh repo rename cbleague --repo Brunohgc9/trilho --yes`, depois `git remote set-url origin https://github.com/Brunohgc9/cbleague.git`. O GitHub redireciona o nome velho, então nada quebra no intervalo. O repositório `cb-league` antigo continua existindo; sugerir arquivá-lo.

## Relacionados
- [[P4-repositorio-no-github|P4]] · [[PR07-worktrees-nao-integradas|PR07]]
