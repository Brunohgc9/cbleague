---
id: P6
tipo: pedido
area: plataforma
status: falta
prioridade: media
depende_de: []
arquivos: [packages/compete/src/ia.ts]
verificado: 2026-11-03
---
# P6 — Gemini nomeando algoritmo/estrutura, só para exibir

**Resumo:** FALTA. ADR-014 planejada: backend, lendo `GEMINI_API_KEY` do ambiente, rotulada como opinião, determinístico vence.

## O que foi pedido
Usar o Gemini para identificar algoritmo e recursão em tempo real, **só para exibir**, não para corrigir.

## Estado real
ADR-014 planejada: backend, lendo `GEMINI_API_KEY` do ambiente, rotulada como opinião, determinístico vence. **Nunca usar chave colada em chat.**

## Relacionados
- [[D12-inferir-qual-algoritmo|D12]]
- [[S1-ia-so-para-exibir|S1]]
- [[AR-arquitetura-alvo|AR]]
