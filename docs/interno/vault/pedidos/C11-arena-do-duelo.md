---
id: C11
tipo: pedido
area: competir
status: parcial
prioridade: alta
depende_de: []
arquivos: [apps/demo/src/competicao/ArenaDeDuelo.tsx, apps/demo/src/competicao/ArenaDeDuelo.componente.test.tsx, apps/demo/src/competicao/competicao.css, apps/demo/src/competicao/TelaDePartida.tsx]
verificado: 2026-11-23
---
# C11 — Arena do duelo: dois campeões, vida e um golpe por caso

**Resumo:** primeira fatia da arena (ADR-019): sprites animados, barra de vida ligada ao placar real, golpe do pixelfx por caso passado.

O pedido do Bruno: ver o boneco batalhando como nos vídeos de batalha em tempo real, e que isso seja um jogo de verdade. Esta fatia só reveste o duelo; o motor não mudou.

- **Regra:** a vida de um lado é `1 − casos do rival / total`. Cada caso que passa dispara um golpe (`faisca`; `critico` no último) e um número de dano flutuante. Sem regra nova: é outra renderização do mesmo `Partida`.
- **Custo:** bundle principal 176,54 kB gzip (teto 250); os golpes são um chunk carregado sob demanda, 16,93 kB gzip.
- **Verificado no navegador:** renderiza a 360px sem rolagem horizontal; golpe desenha no canvas (≈27 mil pixels no quadro); sem erros no console. Vide [[X10-container-type-colapsa-largura|X10]].
- **Dos vídeos enviados:** HUD de vida no topo com %, números de dano flutuantes, plateia, quatro golpes em cartas (futuro loadout), flash e linhas de velocidade em golpe final, batalha em massa por atrito (vídeo A), 1v1 estilo Battlegrounds (vídeo B).
- **Ligação ao servidor (2026-11-09):** com `VITE_SERVIDOR_URL` definido, o duelo tenta criar a partida em `apps/servidor` (porta 5100) e mostra o placar que ele devolve; sem a variável, ou com o servidor fora do ar, cai no motor local com um aviso. Na partida do servidor somem pausar e acelerar (o relógio é dele) e o aviso de conexão aparece após consultas perdidas. O servidor aceita o navegador por `ORIGENS_PERMITIDAS` (padrão `http://localhost:5183`). **Limite conhecido:** o jogador é visitante, então o rating só muda quando existir conta; a revanche volta ao motor local se o servidor cair.
- **Visual PokeArena 2D (2026-11-23):** a pedido do Bruno, com as capturas do PokeArena 2D como referência, a arena virou um campo visto de cima: grama em faixas, linha do meio e círculo central, anel azul sob você e vermelho sob o rival, plaquetas no topo (retrato, nome, vida e uma barra fina âmbar com o progresso nos casos) e balão "Caso N!" / "Golpe final!" no lutador que acerta. Tudo por tokens; `y` do golpe passou de 0,72 para 0,6. Visto no navegador a 800px e 360px (sem rolagem horizontal), com golpe, dano e balão aparecendo.
- **Fora desta fatia:** tipos, evolução, espectadores.
- **Verificado ao vivo com o servidor:** criar partida, consultar a cada 750 ms, submeter (5/7 vindos do juiz, vida do rival em 29%), cooldown, aviso ao derrubar o servidor, fallback local. Só com um **juiz falso** (Docker desligado): o juiz real da API e o Piston não foram exercitados.
- **Não verificado:** reduced-motion só lido no código; o `y` novo do golpe (0,6) foi visto numa captura só.

## Relacionados
- [[E1-estetica-arcade-de-precisao|E1]]
- [[ADR-indice-das-adrs|ADRs]]
- [[C1-duelo-maratona-torres|C1]]
