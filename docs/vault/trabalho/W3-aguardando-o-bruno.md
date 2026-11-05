---
id: W3
tipo: trabalho
area: trabalho
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/arquitetura/ARQUITETURA.md, docs/adr/ADR-015-servidor-autoritativo-e-juiz-isolado.md, docs/adr/ADR-016-linguagem-do-nucleo-do-servidor.md, docs/adr/ADR-017-sem-p2p.md]
verificado: 2026-11-03
---
# W3 — O que está parado esperando o Bruno, e o próximo passo

**Resumo:** nove decisões ou ações que só o Bruno resolve, e a ordem em que eu seguiria depois delas.

Traga cada uma **com a recomendação**, não em branco.

## Decisões de arquitetura (propostas em `docs/arquitetura/`)

1. **Linguagem do núcleo do servidor** — TypeScript (recomendado: o motor, o Glicko-2 e os testes já existem e precisam rodar no servidor) ou C# (viável, ~1,6–2× o esforço, com teste golden-master obrigatório). É a única que contradiz uma decisão antiga ([[DC2-backend-aspnet-core|DC2]]). Disclosure: aprender .NET é um objetivo legítimo dele, e é critério de carreira, não de arquitetura. **ADR-016.**
2. **Aprovar o servidor autoritativo** ([[PR04-partida-confia-no-cliente|PR04]], [[PR03-bundle-vaza-gabaritos|PR03]]). **ADR-015.**
3. **Aprovar "sem P2P".** **ADR-017.**
4. **Rating por modo ou único?** Muda uma coluna; muda o que "ser Diamante" significa.
5. **Visitante persistente ou não?**
6. **Quem paga o servidor** — o P2P era uma resposta a isso, e a pergunta continua de pé. Licença institucional, patrocínio, cosmético conquistado.
7. **Orçamento mensal** da fase 1 (faixa estimada: US$ 40–110; não cotada).
8. **Política de menores e LGPD** — o público é universitário, mas a base legal precisa existir antes de abrir.

## Ações só dele

9. `npx vercel login` — destrava o deploy ([[PR02-deploy-parado|PR02]]).
10. Decidir onde mora o `CLAUDE.md` ([[PR12-contrato-fora-do-repo|PR12]]).

## Já feito e que ele pode reverter

- O tema `day` ficou mais denso (tons de destaque escurecidos para 4,5:1) — [[R02-contraste-quatro-temas|R02]]. Um bloco de `packages/tokens/cbleague.css`; o git desfaz.

## Próximo passo recomendado (Fase 0 da arquitetura)

1. ~~Tirar a metade privada do bundle~~ ([[PR03-bundle-vaza-gabaritos|PR03]]) — feito em 2026-11-05 (ADR-018); os endpoints de gabarito agora respondem 403 por padrão e abrem só em Development (PR04, parcial; a regra de partida espera o ADR-015).
2. **Ligar o juiz à tela de desafios** ([[PR01-juiz-desligado|PR01]]) — ligado no código; falta validar com um Piston real.
3. ~~Religar os eventos aleatórios~~ ([[PR06-eventos-desligados|PR06]]) — feito em 2026-11-05; falta o nevoeiro ter efeito visível em Trick Towers ([[C2-eventos-aleatorios|C2]]).
4. Instalar medição de cobertura, antes de o rating ir para o servidor ([[PR08-cobertura-nunca-medida|PR08]]).

Critério de saída da Fase 0: `grep` por casos ocultos e soluções no `dist/` retorna vazio; as 6 linguagens executam e julgam na tela.

## Relacionados
- [[AR-arquitetura-alvo|AR]]
- [[W1-como-o-bruno-trabalha|W1]]
