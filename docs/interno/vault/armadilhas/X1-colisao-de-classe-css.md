---
id: X1
tipo: armadilha
area: armadilhas
status: vigente
prioridade: media
depende_de: []
arquivos: []
verificado: 2026-11-03
---
# X1 — Colisão de nome de classe CSS

**Resumo:** O CSS da aplicação **não tem prefixo**.

O CSS da aplicação **não tem prefixo**. Já quebrou 4 vezes, sempre em silêncio: `.aba`, `.entrada` (um campo virou label de 746px), `.editor` (CodeMirror renderizou um caractere por linha), e o escopo `.cbleague` nunca aplicado na raiz (22 hexes soltos). Antes de criar uma classe: `grep -rn "\.NOME\b" apps/demo/src packages/*/src --include=*.css`.

## Relacionados
- (nenhum)
