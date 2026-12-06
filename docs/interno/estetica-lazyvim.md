# Estudo — a estética LazyVim, com evidência

> **Nota de 2026-11-09 (ADR-019):** este estudo continua valendo para a moldura de edição (editor, painéis, statusline). Sprites, arena e golpes seguem a pixel art detalhada descrita no `CLAUDE.md`.

> Documento de referência para o redesign do **Code Behind League**. Tudo aqui foi
> extraído da fonte: o código do tema e capturas reais da interface — não de memória
> nem de descrição de blog.

## Fontes consultadas

| O quê | Onde |
|---|---|
| Paleta exata (4 variantes) | `lua/tokyonight/colors/{storm,night,moon,day}.lua` em [folke/tokyonight.nvim](https://github.com/folke/tokyonight.nvim) |
| Editor completo (neo-tree + bufferline + float + lualine) | captura oficial do [LazyVim](https://www.lazyvim.org/) |
| Tema em contexto (diagnóstico, gutter, statusline) | captura `tokyonight storm` do repositório |
| Dashboard + which-key | captura do [folke/which-key.nvim](https://github.com/folke/which-key.nvim) |
| Componentes de UI | [lazyvim.org/plugins/ui](http://www.lazyvim.org/plugins/ui) · [dashboard](http://www.lazyvim.org/extras/ui/dashboard-nvim) |

---

## 1. A paleta, copiada da fonte

`storm` (o padrão que vamos usar — o mais claro dos escuros):

```
bg              #24283b     bg_dark      #1f2335     bg_dark1     #1b1e2d
bg_highlight    #292e42     fg           #c0caf5     fg_dark      #a9b1d6
fg_gutter       #3b4261     comment      #565f89     dark3        #545c7e
dark5           #737aa2     terminal_bk  #414868

blue   #7aa2f7   blue0  #3d59a1   blue1  #2ac3de   blue2  #0db9d7
blue5  #89ddff   blue6  #b4f9f8   blue7  #394b70
cyan   #7dcfff   green  #9ece6a   green1 #73daca   green2 #41a6b5
magenta #bb9af7  magenta2 #ff007c  purple #9d7cd8
orange #ff9e64   yellow #e0af68   red    #f7768e   red1   #db4b4b
teal   #1abc9c

git.add #449dab   git.change #6183bb   git.delete #914c54
```

Diferenças das outras variantes (o resto é herdado):

| | bg | bg_dark | bg_dark1 |
|---|---|---|---|
| **night** | `#1a1b26` | `#16161e` | `#0C0E14` |
| **storm** | `#24283b` | `#1f2335` | `#1b1e2d` |
| **moon** | `#222436` | `#1e2030` | `#191B29` |

`moon` também troca os acentos (fg `#c8d3f5`, blue `#82aaff`, green `#c3e88d`,
magenta `#c099ff`, yellow `#ffc777`, red `#ff757f`).

`day` **não é uma tabela**: é gerado invertendo `night` em código
(`Util.invert(colors)`), e `bg_dark` vira `blend(bg, 0.9, fg)`. Portanto, no
nosso CSS, `day` precisa ser calculado uma vez e escrito por extenso — não dá
para "inventar" um claro parecido.

---

## 2. O que faz *parecer* LazyVim — sete regras extraídas das capturas

### 2.1 A moldura é monocromática; a cor mora no conteúdo

Na captura do editor, toda a interface — árvore, abas, gutter, bordas — está em
tons de azul-acinzentado (`#3b4261`, `#545c7e`, `#565f89`). **Cor saturada só
aparece em três lugares:** o bloco de modo da statusline, o nome do buffer ativo,
e a sintaxe do código.

> É exatamente o inverso do nosso front atual, onde a moldura é colorida (bordas
> âmbar, magenta, ciano nos cartões) e o conteúdo é cinza. **Inverter isso é a
> maior mudança do redesign.**

### 2.2 Janela flutuante é mais **escura**, nunca mais clara

O popup de autocompletar e o float de documentação usam `bg_dark`/`bg_dark1` com
uma borda de 1px. Nada de "cartão elevado e mais claro com sombra" — a elevação
no terminal é para **dentro**, não para fora.

### 2.3 Separação por hairline e espaço, nunca por moldura grossa

Não existe uma única borda de 2px nem uma sombra na interface inteira. O que
separa painéis é: mudança de fundo de um passo (`#24283b` → `#1f2335`) e uma
linha de 1px `#3b4261`. O painel **ativo** é que ganha destaque de cor.

### 2.4 Comentário em itálico

Assinatura do tokyonight. Vale para tudo que é meta-texto: dica, rodapé,
"(6 hidden items)", contagem. É barato e muda a personalidade da tela inteira.

### 2.5 A statusline tem anatomia fixa

```
[ MODO ]▶[  branch ]▶ diagnóstico  breadcrumb            direita: tipo · pos · relógio
```

- bloco de modo com **cor sólida** e texto escuro (`NORMAL` azul, `INSERT` verde);
- separador em forma de seta (powerline `▶`);
- blocos seguintes em `bg_highlight`, texto `fg_dark`;
- diagnósticos com ícone + contagem (`⊗9  ⚠1  ⊙1`);
- lado direito alinhado com posição e relógio.

### 2.6 O gutter conta duas coisas ao mesmo tempo

Números **relativos** em `fg_gutter` (dim), com a **linha atual em número
absoluto** e mais clara, sobre `bg_highlight`. Guias de indentação são linhas
verticais de 1px, quase invisíveis. Sinais (⊗ ⚠ ⊙) ficam na coluna à esquerda.

### 2.7 Diagnóstico como texto virtual

O erro aparece **na própria linha**, à direita, prefixado por `●`, na cor do
nível. Não em tooltip, não em painel separado.

---

## 3. O dashboard / which-key — o molde da nossa tela inicial

Da captura do which-key sobre o dashboard:

- **Logo em pixel art**: "LAZYVIM" em blocos de ~8px, cor `blue`, com um
  **contorno fino deslocado** para baixo-esquerda (dá volume sem sombra). Detalhe
  decorativo: `z z z` diminuindo, subindo à direita.
- Abaixo do logo, uma **hairline** separa o cabeçalho da lista.
- **Três colunas** de atalhos, cada linha no formato:
  `tecla` (azul) · `→` (dim) · ícone colorido · rótulo.
- **Grupos começam com `+`** e vêm em magenta: `+file/find`, `+git`, `+ui`.
- Rodapé com as saídas: `<esc> close  <bs> go up a level` — a tecla em claro, a
  palavra em dim.
- Fundo **chapado**, sem gradiente, sem sombra, sem canto arredondado grande.

Isso é, literalmente, o layout da nossa tela inicial e da nossa paleta de
comandos.

---

## 4. Tradução para o Code Behind League

| LazyVim | CBLeague |
|---|---|
| logo ASCII `LAZYVIM` + `zzz` | logo pixel `CBLEAGUE` + cursor `▁` piscando |
| which-key (3 colunas de atalho) | tela inicial: `a → aprender`, `d → duelo`, `t → torres`, `r → ranking`, `p → perfil`, `:` → comando |
| bufferline | abas das áreas, com "diagnóstico" = partidas pendentes |
| neo-tree | catálogo de algoritmos (`ordenação/`, `grafos/`, `recursão/`) com ícone por estrutura |
| gutter com número relativo | painel de código do visualizador — e o **número da linha ativa** é o mesmo que o trace emite |
| diagnóstico virtual | a explicação da predição aparece **na linha**, com `●`, não em modal |
| bloco de modo (`NORMAL`/`INSERT`) | estado da sessão: `APRENDENDO` · `EM PARTIDA` · `RANQUEADA` |
| statusline direita (pos, relógio) | rank · PL · relógio da partida |
| float mais escuro | modal de resultado e de predição |
| `+grupo` em magenta | agrupamento no ranking e no catálogo |

### O pixel art entra aqui

Coerente com o que a captura mostra (blocos de 8px com contorno deslocado):

- logo `CBLEAGUE`;
- 9 escudos de rank;
- 10 medalhas;
- blocos da torre do Trick Towers (inteiro · rachado · caindo);
- avatar 16×16 gerado da sigla.

**Regra:** sprite é SVG autoral com `shape-rendering: crispEdges`, colorido por
`currentColor`, na grade de 8px. Nada de PNG — raster não troca de cor com o
tema e não escala.

---

## 5. Erros a não cometer (todos presentes no front atual)

| Erro | Por que quebra a estética |
|---|---|
| borda de 2px em tudo | o LazyVim não tem **nenhuma**; separação é hairline + fundo |
| sombra de offset sólido em cartões | terminal não projeta sombra; profundidade é fundo mais escuro |
| seis acentos decorativos | lá a moldura é monocromática e a cor é semântica |
| corpo de texto em cinza `#9a9aab` | o corpo é `fg #c0caf5`; cinza é **comentário**, e só |
| painel claro sobre fundo escuro | float é mais **escuro** que o editor |
| canto arredondado de cartão (8px+) | canto de terminal é 0–2px; o arredondado existe só na borda de float |
| três vozes tipográficas | é tudo monoespaçado; a serifada sobrevive só na prosa pedagógica |
| emoji como ícone | ícone é glifo geométrico/Nerd Font, colorido por papel |

---

## 6. Medidas de partida

| Propriedade | Valor |
|---|---|
| fonte de UI | JetBrains Mono, 13–14px, `line-height: 1.4` |
| grade | 8px (mesma de hoje) |
| raio | 0px em painel, 4px só em float |
| borda | 1px `#3b4261`; painel ativo em `blue` |
| gutter | 4ch, `fg_gutter`, linha atual em `fg` sobre `bg_highlight` |
| statusline | altura 24px, blocos com 8px de padding lateral |
| bufferline | altura 28px, aba ativa com barra superior de 2px em `blue` |
| densidade de lista | linha de 26px, zebra em `bg_dark` |
| transição de UI | 60–120ms linear (o editor responde, não anima) |
