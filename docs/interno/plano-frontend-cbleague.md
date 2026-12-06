# Plano — refazer o front do **Code Behind League**

> Estética: **LazyVim** em primeiro lugar; pixel art de jogo 2D como tempero, não como tema.
> Objetivo declarado pelo autor: hoje está *poluído, genérico, feio e escuro demais*.

---

## Fase 0 — Descoberta (executada, com fontes)

### 0.1 Ferramentas de design realmente disponíveis

| Ferramenta | Estado | O que dá para fazer |
|---|---|---|
| **Figma MCP** | ✅ autenticado (`Bruno`, plano *starter*, team `1205523995681641873`) | 14 skills, entre elas `figma-generate-library` (montar design system com variáveis + componentes), `figma-use` (API de plugin), `figma-generate-design` (montar telas), `figma-code-connect` (mapear componente ↔ código), `figma-shaders`, `figma-generate-diagram` |
| **Canva MCP** | ✅ autenticado · **0 brand kits** | `generate-design`, `export-design`. Útil só para peça de marketing; **não** para asset de produto |
| Skills do claude.ai | ❌ `SearchSkills` → 0 resultados | — |
| Conectores instalados | ❌ `list_connectors` → 0 | — |
| Skills locais de design | ✅ presentes | `modern-web-guidance` (**obrigatória** antes de HTML/CSS), `design:design-system`, `design:design-critique`, `design:accessibility-review`, `design:design-handoff`, `design:ux-copy`, `artifact-design`, `dataviz`, e as `gstack`: `design-consultation`, `design-html`, `design-review`, `design-shotgun` |
| Conectores **sem autorização** | ⚠️ | `figma` (plugin PM), `notion`, `slack`, `linear`, `atlassian`, `github`, e outros 11 — precisam ser autorizados nas configurações de conectores do claude.ai; nesta sessão não dá para rodar OAuth |

**Anti-padrão:** não usar Canva para gerar sprite/ícone de produto. Raster gerado não é tematizável, não escala e não responde a `currentColor`. Pixel art aqui é **SVG autoral com `shape-rendering: crispEdges`**.

### 0.2 A paleta, com fonte

Tokyonight (folke) — o tema padrão do LazyVim. Valores confirmados:

| Papel | Night | Storm | Moon | Day |
|---|---|---|---|---|
| fundo | `#1a1b26` | **`#24283b`** | `#222436` | `#e1e2e7` |

Comuns: `fg #c0caf5` · `comment #565f89` · `borda #3b4261` · `painel/sidebar #1f2335` · `linha ativa #292e42` · `float/preto #15161e`
Terminal: `red #f7768e` · `green #9ece6a` · `yellow #e0af68` · `blue #7aa2f7` · `magenta #bb9af7` · `cyan #7dcfff` · `white #a9b1d6`
Diagnóstico: `error #db4b4b` · `warn #e0af68` · `info #0db9d7` · git `+#449dab ~#6183bb -#914c54`

**Decisão:** padrão = **storm** (`#24283b`), o mais claro dos escuros. Os quatro ficam disponíveis, incluindo **day** para quem projeta em sala com projetor — que é exatamente o cenário de demonstração.

### 0.3 O vocabulário visual do LazyVim (o que copiar)

| Elemento do LazyVim | Vira o quê no CBLeague |
|---|---|
| **bufferline** (abas de buffer no topo) | navegação principal: `aprender · competir · ranking · perfil`, com ponto de "modificado" e `×` |
| **lualine** (statusline) | barra inferior fixa: bloco de modo (`NORMAL`/`MATCH`), rank, PL, acessos, relógio da partida |
| **neo-tree** (árvore de arquivos) | catálogo de algoritmos como árvore navegável (`ordenação/`, `grafos/`, `recursão/`) |
| **which-key** (popup de atalhos) | painel de ajuda ao apertar `?` — e é a documentação viva dos atalhos |
| **linha de comando `:`** | **barra de comando do produto**: `:play bubble-sort`, `:duel @Brunohgc9`, `:theme day` |
| **lazy.nvim** (gerenciador) | a estética das listas densas: ranking e histórico |
| **janela flutuante com borda arredondada** | modais: predição, resultado de partida, perfil |
| **gutter** (número de linha + sinal git) | painel de código do visualizador (já existe, ganha o gutter) |

Fontes: [tokyonight.nvim](https://github.com/folke/tokyonight.nvim) · [LazyVim UI](http://www.lazyvim.org/plugins/ui) · [Dashboard](http://www.lazyvim.org/extras/ui/dashboard-nvim) · [which-key](http://www.lazyvim.org/plugins/editor) · [variantes do tema](https://deepwiki.com/folke/tokyonight.nvim/1.2-theme-variants)

> **O estudo completo, com as capturas analisadas e as sete regras extraídas
> delas, está em [`docs/interno/estetica-lazyvim.md`](./estetica-lazyvim.md). Toda fase
> abaixo cita esse documento — nenhuma decisão visual sai de memória.**
>
> As três regras que mais mudam o resultado:
> 1. **a moldura é monocromática, a cor mora no conteúdo** (hoje fazemos o inverso);
> 2. **flutuante é mais escuro que o fundo**, nunca um cartão claro com sombra;
> 3. **separação é hairline de 1px + espaço** — não existe borda de 2px nem sombra.

### 0.4 Diagnóstico do front atual — com números, não com opinião

Medido em `apps/demo/src` (1.527 linhas de CSS):

| Sintoma | Medida | Causa |
|---|---|---|
| poluição | **40** `border: 2px solid` + **29** `box-shadow` | *tudo* é cartão com borda grossa e sombra sólida: nada tem hierarquia, tudo grita igual |
| genérico | **6** acentos competindo (âmbar, magenta, ciano, verde, roxo, laranja) usados **decorativamente** | a cor deixou de significar estado e virou enfeite — some a leitura semântica |
| escuro demais | corpo de texto em `#9a9aab` sobre `#1f1f2a` | o texto principal é **cinza**, não claro. A tela inteira lê como apagada |
| deriva | **22** hexadecimais soltos no app, com `@cbleague/tokens` existindo | os tokens não são usados; trocar tema é impossível |
| sem âncora | nenhuma moldura persistente | cada tela inventa o próprio layout; o olho se reancora a cada navegação |

---

## Direção de design (o contrato)

1. **A aplicação é uma janela de editor.** Moldura persistente: bufferline em cima, statusline embaixo, árvore à esquerda (recolhível), `:` para comando. O conteúdo muda; a moldura não.
2. **Borda só onde há foco.** 1px `#3b4261` como padrão; o painel ativo recebe borda de acento — como o split ativo do Neovim. Sombra sólida **sai** da UI e fica só nos elementos de pixel art.
3. **Um acento de interação** (`blue #7aa2f7`). As 9 cores semânticas do visualizador continuam existindo, mas **só dentro do palco** — fora dele, cor é informação de estado (erro, aviso, sucesso), nunca decoração.
4. **Texto claro.** Corpo em `#c0caf5`; `#565f89` só para o que é literalmente comentário. Isso sozinho resolve metade do "escuro demais".
5. **Uma voz tipográfica: monoespaçada** (JetBrains Mono). A serifada sobrevive num lugar só — o invariante e a prosa pedagógica do módulo de aprender, que é onde ela ganha.
6. **Pixel art com regra:** grade de 8px, sprites em SVG `crispEdges` coloridos por `currentColor`. Onde entra: rank, medalha, avatar, blocos da torre, ícone de modo. Onde **não** entra: tipografia, layout, ícone de UI (esses são glifos do Nerd Font / geométricos).
7. **Movimento:** springs continuam no visualizador. A UI ganha transições curtas e mecânicas (60–120ms), como um editor respondendo — nada de *ease-in-out* de 200ms.

---

## Inventário de telas

| # | Tela | Estado | Referência LazyVim |
|---|---|---|---|
| 1 | **Dashboard** | **nova** | dashboard-nvim: ASCII `CBLEAGUE`, ações com atalho, rodapé com "129 testes · 9 algoritmos" |
| 2 | **Aprender** | refazer sobre a moldura | árvore de algoritmos + palco + painel de código com gutter |
| 3 | **Lobby** | refazer | lista densa estilo lazy.nvim; cartão de modo sem borda grossa |
| 4 | **Arena** | refazer | statusline vira HUD; modais como janela flutuante |
| 5 | **Ranking** | refazer | tabela densa monoespaçada, zebra por `#1f2335` |
| 6 | **Perfil** | refazer | painel dividido; medalhas em pixel art |
| 7 | **Configurações** | **nova** | tema (storm/night/moon/day), movimento reduzido, narração, som |
| 8 | **Ajuda / atalhos** | **nova** | which-key: grade de teclas por prefixo |
| 9 | **Histórico** | **nova** | lista de partidas com semente — clicar reproduz o replay |

Transversal: **paleta de comandos** (`:` ou `Ctrl+K`) e **atalhos de teclado** em tudo.

---

## Fase 1 — Renomear para Code Behind League

**Implementar**
- `@cbleague/*` → `@cbleague/*` nos 5 pacotes, imports, aliases de Vite/Vitest/tsconfig.
- Prefixo de CSS `--tr-` → `--cb-`; classe raiz `.cbleague` → `.cbleague`.
- `<title>`, README, PROTOCOL, `package.json` raiz, `vercel.json`.

**Verificação**
- `grep -ri "cbleague" --include="*.ts*" --include="*.json" --include="*.css" | wc -l` → **0** fora de `docs/historico/`.
- `npm test` → 129 verdes · `npm run build` → limpo.

**Anti-padrão:** renomear a pasta do repositório no meio do caminho (quebra o remote e o link da Vercel). Pasta fica; nome do produto muda.

---

## Fase 2 — Design system: tokens tokyonight + biblioteca no Figma

**Implementar**
1. `packages/tokens/cbleague.css`: **todas** as variáveis da tabela 0.2, em 4 blocos de tema (`[data-tema="storm|night|moon|day"]`), mais escala de espaço 8px, raio (2px — canto de terminal, não de cartão), tipografia mono/serif e durações.
2. `packages/tokens/src/tokens.ts`: os mesmos valores tipados para o motor de animação, **lendo do CSS** onde possível (a regra "nenhum valor duplicado" que já vale hoje).
3. Teste de contraste (copiar o padrão de `cb-league/packages/design-system/tokens/contraste.ts`, que já existe e funciona): todo par declarado como texto ≥ 4,5:1 nos **quatro** temas.
4. **Figma** (`figma-generate-library` + `figma-use`, nesta ordem — as duas skills são pré-requisito obrigatório das ferramentas): criar variáveis de cor/espaço/tipo e os componentes base (bufferline, statusline, painel, botão, campo, medalha) com os quatro modos de tema.

**Verificação**
- `grep -rE "#[0-9a-fA-F]{3,8}" apps/*/src --include="*.css" | wc -l` → **0**.
- Teste de contraste verde nos 4 temas; falha ao provocar (usar `comment` como corpo de texto).
- Arquivo do Figma com 4 modos e ≥ 6 componentes publicados.

**Anti-padrão:** inventar tom "parecido" com tokyonight. Os hexes da tabela 0.2 são copiados, não estimados. Se faltar um papel, **perguntar** — não improvisar.

---

## Fase 3 — A moldura (o que faz parecer LazyVim)

**Implementar** — `apps/demo/src/shell/`
- `Bufferline.tsx` — abas com ícone, indicador de modificado, `×`, atalho `Alt+1..4`.
- `Statusline.tsx` — blocos: modo · contexto · diagnóstico · direita (rank, PL, relógio). Mesma anatomia do lualine.
- `Arvore.tsx` — navegação lateral recolhível (`Ctrl+B`), com `▸/▾`, indentação e ícone por tipo.
- `LinhaDeComando.tsx` — `:` abre; comandos `:play <algo>`, `:duel <@jogador>`, `:theme <nome>`, `:help`. Registro de comandos **tipado**, com autocomplete.
- `WhichKey.tsx` — popup de atalhos ao segurar `Espaço` ou apertar `?`.
- `JanelaFlutuante.tsx` — modal com borda arredondada e título no topo da borda (` Resultado `), como o `nvim_open_win`.

**Verificação**
- Navegar o app inteiro **sem mouse**: `Alt+1..4`, `Ctrl+B`, `:`, `?`, `Esc`.
- `axe-core` sem violação séria; foco visível em tudo; `aria-live` do visualizador preservado.
- Profiler: 0 re-render do React durante reprodução contínua (regra que já vale).

**Anti-padrão:** simular o Neovim a ponto de exigir que a pessoa saiba Vim. Todo atalho tem equivalente clicável — a estética é de terminal, a usabilidade não.

---

## Fase 4 — Telas sobre a moldura

Ordem: **Dashboard → Aprender → Lobby → Arena → Ranking → Perfil → Configurações → Ajuda → Histórico**.

Cada tela entrega: layout na grade de 8px, estados vazio/carregando/erro/parcial/pleno, atalho registrado no which-key, e **nenhum** valor visual fora de token.

**Verificação por tela**
- 360px a 2560px sem scroll horizontal.
- Contraste do corpo ≥ 4,5:1 nos 4 temas.
- `grep -c "box-shadow" ` por arquivo → só onde há pixel art.

**Anti-padrão:** recriar o cartão-com-borda-grossa. Hierarquia agora vem de **superfície e espaço**, não de moldura.

---

## Fase 5 — Pixel art

**Implementar** — `apps/demo/src/pixel/`
- `sprites.tsx`: matriz `string[]` → `<svg shape-rendering="crispEdges">` com `currentColor`. Um sprite = 8×8 ou 16×16.
- Conjunto: 9 escudos de rank, 10 medalhas, 4 ícones de modo, bloco de torre (inteiro/rachado/caindo), cursor piscante.
- Torre do Trick Towers redesenhada com blocos em pixel art e queda por keyframes.

**Verificação**
- Nenhum PNG/JPG no bundle: `find apps/demo -name "*.png" -o -name "*.jpg" | wc -l` → 0.
- Sprite herda cor do tema (trocar tema muda o sprite).
- Bundle da rota principal ≤ 250 KB gzip (hoje: 111 KB).

**Anti-padrão:** gerar sprite no Canva/DALL·E. Raster não troca de cor com o tema e infla o bundle.

---

## Fase 6 — Verificação final

1. `npm test` (129) · `npm run typecheck` · `npm run build` — verdes.
2. Grep de anti-padrões: hex solto no app → 0; `border: 2px solid` fora de pixel art → 0; `ease-in-out` → 0.
3. Contraste nos 4 temas; `axe-core` sem violação séria; navegação completa por teclado.
4. `design:design-critique` + `gstack design-review` sobre as telas prontas — os dois procuram exatamente "AI slop" e inconsistência de espaçamento.
5. Publicar: `npx vercel login` (uma vez) → `npx vercel deploy --prod`.

---

## Decisões que preciso de você antes da Fase 1

1. **Escopo do rename** — só o nome visível, ou também os pacotes `@cbleague/*` → `@cbleague/*`? (o segundo toca todos os imports do repositório)
2. **Tema padrão** — `storm` (escuro, porém o mais claro dos escuros) ou `day` (claro de verdade, melhor para projetor em sala)?
3. **Figma** — autorizo criar o arquivo do design system na sua conta (`Bruno's team`)? Isso **escreve** na sua conta: cria um arquivo novo com variáveis e componentes.
4. **Idioma** — a UI segue toda em pt-BR, certo? (o código já é em português)

---

## Estado — o que saiu do plano e virou código

| Fase | Estado |
|---|---|
| 0 — Descoberta | **feita.** Resultado em [`docs/interno/estetica-lazyvim.md`](./estetica-lazyvim.md) |
| 1 — Rename para CBLeague | **feita.** `@trilho/*` → `@cbleague/*` em todo o repositório |
| 2 — Design system | **feita.** Tokens tokyonight storm + `@cbleague/pixel` + arquivo no Figma |
| 3 — A moldura | **feita.** Bufferline, statusline, flutuante, linha de comando, which-key |
| 4 — Telas sobre a moldura | **feita.** As nove telas passaram pela moldura |
| 5 — Pixel art | **feita.** Logo, 9 escudos, 10 medalhas, 8 estruturas, blocos, herói, ícones e cenário |
| 6 — Verificação final | pendente: `axe-core`, responsivo 360–2560, orçamento de bundle |

### O que a Fase 0 dizia e a implementação confirmou

O diagnóstico numérico (22 hexes, 29 sombras, 40 bordas de 2px, corpo de texto
em cinza) apontava para uma causa só: **a moldura era colorida e o conteúdo era
cinza.** Inverter isso foi de fato a maior mudança, e ela custou pouco código —
o passe de `scripts/destokenizar.mjs` resolveu 233 cores de uma vez, e o resto
foi mover a cor da borda dos cartões para dentro deles.

### O que a Fase 0 não previu

Três colisões de nome de classe, todas encontradas só ao rodar:

- `.aba` — a aba da bufferline contra a aba de seção da competição;
- `.entrada` — a **tela** de login contra o **campo** de dados do visualizador,
  que herdou um `min-block-size: 100dvh` e virou um campo de 746px de altura;
- o escopo `.cbleague` dos tokens, que a aplicação nunca aplicou na raiz — é a
  razão de os 22 hexes existirem: sem os tokens em escopo, não havia como usá-los.

A lição para as próximas fases: **CSS global de aplicação e CSS de biblioteca
precisam de prefixos diferentes.** A biblioteca já tem o dela (`cbleague-`); a
aplicação não tem nenhum.

### O segundo passe — o que "não está condizente" era, medido

Depois da conversão mecânica, três telas ainda destoavam. As causas, em números:

| Causa | Quanto |
|---|---|
| famílias de fonte declaradas na mão | **53** |
| tamanhos de fonte em px soltos | **73**, em 17 valores distintos |
| molduras coloridas em painel | **16** |
| seletores "escolha um entre poucos" com desenho próprio | **3** (frentes, abas de seção, velocidade) |

Dezessete tamanhos de fonte não eram dezessete decisões: eram dezessete
acidentes. A escala do tema tem cinco degraus, mais um — `--tr-t-numero` —
para o número que **é** o assunto da tela: relógio de partida, delta de rating,
posição na temporada.

E os três seletores viraram o mesmo componente visual da bufferline. Duas
soluções diferentes para o mesmo problema é exatamente o que faz duas telas do
mesmo produto parecerem dois produtos.

**A regra que separa moldura de objeto**, e que sobrou escrita no CSS: painel
não usa borda colorida — a cor vira traço de 2px lá dentro. Botão usa, porque
no terminal um botão **é** um retângulo de fio. A pergunta que decide: a
moldura está em volta de conteúdo, ou a moldura **é** o objeto?

### Dívida conhecida

1. **As rampas de sprite não acompanham o tema `day`.** Elas são derivadas do
   `storm` e ficam legíveis no claro, mas não são recalculadas. Resolver é rodar
   `scripts/rampas.mjs` com o fundo e o texto do `day` e publicar um segundo
   bloco de variáveis.
2. **Bandeira de país ainda é emoji** na lista de competidores. Bandeira é dado,
   então passa — mas as medalhas, que eram glifo tipográfico, já viraram sprite.
3. **O Figma tem um modo só.** O plano Starter limita a coleção a um modo, então
   `night`, `moon` e `day` existem no CSS mas não no arquivo de design.
4. **Falta a verificação final**: `axe-core` sem violações sérias e o orçamento
   de bundle. O responsivo foi conferido a 360px — sem scroll horizontal.
