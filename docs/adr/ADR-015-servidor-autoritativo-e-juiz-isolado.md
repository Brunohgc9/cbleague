# ADR-015 — Servidor autoritativo e juiz em domínio isolado

**Data:** 2026-11-03 · **Estado:** **proposta** (aguarda decisão do Bruno)

## Contexto

O motor de partida (`packages/compete/src/partida.ts`) recebe do cliente o número
de casos que passaram: `submeter(passados)`. Isso é correto para uma demonstração
e inaceitável para um ranking. Quem controla o navegador controla o resultado, e
o rating é a moeda do produto.

Junto com isso, o bundle do navegador carrega **44 casos ocultos** (26 nos
desafios, 18 na caça) e **13 gabaritos** (7 soluções de referência, 6 códigos
corretos da caça). Qualquer pessoa os lê no devtools. A SPEC-001 e a SPEC-002
afirmam que o caso oculto "continua oculto"; no código entregue isso só vale para
a interface.

Os casos de teste existem ainda duas vezes (`desafios.ts` em argumentos de
função, `CatalogoDeDesafios.cs` em stdin/stdout), e as duas listas divergem em
silêncio.

## Alternativas consideradas

**1. Manter o cliente como autoridade e detectar trapaça depois.** Descartada.
Detecção probabilística de forja de resultado é uma corrida perdida, e a D5 já
proíbe punição automática — então nem haveria o que fazer com a detecção.

**2. Cliente autoridade para prática, servidor só para ranqueado.** *Parte
adotada*: a prática continua no navegador, de graça. O ranqueado é o que muda.

**3. Servidor autoritativo com juiz em domínio isolado.** Escolhida.

## Decisão

1. **Resultado ranqueado só vem do juiz.** O motor deixa de aceitar `passados` e
   passa a registrar um **veredito** com origem verificável. A monotonicidade do
   placar, o desempate e o fim por tempo **não mudam**.
2. **O juiz é um domínio de segurança separado**: puxa o trabalho de uma fila,
   não recebe conexão de entrada, não tem credencial do núcleo (só a fila e uma
   URL assinada de vida curta para os casos privados).
3. **O conteúdo tem duas metades.** A **pública** (enunciado, exemplos, casos
   visíveis) vai ao navegador. A **privada** (casos ocultos, soluções, gabaritos
   da caça) **nunca sai do servidor**. Uma fonte, versionada, validada por JSON
   Schema; os adaptadores (argumentos de função ↔ stdin/stdout) são gerados.
4. **Na caça ranqueada o palpite vai ao servidor** e a resposta é certo/errado.
   `CacaAoBug.conferir()` passa a ser remoto.
5. Cada partida registra `desafio@versão`, para corrigir um caso não reescrever a
   história.

## Consequências

- **O custo de computação do juiz é o custo do produto** (~1,4 vCPU médios na fase
  2). Mitigado por cache por hash, limite por conta e prática local gratuita.
- **Corrigir o bundle é anterior a qualquer backend novo**: é decisão de build.
  Entra na Fase 0 do `docs/arquitetura/ARQUITETURA.md`.
- O `apps/api` existente **continua como juiz**; perde o catálogo próprio de
  casos e passa a consumir a fonte única.
- O teste de "o código do adversário nunca chega ao cliente" ganha um irmão:
  **nenhum gabarito aparece no `dist/`**, verificado por `grep` no CI.

## O que isto não decide

A linguagem do núcleo (ADR-016) e o modelo de tempo real e de dados (documento de
arquitetura §4.3–4.4).
