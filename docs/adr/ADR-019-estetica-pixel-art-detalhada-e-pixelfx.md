# ADR-019 — Estética de pixel art detalhada e efeitos vendorizados do pixelfx

**Data:** 2026-11-09 · **Estado:** aceita (aprovada por Bruno no chat em 2026-11-09)

## Contexto

O Bruno achou a interface boa, mas "tudo muito quadrado": a moldura é retangular e
chapada e os sprites são pequenos, gerados por silhueta. Ele quer pixel art mais
detalhada (referência: Ordem Paranormal: Enigma do Medo, sem copiar) e a "Arena",
onde o campeão luta em tempo real (`docs/interno/proposta-jogo-e-arte.md`).

O `CLAUDE.md` fixava "Arcade de Precisão" (superfícies chapadas, cantos de 4px,
tokyonight). Isso contradiz cenas escuras com luz. O contrato manda perguntar antes;
a aprovação veio explícita.

## Decisão

1. **Estética.** A direção passa a ser **pixel art detalhada**: sprites maiores com
   sombreamento à mão, cenários escuros com uma camada de luz e vinheta, e golpes com
   efeitos de partículas. Continuam valendo: cores com significado semântico fixo
   (âmbar = comparando), sem gradiente de marca, sem glassmorphism, sem sombra difusa,
   tudo vindo de tokens, `image-rendering: pixelated`, grade inteira de pixels.
   O tokyonight segue como tema da interface de edição; a **arena** é a cena nova.
2. **Efeitos.** Vendorizar do `patch-gg/pixelfx` (MIT, © 2026 Patch, © 2026 Hugo Duprez)
   só o necessário, em `packages/pixel/src/fx/`:
   - núcleo: `math`, `color`, `particles`, `shapes`, `sim`, `painter`, `font`, `fx`;
   - efeitos de golpe: `hit-spark`, `crit-hit`, `blunt-hit`, `parry`, `ricochet` + `_lib`.
3. **Fora:** `act`, `rig`, `actor`, `poses`, `scene` (rig de personagem, ~80 KB, e
   adaptado do Hollow Crown) e a fonte **Patch Pixel** (não é MIT). Os personagens
   continuam desenhados à mão em `atlas.ts`.
4. **Como.** Cópia com `NOTICE` (`packages/pixel/src/fx/NOTICE.md`), não `npm i
   github:...`: o repositório é recente, sem releases estáveis, e queremos fixar o
   que entra no bundle. O código é JS puro; fica como `.js` com `.d.ts` escrito à mão
   (o `strict` do contrato vale para a fronteira que escrevemos). Única edição no
   código copiado: `fx.js` perde a dependência de `actor.js` (efeitos de golpe não
   usam ator).

## Alternativas consideradas

- **`npm i github:patch-gg/pixelfx`:** traz tudo (244 efeitos, ~130 KB só de núcleo,
  rig e fonte não-MIT no mesmo repositório) e acopla a build a um repositório sem versão.
- **Escrever do zero:** semanas para chegar à mesma qualidade de partículas e luz.
- **Sprites de pacotes prontos:** licenças variadas e estilo desencontrado.

## Consequências

- Orçamento: o bundle da rota principal (175,37 kB gzip) não pode passar de 250 kB.
  A arena carrega os efeitos sob demanda (`import()`); medir antes de aceitar.
- Os efeitos usam `Uint32Array` e semente determinística, o que combina com a luta
  ser função de eventos do servidor (ADR-015).
- `CLAUDE.md` (seção Estética) e `docs/interno/estetica-lazyvim.md` são atualizados na mesma PR.
- Risco: dependência de um autor só. Mitigação: o código é nosso a partir da cópia.
