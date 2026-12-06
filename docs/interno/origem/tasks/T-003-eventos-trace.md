# T-003 — Vocabulário de eventos e tipos

**Fase:** F2 · **Requisitos:** VIS-01, VIS-02, VIS-08 · **ADR:** 001, 002

## Objetivo
Fixar o contrato que todo o resto do sistema vai consumir. Esta é a decisão mais difícil de reverter depois.

## Fazer
1. `packages/schema`: o vocabulário de eventos em **JSON Schema** como fonte da verdade.
2. Geração de tipos TypeScript a partir do schema, rodando no CI. (A geração para C# entra na F5, mas o schema já nasce preparado.)
3. `packages/core/src/trace/events.ts` — os tipos gerados, mais os type guards.
4. Serialização e desserialização de trace, com teste de ida e volta sem perda.
5. Implementar **exatamente** os verbos de `visualizer-architecture.md` §3. Nem mais, nem menos.

## Atenção especial
- `fault` é um evento normal do trace, **não** um mecanismo de exceção. Um trace que termina em `fault` é válido e renderizável. Se você implementar isso como `throw`, a tarefa está errada.
- `Id` é um tipo *branded*, não `string` cru.
- Nenhum evento carrega posição, cor ou qualquer coisa visual. Eventos são **semânticos**. Se um evento tiver um `x` ou um `color`, a camada errada está tomando a decisão.

## Não fazer
- Não adicione verbos "que vão ser úteis depois". Adicionar um verbo exige ADR.
- Não implemente o gravador ainda (é a T-004).

## Critérios de aceitação
- [ ] Os 18 verbos do documento existem, com os campos exatos
- [ ] Tipos gerados a partir do schema, não escritos à mão
- [ ] `serialize(deserialize(t)) === t` para um trace de exemplo com todos os tipos de evento
- [ ] Nenhum campo visual em nenhum evento
- [ ] Teste de tipo que garante exaustividade do `switch` sobre `TraceEvent`
