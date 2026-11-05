# ADR-018 — Casos ocultos e gabaritos moram na API

**Data:** 2026-11-05 · **Estado:** aceita (PR03 + PR01)

## Contexto

O catálogo de `@cbleague/compete` levava para o navegador 26 casos ocultos de
desafio, 7 soluções de referência e 6 códigos corretos de caça. Quem abrisse o
DevTools lia tudo, e o botão "submeter" rodava no próprio navegador.

## Decisão

- Casos ocultos, `solucao` e `correto` ficam em `apps/api/src/CBLeague.Api/Dados/*.json`
  (recursos embutidos). O pacote público só tem o que a pessoa vê e `totalDeCasos`.
- O juiz da API julga `POST /desafios/{id}/submissoes` e `POST /cacas/{id}/correcoes`;
  o DTO omite entrada/esperado/obtido de caso oculto.
- "submeter" sempre vai ao juiz. Juiz fora do ar é falha (`role=alert`,
  "Nada foi submetido"), nunca um 0/N. "rodar" continua local, só nos casos visíveis.
- Os testes lêem a cópia privada via `packages/compete/test/privado.ts`; um teste
  de deriva (`desafios-privados.test.ts`) compara pública e privada.

## Consequências e riscos conhecidos

1. **`GET /desafios/{id}/solucao` e `GET /cacas/{id}/correto` — barreira parcial.**
   Desde 2026-11-05 respondem 403 por padrão e só abrem com `GabaritosAbertos: true`
   (ligado só em Development, para o piloto automático). A regra definitiva — só
   depois do fim da partida, só para quem jogou — espera a sessão de partida do
   servidor (PR04, ADR-015). Em produção o piloto automático fica sem gabarito.
2. Na caça, todos os casos são públicos por desenho; o segredo real é `correto`.
   (A nota do vault dizia "18 casos ocultos" na caça: estava errada.)
3. O harness marca o resultado com uma linha `@@cb:<32 hex>:` aleatória por
   submissão; código malicioso que a imprima antes do harness ainda é risco residual.
4. Os comentários didáticos que explicavam cada caso ocultos foram apagados do bundle.
5. `packages/algorithms/src/estruturas.ts` traz implementações canônicas de
   problemas que se sobrepõem a alguns desafios; não são o gabarito, mas ajudam.
6. O Piston não mede memória (`memoriaKb: null`); o catálogo não tem Go/Rust.
7. **Não verificado:** contra um Piston real (Docker parado). Verificado por
   `dotnet test` (73 ok, 6 ignorados), Node real em 13 códigos de referência e
   pelo navegador com a API fora do ar.
