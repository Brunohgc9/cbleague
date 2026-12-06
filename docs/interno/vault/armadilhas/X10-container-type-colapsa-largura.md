---
id: X10
tipo: armadilha
area: armadilhas
status: vigente
prioridade: media
depende_de: []
arquivos: [apps/demo/src/competicao/competicao.css]
verificado: 2026-11-09
---
# X10 — `container-type: inline-size` + `margin-inline: auto` colapsa a largura

**Resumo:** a arena do duelo ficou com 4px de largura, sem erro algum, porque um container de tamanho não tem largura intrínseca.

Dentro de um pai flex em coluna, `margin-inline: auto` faz o item encolher ao conteúdo; com `container-type: inline-size` o conteúdo conta como zero. O DOM estava certo, os testes passaram, o typecheck passou — só o navegador mostrou o problema. Todo elemento com `container-type: inline-size` precisa de `inline-size` explícito (`100%` mais `max-inline-size`). Só a verificação no navegador pega isto.

## Relacionados
- [[X2-grid-coluna-implicita|X2]]
- [[X1-colisao-de-classe-css|X1]]
- [[C11-arena-do-duelo|C11]]
