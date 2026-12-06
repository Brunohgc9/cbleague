---
id: PR13
tipo: problema
area: problemas
status: aberto
prioridade: media
depende_de: []
arquivos: [packages/core/src/protocol.ts]
verificado: 2026-11-05
---
# PR13 — Dois vocabulários de trace e nenhum schema gerador

**Resumo:** o trilho usa 21 verbos em português; o legado usa 18 em inglês, gerados de JSON Schema. A regra da origem (`packages/schema` gera os tipos TS e C#) não existe aqui.

Consequência: o juiz em C# e o motor em TS não compartilham tipo algum; o dia em que o servidor validar um trace, haverá terceiro vocabulário à mão. Decisão a tomar antes da Fase 1 da arquitetura: criar `packages/schema` a partir do `protocol.ts` atual (o do trilho vence, é o que roda) e gerar C#.

## Relacionados
- [[T1-trace-como-contrato|T1]] · [[OR-origem-e-divergencias|OR]] · [[AS-arquitetura-como-construida|AS]]
