# Escopo

Detalhamento completo em [`prd.md`](./prd.md) §10 a §12.

## Releases

| Release | Semana | O que prova |
|---|---|---|
| **R1 — MVP** | 14 | O loop de predição sobre visualização ensina mais que assistir, e a competição faz a pessoa voltar |
| **R2 — V1** | 26 | O produto é publicamente utilizável e o catálogo escala barato |
| **R3 — V2** | 32 | O modo-jogo funciona e a tese pedagógica se confirma em estudo controlado |

## R1 — MVP (semana 14)

**Motor:** vocabulário de eventos, gravador de trace, timeline com rebobinar, layouts grid/lista/árvore, renderer SVG, springs.
**Pedagogia:** `predict`, `invariant`, `say`, `cost`; PRIMM completo.
**Conteúdo:** Módulo 0 (6 lições) + trilha Arrays e Ordenação + 8 algoritmos + 30 desafios + 20 problemas de Speed Code.
**Editor:** CodeMirror 6; Tier V (Python + JS); Tier J (8 linguagens).
**Competição:** Speed Code 1v1, matchmaking, cronômetro autoritativo, reconexão, resultado auditável.
**Ranking:** Glicko-2, perfil, XP, leaderboard global.
**Base:** design system, autenticação, acessibilidade AA, replay por URL.

## R2 — V1 (semanas 15-26)

Modo LeetCode · trilhas Listas, Árvores e Grafos (~20 algoritmos, ~100 desafios) · trilhas por lente · FSRS sobre padrões · sessão diária com intercalação e problema-impostor · andaime adaptativo · ligas e leaderboards segmentados · conquistas · streak · salas privadas · modo apresentação · comparação lado a lado · painel administrativo.

## R3 — V2 (semanas 27-32)

Trick Towers completo · motor de eventos dinâmicos · temporadas · espectador · detecção de similaridade · painel de turma · trilha Hash/Heap/DP · polimento (som, microinterações, performance) · **estudo A/B pedagógico**.

---

## Contraescopo — o que NÃO será construído

Esta lista existe para ser citada quando alguém propuser adicionar algo no meio do semestre.

| Não faremos | Por quê |
|---|---|
| Visualização passo a passo de C, C++, C#, Java, Go, Rust | Um instrumentador por linguagem é um projeto de pesquisa cada. ADR-003 |
| Chat de texto livre | Moderação é um produto em si. Só emotes pré-definidos |
| Sistema social (feed, seguir, comentários) | Não serve a nenhum JTBD |
| Monetização, moeda, loja | Projeto sem fins lucrativos, e REG-23 proíbe moeda comprável mesmo depois |
| Cobertura enciclopédica de algoritmos | 25 excelentes > 60 medianos |
| Linguagens além das 8 | Judge0 suporta 60+; é justamente por isso que precisa de trava |
| Detector de código feito por IA | ADR-009 |
| IA generativa no caminho crítico da partida | Latência, custo, não-determinismo, impossível de auditar |
| App mobile nativo | Escrever código no celular não é caso de uso real |
| Torneios com chaveamento | Depende de base de jogadores que não existirá |
| Editor colaborativo | CRDT é um projeto próprio |
| Integração com LMS | O link compartilhável cobre 90% do valor com 2% do custo |
| Escala além de ~500 concorrentes | Arquitetura preparada, otimização não executada |
| WebGL para grafos gigantes | SVG cobre 500 nós; ninguém aprende BFS com 5.000 |
| Internacionalização | Código i18n-ready, só pt-BR entregue |
