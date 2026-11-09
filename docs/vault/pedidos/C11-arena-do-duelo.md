---
id: C11
tipo: pedido
area: competir
status: parcial
prioridade: alta
depende_de: []
arquivos: [apps/demo/src/competicao/ArenaDeDuelo.tsx, apps/demo/src/competicao/ArenaDeDuelo.componente.test.tsx, apps/demo/src/competicao/competicao.css, apps/demo/src/competicao/TelaDePartida.tsx]
verificado: 2026-11-09
---
# C11 — Arena do duelo: dois campeões, vida e um golpe por caso

**Resumo:** primeira fatia da arena (ADR-019): sprites animados, barra de vida ligada ao placar real, golpe do pixelfx por caso passado.

O pedido do Bruno: ver o boneco batalhando como nos vídeos de batalha em tempo real, e que isso seja um jogo de verdade. Esta fatia só reveste o duelo; o motor não mudou.

- **Regra:** a vida de um lado é `1 − casos do rival / total`. Cada caso que passa dispara um golpe (`faisca`; `critico` no último) e um número de dano flutuante. Sem regra nova: é outra renderização do mesmo `Partida`.
- **Custo:** bundle principal 176,54 kB gzip (teto 250); os golpes são um chunk carregado sob demanda, 16,93 kB gzip.
- **Verificado no navegador:** renderiza a 360px sem rolagem horizontal; golpe desenha no canvas (≈27 mil pixels no quadro); sem erros no console. Vide [[X10-container-type-colapsa-largura|X10]].
- **Dos vídeos enviados:** HUD de vida no topo com %, números de dano flutuantes, plateia, quatro golpes em cartas (futuro loadout), flash e linhas de velocidade em golpe final, batalha em massa por atrito (vídeo A), 1v1 estilo Battlegrounds (vídeo B).
- **Fora desta fatia:** tipos, evolução, espectadores, ligação do demo ao `apps/servidor`.
- **Não verificado:** `y` do golpe foi ajustado (0,55 → 0,72) depois do último print; reduced-motion só lido no código.

## Relacionados
- [[E1-estetica-arcade-de-precisao|E1]]
- [[ADR-indice-das-adrs|ADRs]]
- [[C1-duelo-maratona-torres|C1]]
