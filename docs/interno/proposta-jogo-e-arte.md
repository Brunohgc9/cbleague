# Proposta: tornar o PvP divertido e levar o pixel art a outro nível

Estado: **rascunho para o Bruno decidir**. Nada aqui foi implementado. Escrito em 2026-11-09.
Base: pesquisa web rápida (fontes no fim) somada ao que o repositório já tem. O que é opinião minha está marcado como tal.

## 1. Diagnóstico: por que "LeetCode PvP" não prende sozinho

Resolver um problema é uma atividade **silenciosa e privada**: a pessoa passa minutos sem retorno e só descobre o resultado no fim. Um duelo precisa do oposto: retorno a cada poucos segundos, tensão visível e um motivo para a revanche.

## 2. O que a pesquisa sustenta

- **Três necessidades (SDT/PENS, Ryan, Rigby e Przybylski):** autonomia, competência e vínculo predizem diversão e vontade de jogar de novo. É a base mais sólida que achei. Os mesmos autores tratam do lado ruim (uso problemático), então "viciante" aqui deve significar *querer jogar de novo por domínio*, não compulsão.
- **Matchmaking:** Glicko-2 (D3) já acompanha a incerteza do rating. O artigo EOMM (EA) mostra que o estado recente do jogador afeta a desistência, mas o próprio método manipula resultados para reter. **Recomendo não fazer isso**: combina mal com D5 e com o produto.
- **Perda dói mais que ganho** (relatos de jogadores; evidência fraca): mostrar rating perdido logo depois de errar pune duas vezes. Mostrar o que a máquina fez no erro (P1) transforma a perda em aprendizado.

## 3. Mudanças de jogo que proponho (opinião minha, a validar)

1. **Rodadas curtas (90 a 180 s) com micro-desafios**: prever a saída, completar a linha, achar o bug. Cumpre o P1 e dá fôlego para várias partidas por sessão.
2. **Cada caso de teste passado é um golpe visível** no duelo, com impacto, som e placar do adversário se movendo em tempo real. Competência sentida em segundos.
3. **Autonomia de verdade**: escolher linguagem e "loadout" (ex.: um poder por partida), banir um tópico antes da partida (como draft de MOBA).
4. **Vínculo**: revanche em um clique, rival fixo, replay compartilhável da "máquina rodando seu código".
5. **Pós-partida como produto**: replay passo a passo do erro, lado a lado com o do adversário. Quem perde sai sabendo uma coisa nova.
6. **Progressão visível separada do rating**: nível, coleção e escudos sobem mesmo na derrota; o rating fica discreto.
7. **Limites éticos** (propostos como regra): sem manipular resultado, sem streak que pune ausência, sem contagem regressiva artificial de perda.

Os eventos aleatórios (PR06) e o modo torres já apontam nessa direção; o que falta é o retorno por segundo e o pós-partida.

## 4. Pixel art

**O que falta hoje (observação do Bruno, confirmada pela leitura do `atlas.ts`):** a moldura é retangular e chapada, e os sprites são pequenos e gerados por silhueta mais `iluminar`. Isso dá coerência, mas pouco detalhe.

**O que o Enigma do Medo faz** (descrições de loja e resenha, não análise técnica): personagens em pixel art 2D sobre cenário escuro com iluminação dinâmica, onde a luz e o ambiente carregam o clima. Proponho, sem copiar: **sprites maiores e mais detalhados sobre cenas escuras com uma camada de luz**, vinheta, poeira e texto "riscado" no chão como textura.

**pixelfx (patch-gg/pixelfx):** licença MIT, JavaScript puro, sem dependências para uso no navegador, 244 efeitos de VFX (impacto, UI, pickups, transições, status, etc.), buffers separados de cor e luz aditiva, paleta e semente configuráveis. É **biblioteca de efeitos, não de personagens nem cenários**; serve para o "golpe visível" do item 2 e para o clima da luz. Tem skill própria para criar efeitos.

**Como incorporar sem violar o contrato:** copiar só o núcleo e os efeitos escolhidos para `packages/pixel` (vendorizado, com `NOTICE`), em vez de `npm i github:...`. Isso evita dependência externa crescente e mantém o orçamento de 250 KB. A fonte Patch Pixel **não** é MIT: não usar.

**Ferramentas livres para criar os sprites** (sem testar): Pixelorama, LibreSprite, Piskel, PixiEditor. Paletas e dither: Lospec (não consultei).

## 5. Conflitos com o contrato que exigem decisão

- A seção de estética do `CLAUDE.md` ("Arcade de Precisão": superfícies chapadas, cantos 4px) e o tema tokyonight (`docs/interno/estetica-lazyvim.md`) descrevem o contrário de "cena escura com luz e sprites detalhados". Mudar isso pede **ADR** e atualização do `CLAUDE.md`.
- Vendorizar o pixelfx é dependência nova: pede **ADR** e a sua confirmação.
- Rodadas curtas e pós-partida mexem em D1/P1 só por acréscimo, mas o "loadout" e o "ban" criam sistemas novos. Sugiro uma fatia por vez.

## 6. Conceito "Arena" (pedido do Bruno em 2026-11-09)

Referência: arena vista de cima em pixel art, no estilo de batalhas de monstros em tempo real (imagem enviada), com barras de vida no topo. Os dois vídeos enviados e o TikTok **não puderam ser vistos** nesta sessão (sem ffmpeg; o TikTok não abre por fetch); o conceito parte da imagem e da descrição do Bruno.

**A ideia em uma frase:** seu campeão luta sozinho na arena em tempo real; **o seu código é o que o fortalece**.

- **Tela única:** arena em cima (campeões lutando, 2 a 8), editor compacto embaixo. Passar casos de teste carrega ataques; velocidade dá iniciativa; erro faz o campeão tropeçar e abre a explicação (P1, errar não pune).
- **Rodadas por tema:** cada rodada é um micro-desafio de um tema (grafos, árvores, DP...). Campeões têm **tipo** ligado a uma família de algoritmos e levam bônus quando o tema bate. Para evoluir o campeão, é preciso dominar vários temas: é o motivo para estudar de verdade.
- **Evolução = domínio:** o campeão evolui conforme a repetição espaçada (FSRS) indica domínio, não por tempo de uso.
- **Espectador e viral:** feed de arenas ao vivo, torneio estilo hackathon com chaves de 16, replays curtos compartilháveis (formato vertical para TikTok).
- **Fim de rodada:** escolha de 1 entre 3 perks (roguelike) e recompensa variável (coleção de campeões e cosméticos).
- **Arquitetura:** a luta é uma função determinística de eventos (vereditos do juiz mais a semente do servidor), o que combina com ADR-015 e com `packages/compete`. A arena é, no primeiro corte, **outra renderização** do mesmo `Partida`, sem regra nova.
- **Honestidade sobre "muito viciante":** não dá para garantir no papel. Precisa de playtest com 5 a 10 pessoas e métrica de "mais uma partida". Retenção por domínio e coleção, não por compulsão (limites éticos do item 3).

**Primeiro corte proposto:** reskin da tela do duelo para arena (2 campeões, sprites animados, barras de vida ligadas ao placar real, golpe a cada caso passado). Sem tipos, sem evolução, sem espectadores. É a menor fatia para saber se a luta divertida funciona.

## Fontes

- [Ryan, Rigby e Przybylski, PENS (selfdeterminationtheory.org)](https://selfdeterminationtheory.org/player-experience-of-needs-satisfaction-pens/)
- [Przybylski, Ryan e Rigby, 2009](https://selfdeterminationtheory.org/wp-content/uploads/2014/04/2009_PrzbylskiRyanRigby_PSPB-1.pdf)
- [EOMM: Engagement Optimized Matchmaking (arXiv)](https://arxiv.org/pdf/1702.06820)
- [Matchmaking do Guild Wars 2 (Glicko)](https://wiki.guildwars2.com/wiki/Matchmaking)
- [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx)
- [Enigma do Medo, resenha (Critical Hits)](https://criticalhits.com.br/reviews/enigma-do-medo-analise-vale-a-pena-review/)
- [Pixelorama](https://scribe.disroot.org/post/2025114) (via listagem de alternativas ao Aseprite)
