---
id: P1
tipo: pedido
area: plataforma
status: parcial
prioridade: baixa
depende_de: []
arquivos: [apps/demo/src/conta/armazenamento.ts]
verificado: 2026-11-03
---
# P1 — Contador de acessos

**Resumo:** PARCIAL. Funciona, mas depende de um serviço público de terceiros (`abacus.jasoncameron.dev`) fora do nosso controle, e a chave está no bundle: qualquer pessoa pode inflar o número com um `curl`.

## O que foi pedido
Contador de acessos ao site.

## Estado real
Funciona, mas depende de um serviço público de terceiros (`abacus.jasoncameron.dev`) fora do nosso controle, e a chave está no bundle: qualquer pessoa pode inflar o número com um `curl`.

## Relacionados
- [[PR10-contador-de-terceiros|PR10]]
