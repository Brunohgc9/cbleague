# ADR-004 — SignalR com servidor autoritativo

**Status:** aceita · **Data:** 2026-08-18

## Contexto
Partidas em tempo real com cronômetro, placar, submissões e (mais tarde) torres e ataques. O produto será alvo de tentativa de manipulação — o Diego do PRD é ao mesmo tempo o usuário mais valioso e o principal vetor de cheating.

## Decisão
Servidor autoritativo: o cliente envia intenções, o servidor valida e aplica, e devolve snapshots (10 Hz) mais eventos discretos imediatos. O cronômetro é do servidor; o cliente apenas interpola.

Transporte: SignalR sobre WebSocket, com Redis backplane quando houver mais de uma instância. Cada partida é uma entidade com estado próprio e afinidade a uma instância.

Todo tempo real passa por uma interface própria `IMatchTransport`, no front e no back.

## Alternativas consideradas
- **Cliente autoritativo com validação posterior.** Mais simples e indefensável: convida ao cheating e destrói a confiança no ranking.
- **socket.io.** Não casa com o backend .NET.
- **Durable Objects / PartyKit.** Conceitualmente o modelo mais correto para "sala com estado", mas fora do ecossistema escolhido. A interface `IMatchTransport` e a afinidade por partida mantêm essa porta aberta.

## Consequências
+ Manipular o relógio ou o estado local do cliente não altera o resultado — e isso é testado.
+ Trocar o transporte custa uma implementação, não uma reescrita.
− Mais tráfego e mais lógica no servidor. Aceitável na escala alvo (100 partidas por instância).

## Regra derivada
Nenhum componente de UI importa `@microsoft/signalr`. Se importar, a PR é rejeitada.
