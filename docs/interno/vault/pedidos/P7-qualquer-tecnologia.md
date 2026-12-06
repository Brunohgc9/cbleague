---
id: P7
tipo: pedido
area: plataforma
status: parcial
prioridade: baixa
depende_de: []
arquivos: [packages/core, emitters]
verificado: 2026-11-03
---
# P7 — Evoluir para Docker, SQL, .NET

**Resumo:** PARCIAL. A arquitetura já permite: o trace é o contrato e o motor não sabe de linguagem.

## O que foi pedido
Estender a plataforma para qualquer tecnologia.

## Estado real
A arquitetura já permite: o trace é o contrato e o motor não sabe de linguagem. Faltam emissores. SQL é o caminho mais curto: um plano de execução de query é um DAG.

## Relacionados
- [[A3-c-cpp-csharp|A3]]
- [[T1-trace-como-contrato|T1]]
