# ADR-002 — Backend em ASP.NET Core, motor em TypeScript puro

**Status:** aceita · **Data:** 2026-08-18

## Contexto
O time tem competência e preferência por .NET. Ao mesmo tempo, o motor de visualização precisa animar dezenas de elementos a 60fps no browser e é o ativo com valor open-source do projeto.

## Decisão
- **Backend:** ASP.NET Core (.NET 9) — identidade, catálogo, progressão, FSRS, orquestração de partidas, rating, gateway de submissão.
- **Motor:** TypeScript puro em `packages/core`, sem nenhuma dependência de framework de UI.
- **Contrato:** o vocabulário de eventos é definido uma vez em JSON Schema (`packages/schema`) e os tipos de TS e C# são **gerados no CI**.

## Alternativas consideradas
- **Blazor WASM no front.** Rejeitada: WebAssembly não acessa o DOM diretamente; todo update atravessa a ponte de interop, o que trava animação de alta frequência. Some-se bundle em MB contra KB, e o ecossistema de visualização (D3, Motion, CodeMirror) inteiro em JS — envolver cada um via interop devolve ao JS com uma camada a mais.
- **Backend em Node.** Sem ganho técnico que justifique contrariar a competência do time.

## Consequências
+ O time trabalha na linguagem que domina no back.
+ O motor é publicável no npm e independente do app.
+ Se um dia houver front em Blazor, basta um binding fino — o motor continua rodando em JS, do lado certo da ponte.
− Duas linguagens no projeto. Mitigado pela geração de tipos a partir de fonte única.

## Regra derivada
Nunca escrever o mesmo tipo à mão em TS e C#. Divergência nesse contrato é a classe de bug mais cara possível aqui.
