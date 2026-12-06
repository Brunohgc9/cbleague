# Design system — "Arcade de Precisão"

**Requisitos:** UX-01 … UX-16, RNF-03 … RNF-05

A referência mental é **um manual técnico suíço dos anos 70 cruzado com um fliperama**: rigor absoluto de grade e tipografia, com cor e movimento que batem.

---

## 1. A lista negra — o que faz uma tela "parecer IA"

Nenhum destes entra no produto. São marcadores concretos, não questão de gosto.

| Proibido | Por quê |
|---|---|
| Gradiente roxo→azul, e qualquer gradiente de marca | A assinatura visual de 2023-2026. Instantaneamente genérico |
| Glassmorphism, blur, cards translúcidos | Idem |
| Inter / Geist como fonte de display | Corretíssimas e sem alma nenhuma |
| Ícone de sparkle | Literalmente o logotipo de "gerado por IA" |
| Texto com gradiente | — |
| Orbes flutuantes desfocados no fundo | — |
| `#0A0A0B` + borda `rgba(255,255,255,.08)` | O preset escuro do shadcn. Todo mundo usa |
| Sombra difusa (`0 4px 24px rgba(0,0,0,.1)`) | Suavidade é o oposto de jogo |
| Ilustração 3D isométrica pastel | — |
| Micro-animação de 200ms com `ease-in-out` | Sem peso, sem impacto, sem personalidade |

---

## 2. Cor

Superfícies **chapadas**. Nenhuma interpolação. Nove cores, e **nenhuma delas é decorativa**.

```css
/* packages/design-system/tokens/color.css */
:root {
  /* BASE — a mesa de trabalho. Nunca preto, nunca cinza de SaaS */
  --c-ink:       #16161D;  /* fundo profundo, levemente azulado */
  --c-slate:     #1F1F2A;  /* painel */
  --c-chalk:     #F4F1EA;  /* papel / texto — creme, não branco puro */
  --c-graphite:  #6B6B7B;  /* texto terciário e bordas — ver §2.2 */
  --c-graphite-light: #9A9AAB; /* texto secundário acessível */

  /* SEMÂNTICA DE ESTADO — cada cor tem UM significado, sempre, em TODO o produto */
  --c-idle:      #4A4A5C;  /* elemento em repouso        */
  --c-read:      #4CC9F0;  /* sendo lido        · ciano   */
  --c-compare:   #FFD60A;  /* sendo comparado   · âmbar   */
  --c-swap:      #FF4D6D;  /* trocando          · magenta */
  --c-sorted:    #06D6A0;  /* finalizado/correto· verde   */
  --c-pointer:   #FF8C42;  /* ponteiro/cursor   · laranja */
  --c-ghost:     #2A2A38;  /* fora de escopo             */
}
```

### 2.1 A regra que amarra tudo

**Se algo está âmbar, está sendo comparado. Sempre. Em todos os 200 problemas.**

É isso que reduz carga cognitiva extrínseca: depois de dez minutos, a pessoa lê a cor sem pensar. E é exatamente por isso que gradiente é proibido — um gradiente entre âmbar e magenta significaria o quê?

### 2.2 Contraste medido (sobre `--c-ink`)

| Token | Razão | Uso permitido |
|---|---:|---|
| `chalk` | 15,96:1 | Qualquer texto |
| `compare` | 12,75:1 | Qualquer texto |
| `sorted` | 9,54:1 | Qualquer texto |
| `read` | 9,36:1 | Qualquer texto |
| `pointer` | 7,78:1 | Qualquer texto |
| `graphite-light` | 6,50:1 | Texto secundário pequeno |
| `swap` | 5,60:1 | Qualquer texto |
| `graphite` | **3,44:1** | **Só texto grande (≥24px, ou ≥18,66px bold), bordas e ícones. Nunca corpo de texto** |
| `idle` | 2,08:1 | Só preenchimento. Nunca texto |
| `ghost` | 1,27:1 | Só preenchimento de "fora de escopo" |

> Regra de a11y que decorre disto: `--c-graphite` **não** é cor de texto secundário. Para texto secundário use `--c-graphite-light`. Este é o erro mais provável de acontecer neste sistema — está anotado aqui de propósito.

### 2.3 Nunca só cor (RNF-04)

Todo estado tem redundância: forma, ícone, padrão ou rótulo. Verificação obrigatória com simulação de protanopia, deuteranopia e tritanopia — todos os estados precisam continuar distinguíveis.

| Estado | Cor | Redundância |
|---|---|---|
| lido | ciano | brilho de borda pulsante |
| comparado | âmbar | dois traços de conexão entre os elementos |
| trocando | magenta | setas cruzadas |
| ordenado | verde | ícone de trava + borda dupla |
| ponteiro | laranja | seta com rótulo textual |
| erro | magenta | hachura diagonal + ícone |

---

## 3. Forma — física de objeto sólido

```css
:root {
  --radius:        4px;              /* chanfro, não bolha */
  --border-width:  2px;              /* sólida, sempre presente, na cor do estado */
  --shadow-solid:  4px 4px 0 rgba(0,0,0,.4);   /* offset SÓLIDO, nunca blur */
  --shadow-press:  2px 2px 0 rgba(0,0,0,.4);   /* estado pressionado */
}
```

Sombra com blur está proibida no produto inteiro. O offset sólido é o que dá peso físico e é assinatura de jogo — o oposto exato do card de SaaS.

---

## 4. Grade e espaçamento

Grade rígida de **8px**. Todo elemento pousa na grade.

```css
:root {
  --s-1: 4px;   --s-2: 8px;   --s-3: 16px;  --s-4: 24px;
  --s-5: 32px;  --s-6: 48px;  --s-7: 64px;  --s-8: 96px;
}
```

`--s-1` (4px) existe só para ajuste óptico interno de componente. Layout usa de `--s-2` para cima.

---

## 5. Tipografia — três vozes, nenhuma neutra

```css
:root {
  --font-display: 'Space Grotesk', 'Archivo', system-ui, sans-serif;
  --font-mono:    'JetBrains Mono', ui-monospace, monospace;
  --font-prose:   'Instrument Serif', 'Source Serif 4', Georgia, serif;
}
```

| Voz | Onde | Regra |
|---|---|---|
| **Display** — grotesca condensada | Títulos, números grandes, rótulos de UI | Tem caráter. Não é Inter |
| **Mono** | Código **e todo valor dentro de célula** | Valores são SEMPRE monoespaçados — dígitos alinham, e alinhamento é legibilidade quando 12 células mudam ao mesmo tempo |
| **Serifada** | Prosa: explicações, invariantes, enunciados | Sim, serifada. É a coisa mais barata de fazer que instantaneamente mata a cara de IA. Ninguém em SaaS de IA usa serifa |

### Escala

```css
:root {
  --t-xs: 12px;  --t-sm: 14px;  --t-md: 16px;  --t-lg: 20px;
  --t-xl: 26px;  --t-2xl: 34px; --t-3xl: 44px;
  --lh-tight: 1.15;  --lh-normal: 1.5;  --lh-prose: 1.65;
}
```

Prosa nunca abaixo de 16px e nunca acima de 72 caracteres por linha.

---

## 6. Movimento — o mais importante e o mais ignorado

Animação de jogo tem **antecipação, impacto e assentamento**. Animação de SaaS tem um fade de 200ms. A diferença entre este produto parecer um jogo ou parecer um formulário está inteiramente aqui.

```ts
// packages/design-system/tokens/motion.ts
export const spring = {
  default: { stiffness: 400, damping: 28 },   // passa um pouco do alvo e volta
  soft:    { stiffness: 260, damping: 30 },
  snap:    { stiffness: 600, damping: 24 },
} as const;

export const timing = {
  anticipation: 60,   // recuo antes de mover
  impact:       120,  // escala 1.0 → 1.12 → 1.0 na chegada
  ghostDecay:   180,  // rastro do elemento em movimento
  step:         280,  // duração total de um passo do trace
} as const;
```

### A receita de um passo

1. **Antecipação** — as duas células recuam 3px na direção oposta por 60ms.
2. **Transposição** — spring, não easing. Passa do alvo e volta.
3. **Impacto** — na chegada, escala 1.0 → 1.12 → 1.0 em 120ms. Na comparação decisiva, **screen shake de 2px**.
4. **Rastro** — o elemento em movimento deixa um fantasma que decai em 180ms.
5. **Assentamento** — o elemento ordenado "trava" com um clique visual: borda pisca em branco por 1 frame.

**Duração total: ~280ms.** Rápido o bastante para não entediar, lento o bastante para ver.

### `prefers-reduced-motion` (RNF-05)

Springs desligados, sem shake, sem rastro, sem overshoot. Transições ≤100ms. **O feedback de estado é preservado** — o que some é o movimento, não a informação.

---

## 7. Som — não é opcional

Sons curtos, sintetizados, tipo Teenage Engineering. Gerados por Web Audio, não por arquivos.

| Evento | Som | Detalhe |
|---|---|---|
| `read` | tick curto | — |
| `compare` | duas notas | **A altura codifica qual valor é maior.** Isso é sonificação real e ajuda de verdade |
| `swap` | thunk | — |
| `sorted` | uma nota de um acorde | O acorde se completa conforme o array ordena. **Quando termina, você ouviu um acorde** |
| `fault` | dissonância curta e seca | Nunca estridente. Erro não pune |

**Isto é a recompensa diegética (GAM-01)** — melhor que qualquer confete. Desligável a qualquer momento; **desligado por padrão na primeira sessão** (som que começa sozinho é hostil).

---

## 8. Layout da lição — resolvendo o split-attention (P3)

```
┌────────────────────────────────────────────────────────────┐
│  ‹ trilha    Ordenação › Bubble Sort            ▓▓▓▓░░ 4/6 │
├──────────────────────────┬─────────────────────────────────┤
│                          │  1  for i in 0..n-1:            │
│    ┌──┐┌──┐┌──┐┌──┐      │  2    for j in 0..n-i-1:        │
│    │ 5││ 2││ 9││ 1│      │▸ 3      if a[j] > a[j+1]:  ─┐   │
│    └──┘└──┘└──┘└──┘      │  4        swap(a[j],a[j+1]) │   │
│      ▲    ▲              │                             │   │
│      └────┴──────────────┼─────────────────────────────┘   │
│         j   j+1          │     ← a linha ativa se LIGA     │
│                          │       fisicamente às células    │
│  ▸ tudo depois daqui     ├─────────────────────────────────┤
│    já está ordenado      │  comparações  ████████░░  17    │
│    (invariante)          │  trocas       ███░░░░░░░   6    │
├──────────────────────────┴─────────────────────────────────┤
│   ╔═══════════════════════════════════════════════════╗    │
│   ║  5 > 2 ?   eles vão trocar?                       ║    │
│   ║      [  SIM  ]        [  NÃO  ]                   ║    │
│   ╚═══════════════════════════════════════════════════╝    │
│   ◂◂  ◂  ▐▐  ▸  ▸▸        velocidade ──●────           🔊  │
└────────────────────────────────────────────────────────────┘
```

Quatro decisões deliberadas, todas verificáveis em review:

1. **A linha de código ativa se conecta por um traço desenhado às células que ela toca.** Não é destaque na lateral — é uma ligação. É o P3 executado literalmente.
2. **O invariante fica sempre visível**, em serifada, canto inferior esquerdo. É a frase que a pessoa vai repetir na prova.
3. **Os contadores de custo são barras que crescem**, não números. A pessoa vê o formato da curva.
4. **A predição toma o rodapé inteiro e trava os controles.** Não dá para ignorar. É o P1.

---

## 9. Regras de componente

- Nenhum valor de estilo escrito fora dos tokens. Nenhum hex, nenhum px, nenhum ms solto. É motivo de rejeição em review.
- Todo componente interativo tem estado de foco **visível e distinto do hover** — borda de 2px em `--c-read`, sem outline removido.
- Alvo de toque mínimo de 44×44px.
- Todo componente com dados implementa os 5 estados (vazio, carregando, erro, parcial, pleno) e o Storybook cobre os 5.
- Componente ≤200 linhas.
- Nenhum elemento existe só para "ficar bonito". Se não tem função declarada, sai (UX-11).
