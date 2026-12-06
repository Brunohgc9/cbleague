---
id: PR06
tipo: problema
area: problemas
status: resolvido
prioridade: media
depende_de: []
arquivos: [packages/compete/src/eventos.ts, packages/compete/src/partida.ts, packages/compete/test/eventos-na-partida.test.ts, apps/demo/src/competicao/pecas.tsx, apps/demo/src/competicao/TelaDePartida.tsx]
verificado: 2026-11-05
---
# PR06 — Eventos aleatórios desligados do motor novo

**Resumo:** RESOLVIDO em 2026-11-05. A `Partida` agora sorteia, anuncia, aplica e encerra os eventos do catálogo; a regra dos 20 s finais é imposta por código.

O catálogo sobreviveu à reescrita, mas `partida.ts` não sorteava evento e a regra "nunca nos 20 s finais" existia só escrita.

## Como ficou (decisões minhas, não do Bruno — reverter é barato)

- **Fluxo:** sorteia → anuncia → aviso de 5 s (`AVISO_DO_EVENTO`) → começa → acaba. Um evento por vez.
- **Fluxo de sorte separado:** `criarSorte(semente ^ 0x9e3779b9)`. Os cronogramas dos bots não mudam; partida com a mesma semente é igual com ou sem eventos até o primeiro anúncio.
- **20 s finais** (`SEM_EVENTO_NO_FIM`): só sai evento se `segundo + 5 + duração <= duração da partida − 20`. Senão, nenhum mais naquela partida.
- **Caça ao bug:** sem eventos.
- **Alvos:** escudo, congelamento e nevoeiro ajudam/afetam **quem está atrás** (empate vai para quem joga); caça ao líder pega o líder; dano dobrado e terremoto valem para todos.
- **Efeitos no motor:** escudo absorve o próximo ataque ao alvo; dano dobrado e caça ao líder derrubam 2 blocos; terremoto tira 1 bloco de cada torre com piso de 1 (não empata a partida); congelamento empurra o cronograma dos bots que não são o alvo e trava a submissão de quem joga, se não for o alvo.
- **Repetição:** o catálogo permite repetir um evento (peso 1 contra 3); o teto de impacto é que limita.

## Verificado

- 13 testes novos em `packages/compete/test/eventos-na-partida.test.ts` (determinismo, orçamento, 20 s finais, ordem anúncio→início→fim, cada efeito, sem eventos na caça). Suíte inteira: 627 testes, typecheck limpo.
- Navegador, a 8×: faixa de aviso com contagem (5 s), faixa ativa, e o registro "a caminho → começou → acabou" nos segundos esperados; 360 px sem rolagem horizontal. Bundle principal 175,37 kB gzip.

## Lacuna conhecida

O **nevoeiro** esconde o placar só no duelo (cartões). Em Trick Towers não há cartão de pontos, então o evento tem efeito no motor mas **não tem efeito visível**. Falta decidir o que "esconder" significa para uma torre (ocultar a contagem de blocos do adversário?). Está na lista do próximo passo.

## Relacionados
- [[C2-eventos-aleatorios|C2]]
