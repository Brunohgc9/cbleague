# ADR-008 — CodeMirror 6 em vez de Monaco

**Status:** aceita · **Data:** 2026-08-18

## Contexto
O editor é peça central: precisa de destaque de sintaxe para 8 linguagens, boa ergonomia, e — crucialmente — precisa **desenhar uma ligação visual entre a linha ativa e os elementos da visualização** (princípio P3).

## Decisão
CodeMirror 6.

## Justificativa
| | CodeMirror 6 | Monaco |
|---|---|---|
| Tamanho | modular, carrega só o necessário | ~5× maior |
| Escopo | editor embutível | IDE completa |
| Estilização dentro de um DS próprio | direta | difícil, traz o tema do VS Code junto |
| API de decoração | de primeira classe — é exatamente o que P3 precisa | possível, mais atrito |
| Acessibilidade | boa | boa |

## Consequências
+ Bundle menor, dentro do orçamento de 250KB.
+ A ligação código↔visualização é construída sobre a API de decoração, não contra ela.
− Menos recursos de IDE prontos (IntelliSense pesado). Não é requisito: o produto não é uma IDE.

## Gatilho de revisão
Se o produto passar a exigir language server completo por linguagem, reavaliar.
