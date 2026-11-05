# Tempo real

**Requisitos:** RT-01 … RT-13 · **ADR:** 004

## 1. Modelo: servidor autoritativo

O servidor é a única fonte de verdade. O cliente é uma projeção otimista com reconciliação.

```
   Cliente                        Servidor (Match Orchestrator)
      │                                    │
      │──── intent (submit, ação) ────────▶│
      │                                    │  valida · aplica · avança o tick
      │◀─── snapshot autoritativo ─────────│  10 Hz de estado
      │◀─── evento discreto ───────────────│  imediato (submissão, ataque, evento)
      │  reconcilia estado local           │
```

**Nenhum estado de partida é decidido pelo cliente.** Existe teste que roda com um cliente adulterado e verifica que o resultado não muda.

## 2. Cronômetro

O tempo é do servidor, sempre (RT-02). O cliente **interpola** entre snapshots para a animação ficar suave. Alterar o relógio do sistema operacional não altera nada — e isso é testado.

## 3. Canal

- **SignalR sobre WebSocket**, com fallback automático.
- **Redis backplane** quando houver mais de uma instância. Atenção: o backplane resolve **fan-out**, não consistência de estado. O estado de cada partida vive num **único** orquestrador.
- **Afinidade:** uma partida = uma entidade com estado próprio, presa a uma instância. Isso mantém aberta a porta para migrar a um modelo de ator (Orleans, Durable Objects) sem reescrever o produto.

## 4. A interface que protege o investimento

Todo tempo real passa por `IMatchTransport`, no front e no back. Trocar SignalR por outra coisa deve custar **uma implementação**, não uma reescrita (RT-08, FE-08).

```ts
export interface IMatchTransport {
  connect(matchId: string, token: string): Promise<void>;
  send(intent: MatchIntent): void;
  onSnapshot(cb: (s: MatchSnapshot) => void): Unsubscribe;
  onEvent(cb: (e: MatchEvent) => void): Unsubscribe;
  onConnectionState(cb: (s: ConnectionState) => void): Unsubscribe;
  disconnect(): void;
}
```

Nenhum componente de UI importa `@microsoft/signalr`. Nenhum. Se importar, a PR é rejeitada.

## 5. Anti-vazamento (RT-04 / SEC-15)

O snapshot enviado a um jogador **nunca** contém o código do adversário. A filtragem é feita no servidor, por destinatário.

Existe um **teste automatizado obrigatório** que inspeciona todo payload emitido durante uma partida e falha se encontrar o código-fonte do oponente. Esse teste não pode ser desativado.

O que o adversário vê: testes passados, número de tentativas, tempo, status de presença. Nunca o código.

## 6. Reconexão (RT-06)

- Buffer de eventos por jogador, janela de **60 segundos**.
- Ao reconectar dentro da janela: o cliente recebe o snapshot completo **mais** os eventos perdidos, e recupera código, cronômetro, placar e histórico.
- Acima de 60s: derrota por abandono, com o adversário informado.
- **O cronômetro do servidor continua correndo durante a queda** — e essa regra é declarada ao jogador **antes** da partida, não descoberta depois.

## 7. Reconciliação sem teletransporte

Quando o estado local diverge do autoritativo, a correção é **interpolada**, nunca um salto visual brusco (RT-08). Um bloco que "pula" na tela destrói a sensação de que o jogo é justo, mesmo quando ele é.

## 8. Alvos

| Métrica | Alvo |
|---|---|
| Latência de evento (p95) | ≤ 150 ms |
| Jogabilidade sob 200ms de RTT e 2% de perda | justa e utilizável |
| Reconexão bem-sucedida | ≥ 98% |
| Partidas simultâneas por instância | 100 (200 jogadores) |
| Divergência visual da torre (Trick Towers) | ≤ 1 bloco |

Testes com **injeção de latência e perda de pacote** fazem parte da suíte, não são exercício manual.

## 9. Rate limit no canal (RT-12)

Limite de mensagens por conexão por segundo. Excesso derruba a conexão **com motivo declarado** — nunca em silêncio.

## 10. Registro de partida (RT-13)

Toda partida gera log completo e reproduzível: submissões, eventos, sementes, decisões de pontuação. É o que permite auditar uma reclamação de injustiça e o que permite o modo espectador e o replay.
