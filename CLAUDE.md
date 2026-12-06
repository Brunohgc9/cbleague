# CB League — contrato de trabalho

Este arquivo é lido em toda sessão. Ele existe para impedir deriva arquitetural.
Se algo aqui conflitar com uma instrução pontual, **pergunte antes de seguir a instrução pontual**.

> **Estado real do código, antes de qualquer coisa:** leia `docs/interno/vault/00-INDEX.md`
> (34 linhas) e siga os links do que a tarefa exige. Este contrato diz **como
> trabalhar**; o vault diz **o que existe, o que falta e o que está quebrado**.
> *(Nota de 2026-11-05: este arquivo veio do repositório original `cb-league`; só
> os caminhos abaixo foram atualizados, o conteúdo das regras é o original.)*

Documento completo de requisitos: `docs/interno/origem/prd.md` (240 requisitos com ID).
Decisões arquiteturais: `docs/interno/origem/adr/` (ADR-000 a 010, as 5 decisões abaixo) e
`docs/adr/` (010 a 017, as do código). **O número 010 existe nas duas** — ver
`docs/interno/origem/LEIA-ME.md`.

---

## O que é este produto, em uma frase

Plataforma onde o estudante de Algoritmos e Estruturas de Dados **vê a máquina executando o próprio código**, é **obrigado a prever** o que vem a seguir, e depois **disputa isso** contra outra pessoa em tempo real.

O visualizador não é o produto. Ele é o tabuleiro. O produto é o loop de interação em cima dele.

---

## As 5 decisões que não se discutem sem ADR

| # | Decisão | ADR |
|---|---|---|
| **D1** | **Duas camadas de execução.** Python e JS rodam no browser (Web Worker), instrumentados, e produzem trace visualizável. C, C++, C#, Java, Go e Rust rodam **só** no juiz server-side e devolvem veredito/tempo/memória. Não existe visualização passo a passo para as seis. | ADR-003 |
| **D2** | **Núcleo do servidor em TypeScript (reusa `packages/compete`); `apps/api` em ASP.NET Core fica como juiz isolado. Motor de visualização em TypeScript puro.** O motor (`packages/core`) não conhece React, não conhece DOM obrigatoriamente, não conhece o backend. | ADR-002 → ADR-016 (2026-11-09) |
| **D3** | **Glicko-2** para rating. Não Elo, não TrueSkill. | ADR-005 |
| **D4** | **Big O é medido empiricamente**, por escalonamento de entrada e regressão log-log. Nunca inferido por análise estática do código. Quando a confiança é baixa, a classe é **indeterminada** e o peso é neutro. | ADR-006 |
| **D5** | **Não existe detector de "código escrito por IA".** Sinais comportamentais sinalizam para revisão humana; nunca punem automaticamente. | ADR-009 |

---

## Os 4 princípios de produto

**P1 — Nunca deixe a pessoa só assistir.**
Nenhuma animação roda mais de 4 passos sem exigir uma ação do usuário. O padrão é a predição. Errar **não pune** — errar **abre** a explicação.

**P2 — Ensine a máquina antes do algoritmo.**
O Módulo 0 (célula, variável, atribuição, cópia vs. referência, laço no tempo, frame de pilha) usa o mesmo vocabulário visual que todo o resto do produto usará.

**P3 — Um único campo de visão.**
A linha de código ativa se **liga por um traço desenhado** ao elemento que ela está tocando. Não é "destacada na lateral". Se o usuário precisa olhar em dois lugares, o design falhou.

**P4 — O andaime tem que morrer.**
Todo apoio (dica, narração, destaque, predição guiada) tem um contador e some sozinho conforme a pessoa acerta. O usuário nunca configura isso manualmente.

---

## Regras de código

### Sempre

- TypeScript `strict: true`. Zero `any` implícito.
- Arquitetura por feature (`features/challenge/`), não por tipo de arquivo (`components/` global).
- Componentes ≤ 200 linhas. Acima disso, justifique por escrito na PR.
- Todo componente com dados implementa os **5 estados**: vazio, carregando, erro, parcial, pleno.
- Todo valor de estilo vem de um token do design system. Nenhum hex, px ou ms solto em componente.
- Código de usuário **sempre** em Web Worker. Nunca na thread principal.
- Teste antes de considerar pronto. Motor: cobertura ≥85%. Pontuação e rating: 100%.

### Nunca

- **Nunca** adicione uma dependência sem ADR e sem justificar tamanho e alternativa considerada.
- **Nunca** faça o React re-renderizar por frame de animação. A animação roda em `requestAnimationFrame` sobre o scene graph; o profiler deve mostrar **0 re-renders** durante reprodução contínua.
- **Nunca** execute código de usuário no servidor principal. O juiz é um host isolado, sem rede.
- **Nunca** envie o código do adversário ao cliente durante uma partida. Existe teste automatizado para isso.
- **Nunca** deixe uma tela quebrar por causa de código errado do usuário. Trace parcial é caso de uso, não exceção.
- **Nunca** gere dezenas de arquivos de scaffolding "para depois". Construa a fatia mínima que funciona ponta a ponta.
- **Nunca** escreva um `TODO` no lugar de perguntar. Se o requisito está ambíguo, pergunte.

---

## O que "pronto" significa

Uma entrega está pronta quando:

1. os critérios de aceitação da tarefa passam;
2. testes escritos e verdes;
3. acessibilidade verificada (navegação por teclado + `axe-core` sem violações sérias);
4. responsivo de 360px a 2560px, sem scroll horizontal;
5. os 5 estados de tela implementados;
6. orçamento de performance respeitado (ver abaixo);
7. documentação atualizada **na mesma PR**;
8. nenhum valor de estilo fora dos tokens.

## Orçamentos de performance (falham o build)

| Alvo | Limite |
|---|---|
| Bundle da rota principal | ≤ 250 KB gzip (sem Pyodide, que é sob demanda) |
| Frame time com 200 elementos animados | p95 ≤ 16,7 ms |
| Latência de digitação no editor (300 linhas) | p95 ≤ 16 ms |
| Primeiro frame do trace (Tier V) | ≤ 400 ms |
| Ir a qualquer passo num trace de 10.000 eventos | ≤ 16 ms |

---

## Estética — pixel art detalhada (ADR-019, 2026-11-09)

> Substitui o "Arcade de Precisão" de agosto por decisão do Bruno (ADR-019). A moldura de edição segue o LazyVim/tokyonight (`docs/interno/estetica-lazyvim.md`); a **arena** e os sprites seguem esta seção.

Pixel art 2D **detalhada**: sprites maiores com sombreamento à mão, cenas escuras com uma camada de luz e vinheta, golpes com partículas (efeitos vendorizados do pixelfx em `packages/pixel/src/fx`, licença e avisos em `NOTICE.md`). Referência de clima: Ordem Paranormal: Enigma do Medo, sem copiar.

### Proibido (continuam sendo os marcadores de "tela genérica de IA")

Gradiente de marca · glassmorphism e blur de interface · Inter/Geist como display · ícone de sparkle · texto com gradiente · orbes desfocados no fundo · o preset escuro do shadcn · sombra difusa de UI · ilustração 3D isométrica pastel · animação de 200ms com `ease-in-out` · a fonte Patch Pixel (não é MIT).

### Exigido

Pixels em grade inteira (`image-rendering: pixelated`, escala inteira) · 9 cores com significado semântico **fixo** (âmbar = comparando, sempre) · todo valor de cor e medida vindo de token · luz e partículas só como **efeito de cena** (arena, golpes), nunca como decoração de tela · movimento com springs, antecipação e impacto · efeitos determinísticos por semente (a mesma luta aparece igual para todos) · cada cor que aparece diz alguma coisa.

---

## Estrutura do repositório

```
apps/web/           Next.js 15 + React 19 — a aplicação
apps/api/           ASP.NET Core (.NET 9) — o juiz (núcleo do servidor: TypeScript, ADR-016)
packages/core/      @cbleague/core — motor, TS puro, ZERO deps de UI
packages/react/     @cbleague/react — bindings finos
packages/design-system/
packages/algorithms/  algoritmos instrumentados (o catálogo)
packages/schema/    JSON Schema do trace → gera tipos TS e C#
content/            lições, desafios, casos de teste
infra/              docker-compose, juiz, deploy
docs/               esta documentação + adr/ + tasks/
```

---

## Como trabalhar

1. Pegue **uma** tarefa (as de agosto estão em `docs/interno/origem/tasks/`; o estado atual em `docs/interno/vault/`). Uma, não três.
2. Leia os critérios de aceitação dela **antes** de escrever código.
3. Se a tarefa parecer grande demais, divida e proponha a divisão antes de começar.
4. Implemente a fatia mínima que funciona ponta a ponta.
5. Teste. Valide contra os critérios. Só então avance.

A ordem das fases está em `docs/interno/origem/roadmap.md` e **não** é sugestão: cada fase depende da anterior estar certa.

## O marco que decide o projeto

Semana 8: o motor precisa rodar **bubble sort** (array), **inserção em BST** (árvore com layout dinâmico) e **DFS** (grafo) sem código especial para nenhum deles. Se um dos três exigir gambiarra, o vocabulário de eventos está errado e é refeito ali. Refazer na semana 8 custa 2 semanas; na semana 24 custa o projeto.
