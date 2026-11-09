---
id: PR04
tipo: problema
area: problemas
status: aberto
prioridade: alta
depende_de: []
arquivos: [packages/compete/src/partida.ts, apps/api/src/CBLeague.Api/Juiz/PoliticaDeGabaritos.cs, apps/api/src/CBLeague.Api/Program.cs]
verificado: 2026-11-05
---
# PR04 — A partida aceita do cliente quantos casos passaram

**Resumo:** `Partida.submeter(passados)` recebe a contagem do cliente.

`Partida.submeter(passados)` recebe a contagem do cliente. Na demonstração é correto; num ranking é trapaça de uma linha, e o rating é a moeda do produto. **Descoberto em 2026-11-03.** Resolve: servidor autoritativo (ADR-015).

**Atualização 2026-11-05 — parcial, segue aberto.** Dois furos diferentes moram aqui:

1. **O gabarito de graça.** Fechado: `GET /desafios/{id}/solucao` e `/cacas/{id}/correto` respondem **403** por padrão; só abrem com `GabaritosAbertos: true`, que só o `appsettings.Development.json` liga (o piloto automático da demonstração digita a referência). Chave ausente ou torta = fechado. Verificado ao vivo: Production 403, Development 200 para id real e 404 para id inexistente; 5 testes novos. A regra definitiva (só depois do fim, só para quem jogou) precisa da sessão de partida no servidor.
2. **A contagem do cliente. Não resolvido.** O navegador guarda o motor, então qualquer assinatura ou veredito conferido no cliente se contorna. Só uma partida mantida pelo servidor fecha isso — ADR-015, que espera o Bruno ([[W3-aguardando-o-bruno|W3]]).

**Achado no caminho:** `CatalogoDeFuncoes` tinha dois construtores públicos e o contêiner escolhia o de listas, injetando listas vazias; a API real subia com os dois catálogos vazios e todo id dava 404 (inclusive a submissão de [[PR01-juiz-desligado|PR01]]). Os testes não pegavam porque usam `new`. Corrigido (construtor de listas privado) com teste que resolve pelo contêiner.

**Atualização 2026-11-09 — o demo agora usa a partida do servidor.** Com `VITE_SERVIDOR_URL`, o duelo do demo roda em `apps/servidor`: o cliente manda só o código, a contagem vem do juiz e o relógio é do servidor ([[C11-arena-do-duelo|C11]]). Segue aberto porque o modo local continua sendo o padrão sem a variável, o servidor ainda não tem conta (rating não muda) e nada foi testado contra o juiz real.

## Relacionados
- [[C10-competicao-real|C10]]
- [[AR-arquitetura-alvo|AR]]
- [[ADR-indice-das-adrs|ADR]]
