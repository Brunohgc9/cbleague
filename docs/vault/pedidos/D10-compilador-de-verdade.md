---
id: D10
tipo: pedido
area: desafios
status: parcial
prioridade: alta
depende_de: []
arquivos: [apps/api, infra/docker-compose.yml, apps/demo/src/desafios/juiz.ts, docs/specs/SPEC-001-juiz-multilinguagem.md]
verificado: 2026-11-03
---
# D10 — Compilador de verdade: C#, C, C++, Java, Python, JS

**Resumo:** PARCIAL. O backend está pronto: `apps/api` (.NET 9, 1.010 linhas, 41 testes) + Piston em Docker.

## O que foi pedido
Compilar e executar de verdade nas seis linguagens.

## Estado real
O backend está pronto: `apps/api` (.NET 9, 1.010 linhas, 41 testes) + Piston em Docker. **Nenhuma tela o chama.** Só JavaScript executa; nas outras a tela avisa que o juiz não está ligado e desliga rodar/submeter.

## Relacionados
- [[PR01-juiz-desligado|PR01]]
- [[ADR-indice-das-adrs|ADR]]
- [[AR-arquitetura-alvo|AR]]
