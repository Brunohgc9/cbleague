# Arquitetura de frontend

**Requisitos:** FE-01 … FE-12 · **ADRs:** 002, 007, 008

## 1. Stack e por quê

Critérios ponderados pelo que **este** produto exige: animação de alta frequência, editor embutido, visualização customizada, tempo real, e uma biblioteca distribuível.

| Critério (peso) | React/Next | Vue/Nuxt | SvelteKit | Blazor WASM |
|---|:-:|:-:|:-:|:-:|
| Ecossistema de visualização/animação (5) | **5** | 3 | 3 | 1 |
| Editor de código maduro (4) | **5** | 4 | 4 | 2 |
| Performance em animação de alta frequência (5) | 4 | 4 | **5** | 1 |
| Bundle inicial (3) | 3 | 4 | **5** | 1 |
| Distribuição da biblioteca via npm (4) | **5** | 3 | 3 | 1 |
| Talento e curva do time (4) | **5** | 3 | 2 | 3 |
| Maturidade de teste e a11y (3) | **5** | 4 | 3 | 3 |
| **Total (máx. 140)** | **123** | 100 | 101 | 43 |

Svelte ganha em performance bruta e perde no que mais importa aqui. E a diferença de performance é recuperada pelo fato de o motor ser TS puro **fora do ciclo de render do React** (FE-04). Blazor está fora: WebAssembly não acessa o DOM diretamente, e 60fps com dezenas de elementos atravessando a ponte de interop trava.

## 2. Bibliotecas — escolha e alternativa descartada

| Necessidade | Escolha | Descartado | Motivo |
|---|---|---|---|
| Editor | **CodeMirror 6** | Monaco | Monaco é ~5× maior, feito para IDE completa, difícil de estilizar dentro de um DS próprio. A API de decoração do CM6 é exatamente o que a ligação código↔estado (P3) precisa. |
| Animação | **Motion** + scheduler próprio | GSAP, react-spring | Springs de verdade, licença permissiva. O scheduler é nosso porque o trace é a fonte da verdade, não o motor de animação. |
| Render | **SVG nativo**; PixiJS só se medido | D3 como renderer, Canvas puro | D3 entra só como **layout e escala** (`d3-hierarchy`, `d3-force`, `d3-scale`). Quem toca o DOM é o React. |
| Estado | **Zustand** | Redux, Context puro | O trace é uma máquina de estados. Redux é peso morto; Context re-renderiza demais durante animação. |
| Realtime | **@microsoft/signalr** atrás de `IMatchTransport` | socket.io | Casa com o back .NET; a interface mantém a troca barata. |
| Estilo | **CSS Modules + custom properties** | Tailwind, styled-components | Tokens precisam ser a **única** fonte de valores. Utilitárias facilitam demais escrever valor solto — que é exatamente o que queremos impedir. |
| Testes | **Vitest · Playwright · axe-core** | Jest, Cypress | — |
| Docs de componente | **Storybook** | — | O DS precisa ser navegável fora do app. |

## 3. Estrutura

```
apps/web/src/
├── app/                    rotas (App Router)
├── features/
│   ├── lesson/             ← tudo de uma lição junto: componentes, hooks, estado, testes
│   ├── challenge/
│   ├── match/
│   ├── track/
│   └── profile/
├── shared/
│   ├── transport/          IMatchTransport + implementação SignalR
│   ├── workers/            hosts de Pyodide e QuickJS
│   └── lib/
└── styles/                 tokens importados do design-system
```

**Por feature, não por tipo de arquivo.** Um `components/` global com 200 arquivos é o começo do fim.

## 4. As quatro regras de performance

1. **O React não re-renderiza por frame.** A animação roda em `requestAnimationFrame` sobre o scene graph do core. Verificação: profiler mostra 0 re-renders durante reprodução contínua (FE-04).
2. **Código de usuário sempre em Worker.** Teste obrigatório: laço infinito no Tier V **não trava a UI** (FE-05).
3. **Runtime pesado é sob demanda.** Pyodide (~6MB) só baixa quando o usuário escolhe Python, com progresso visível (FE-07).
4. **Orçamento no CI.** Bundle da rota principal ≤250KB gzip. Estourou, o build falha (FE-06).

## 5. Estados de tela

Todo componente com dados implementa **cinco** estados, e o Storybook cobre os cinco:

| Estado | Regra |
|---|---|
| Vazio | Diz o que fazer em seguida, não só "nada aqui" |
| Carregando | Skeleton com o **formato do conteúdo real**, não spinner genérico |
| Erro | O que falhou, o que fazer, e o caminho de volta |
| Parcial | Trace interrompido, dados incompletos — é caso de uso de primeira classe |
| Pleno | — |

Toda espera tem rótulo: "Compilando", "Na fila (3º)", "Executando 12/20 casos". Nenhum spinner mudo (UX-16).

## 6. Responsividade

Ponto de quebra principal: **900px**. Abaixo disso, editor e visualizador viram abas — e **trocar de aba não perde posição na timeline nem código escrito** (UX-15). Isso não é detalhe: é o que decide se o produto é usável no notebook pequeno da faculdade.

## 7. Acessibilidade — critério de componente, não de release

`axe-core` no CI desde a primeira semana. Um componente sem estado de foco visível e sem ARIA correto **não passa em code review**. Tratar a11y como polimento final gera dívida impagável (risco R-12 do PRD).
