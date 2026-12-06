---
id: ID
tipo: codigo
area: codigo
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/interno/origem/prd.md, docs/interno/origem/scope.md, docs/interno/origem/roadmap.md, CLAUDE.md]
verificado: 2026-11-05
---
# ID — A ideia do projeto

**Resumo:** Code Behind League (CBLeague): o estudante vê a máquina executando o próprio código, é obrigado a prever o próximo passo e depois disputa isso em tempo real. O visualizador é o tabuleiro; o produto é o loop.

## Tese em três camadas
1. **Motor de trace**: cada execução vira eventos que se desenham (células, memória, pilha).
2. **Pedagogia ativa**: predição obrigatória, andaime que morre, errar abre a explicação ([[PP1-nunca-so-assistir|PP1]], [[PP4-o-andaime-tem-que-morrer|PP4]]).
3. **Competição**: duelo, torres, caça ao bug; rating Glicko-2; bots quando não há gente.

## Para quem (PRD de agosto)
Rafael (estudante), Júlia, Prof. Mendes, Diego. JTBD-01..08 e OKRs no PRD (240 requisitos: 101 RF, 24 RNF, 64 REG, mais EDU, VIS, RT, SEC, COMP, GAM, EVT, PERF).

## Estética
"Arcade de Precisão" no contrato; o tema atual é tokyonight estilo LazyVim com pixel art: [[E1-estetica-arcade-de-precisao|E1]], `docs/interno/estetica-lazyvim.md`. Sem gradiente, sem blur, cor sempre com significado.

## Contraescopo do PRD vs. o que o Bruno pediu depois
O PRD **exclui**: feed social, monetização/loja, chat, app nativo, i18n além de pt-BR. Os pedidos posteriores incluem perfil como rede social, NFT de título e avatar por conquista ([[I3-perfil-como-rede-social|I3]], [[I6-avatar-por-conquista|I6]], [[I7-nft-de-titulo|I7]]). Conflito aberto: [[PR14-escopo-vs-contraescopo|PR14]]. Expansão além de algoritmos (Docker, SQL, .NET): [[P7-qualquer-tecnologia|P7]].

## Roadmap original
32 semanas, fases F0–F13. Marco: bubble sort, inserção em BST e DFS sem código especial — **cumprido** (os três rodam no mesmo motor).

## Relacionados
- [[OR-origem-e-divergencias|OR]] · [[RG-regras-de-codigo|RG]]
