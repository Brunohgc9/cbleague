---
id: X2
tipo: armadilha
area: armadilhas
status: vigente
prioridade: media
depende_de: []
arquivos: []
verificado: 2026-11-03
---
# X2 — A coluna implícita de um grid é auto

**Resumo:** `.casca` e `.aprender` esticavam além de 360px porque `1fr` e a coluna implícita crescem com o conteúdo.

`.casca` e `.aprender` esticavam além de 360px porque `1fr` e a coluna implícita crescem com o conteúdo. Pai: `grid-template-columns: minmax(0, 1fr)`; item: `min-inline-size: 0`. **Ao achar este defeito uma vez, procure o padrão no resto do código** — a segunda ocorrência custou uma varredura inteira.

## Relacionados
- [[R03-aprender-estoura-360px|R03]]
- [[T4-grid-com-minmax-zero|T4]]
