---
id: AR
tipo: decisao
area: decisoes
status: proposta
prioridade: alta
depende_de: []
arquivos: [docs/arquitetura/ARQUITETURA.md]
verificado: 2026-11-03
---
# AR — Arquitetura-alvo (proposta)

**Resumo:** Monólito modular + servidor autoritativo + juiz em domínio isolado.

Monólito modular + servidor autoritativo + juiz em domínio isolado. Postgres (verdade), Redis (efêmero), object storage (blobs). WebSocket. OIDC de terceiro. Sem Kafka, sem Kubernetes, sem P2P. **Aguarda decisão** sobre a linguagem do núcleo. Fases 0–3 com critério de saída.

## Relacionados
- [[PR01-juiz-desligado|PR01]]
- [[PR03-bundle-vaza-gabaritos|PR03]]
- [[PR04-partida-confia-no-cliente|PR04]]
- [[PR11-conta-em-localstorage|PR11]]
- [[ADR-indice-das-adrs|ADR]]
