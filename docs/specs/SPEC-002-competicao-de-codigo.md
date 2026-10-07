# SPEC-002 — Competição só de código

**Estado:** proposta, aguardando aprovação · **Depende de:** SPEC-001, ADR-005, ADR-006, ADR-010 · **Data:** 2026-10-06

---

## 1. O problema

Três coisas, e a terceira é a que importa.

**Primeira:** a competição mede a coisa errada. Existem **19 problemas de
múltipla escolha** em `packages/compete/src/problemas.ts` e uma frente chamada
"decisão rápida". Múltipla escolha mede **reconhecimento**, não competência.
Você já disse que quer só código.

**Segunda:** os tempos não fecham. `Duelo rápido` dura 300 s e `Trick Towers`
480 s, e nos dois a pessoa resolve **um** problema de código. Suas palavras:
*"oito minutos, dá pra você resolver um código só"*.

**Terceira, e é o diagnóstico:** suas palavras de novo — *"não está tendo
competição real"*. E a leitura fácil — encurtar a partida — está errada:

> **O problema não é a duração. É que não acontece nada durante ela.**

Hoje uma partida de oito minutos tem **um** evento de pontuação: a submissão
final. Oito minutos com um evento não é partida, é prova com plateia. A pessoa
escreve em silêncio, submete, e descobre o resultado quando acabou.

### A correção, em uma frase

**O placar passa a pontuar por caso de teste.** Um problema com dez casos vira
dez eventos de placar em vez de um. O adversário vê subir. A duração não muda.

---

## 2. Como saberei que funcionou

- [ ] Nenhum modo de competição apresenta pergunta de múltipla escolha
      → `grep -rn "pergunta:" packages/compete/src` não retorna nada
- [ ] Numa partida de duelo, o placar muda **pelo menos 3 vezes** antes de
      qualquer submissão final → teste da máquina de partida com relógio falso
- [ ] Passar o caso 3 de 10 soma ponto na hora, sem submeter
      → teste da máquina de partida
- [ ] Quebrar um caso que já passava **não tira** ponto
      → teste: o placar é monotônico
- [ ] Caso oculto pontua sem revelar entrada nem esperado
      → teste: o estado enviado ao cliente não contém `entrada` de caso oculto
- [ ] Quem passa todos os casos **encerra a partida na hora**, sem esperar o
      relógio → teste da máquina de partida
- [ ] O bot produz progresso **parcial** ao longo do tempo, não um salto no fim
      → teste com semente fixa: o placar do bot tem ≥ 3 degraus
- [ ] A mesma semente produz a mesma partida → teste de determinismo
- [ ] O código do adversário **nunca** chega ao cliente
      → o teste automatizado que o `CLAUDE.md` já exige continua verde
- [ ] A classe de estrutura do adversário aparece quando há evidência, e some
      quando não há → teste de componente com os dois casos
- [ ] Trick Towers derruba bloco por **caso de teste passado**
      → teste da máquina de partida
- [ ] `npm test`, `npm run typecheck` verdes; rota principal ≤ 250 KB gzip

---

## 3. O que está fora

- **Multiplayer em rede de verdade.** O adversário continua sendo bot. A
  máquina de partida já é determinística por semente; trocar bot por pessoa é
  outra spec, e exige servidor de estado que não existe.
- **Duelo de otimização.** Depende da medição empírica de Big O (ADR-006), que
  **ainda não existe no código**. Vira SPEC-004, com a medição como pré-requisito.
- **Maratona de 8 pessoas.** Fica como está até o duelo provar o formato novo.
  Oito jogadores multiplicam o problema de placar, não resolvem.
- **NFT e títulos.** SPEC-005.

---

## 4. Decisões

| Decisão | Contra | Por quê |
|---|---|---|
| Placar = **casos passando na melhor submissão até agora** | placar = casos passando agora | regressão não pode punir. O P1 do contrato é explícito: errar não pune. Placar monotônico deixa a pessoa experimentar |
| Pontuação **por caso**, peso igual | peso por dificuldade do caso | peso por caso vira ajuste fino sem evidência. Igual é honesto e legível |
| Partida **acaba** quando alguém passa tudo | sempre correr o relógio inteiro | você disse que não quer a pessoa gastando tempo demais. A duração vira **teto**, não duração fixa |
| Trick Towers é uma **pele** do duelo | modo com motor próprio | mesma máquina de partida, outra apresentação: caso passado derruba bloco. Um motor, duas telas |
| Estrutura do adversário **sim**, código **não** | não mostrar nada do adversário | classificação não é código. `"ele construiu um hash map"` é informação de jogo; o código dele é proibido pelo contrato |
| Progresso do bot é **parcial e determinístico** | bot submete uma vez no fim | se o bot salta, o placar volta a ter um evento só e o problema não foi resolvido |
| Cortar os 19 quizzes, não desativar | esconder atrás de flag | código morto atrás de flag volta. O contrato proíbe scaffolding "para depois" |

---

## 5. O contrato

### Os modos, depois

```ts
export type Modo = 'duelo' | 'torres';   // 'rapida' e 'maratona' saem

export const MODOS = {
  duelo: {
    nome: 'Duelo',
    resumo: 'O mesmo problema para os dois. Cada caso que passa é ponto.',
    duracaoMaxima: 600,        // teto, não duração
    jogadores: 2,
  },
  torres: {
    nome: 'Trick Towers',
    resumo: 'Cada caso que passa derruba um bloco da torre do adversário.',
    duracaoMaxima: 600,
    jogadores: 2,
    blocos: 14,
  },
};
```

### O estado da partida, visível ao cliente

```ts
interface EstadoDoCompetidor {
  readonly perfil: PerfilDeJogador;
  /** Casos passando na melhor submissão até agora. Monotônico. */
  readonly casosPassados: number;
  readonly totalDeCasos: number;
  /** Quantas vezes submeteu. Aparece como pressão, não como punição. */
  readonly tentativas: number;
  /**
   * O que a inferência diz da solução dele — **nunca** o código.
   * `null` quando não há evidência, ou quando a linguagem não tem emissor.
   */
  readonly estrutura: { readonly classe: Classe; readonly confianca: number } | null;
  /** Só no modo torres. */
  readonly blocosDePe?: number;
}
```

**O que este tipo não tem, e é de propósito:** nenhum campo com o código do
adversário, e nenhum campo com a entrada ou o esperado de caso oculto. O teste
automatizado que o `CLAUDE.md` exige verifica isso.

### Os eventos da partida

A máquina já emite eventos para o registro da tela. Entram dois:

```ts
| { tipo: 'caso-passou'; quem: string; indice: number; total: number; em: number }
| { tipo: 'bloco-caiu'; quem: string; restantes: number; em: number }
```

`caso-passou` é o evento que faz o placar se mexer. É ele que resolve o
problema desta spec, e é por isso que ele é de primeira classe e não um
detalhe do resultado.

### Fim de partida

```ts
type FimDePartida =
  | { tipo: 'resolvido'; vencedor: string; em: number }      // passou todos os casos
  | { tipo: 'tempo'; placar: readonly EstadoDoCompetidor[] } // teto estourou
  | { tipo: 'torre'; vencedor: string; em: number }          // só no modo torres
  | { tipo: 'desistencia'; quem: string };
```

---

## 6. Riscos

**1. O placar por caso exige rodar os testes a cada tentativa.**
Em JavaScript isso roda no Worker e é barato. Nas outras cinco, cada tentativa é
uma chamada ao juiz, e o juiz tem teto de 5 s por caso. Numa partida de 10
minutos com submissões frequentes, isso vira fila.
**Mitigação:** intervalo mínimo entre submissões (proposta: 5 s), anunciado na
tela como parte do jogo — não como erro. É a mesma restrição que juiz de
maratona de programação tem, e ela é entendida.

**2. A estrutura do adversário só aparece para algumas linguagens.**
A inferência precisa de JavaScript instrumentado ou de trace com emissor (hoje
C# e C). Se o adversário escreve em Python, não há o que mostrar.
**Mitigação:** o painel mostra o progresso de casos sempre, e a estrutura
quando existe. Degradar é o comportamento normal, não exceção — e a tela diz
por quê, com calma.

**3. Cortar os 19 quizzes pode deixar a maratona vazia.**
A maratona hoje se sustenta em quiz.
**Mitigação:** a maratona sai do ar nesta spec (§3). Ela volta quando houver
desafios suficientes — a biblioteca 8 → 40 é pré-requisito dela, não desta.

**4. Partida que acaba em 40 segundos.**
Se o problema é fácil demais, "primeiro a passar tudo" encerra rápido e a
partida vira nada.
**Mitigação:** o pareamento escolhe problema por rating (o Glicko-2 já existe) e
o modo duelo só aceita problema com ≥ 6 casos. Problema com 3 casos não dá
partida, dá sorteio.

---

## 7. O que só apareceu rodando

*(preencher na mesma PR da implementação)*

---

## Ordem de implementação

Três fatias, cada uma funcionando ponta a ponta:

| Fatia | O que entrega | Por que nesta ordem |
|---|---|---|
| **A** | Cortar quiz e "decisão rápida"; o duelo passa a pontuar por caso; bot com progresso parcial | é o coração. Se o placar não se mexe, nada mais importa |
| **B** | Trick Towers como pele do duelo: caso passado derruba bloco | reaproveita A inteira; é tela, não motor |
| **C** | Estrutura do adversário ao lado da sua | depende de A, e é o que ninguém copia |

A fatia **A** sozinha já responde às suas três queixas. **B** e **C** são o que
fazem a competição ser nossa e não de qualquer um.

---

## O que eu preciso de você

Quatro decisões que são suas, não minhas:

1. **Maratona sai do ar** até a biblioteca crescer — concorda?
2. **Intervalo mínimo entre submissões: 5 s.** Serve, ou prefere outro número?
3. **Quantos casos o duelo exige.** Eu propus 6 e fui medir antes de te
   entregar. O número muda a resposta:

   | Desafio | Casos |
   |---|---|
   | Parênteses balanceados | 7 |
   | Maior substring sem repetir | 6 |
   | Troco mínimo · Melhor lucro · Duas somas | 5 |
   | Número de ilhas · Agrupar anagramas | 4 |

   São **7 desafios**, não 8 — um a menos do que eu vinha dizendo. Com a régua
   em 6, sobram **dois** problemas para o duelo inteiro, e a partida fica
   repetitiva na segunda rodada. Com a régua em **5**, sobram **cinco**.

   Três saídas, e a escolha é sua:
   - **régua em 5** — começa hoje, com cinco problemas;
   - **régua em 6 e escrever casos** — dois ou três casos a mais nos cinco que
     faltam; é trabalho pequeno e deixa o placar com mais degraus;
   - **régua em 6 e esperar** a biblioteca 8 → 40.

   **Minha recomendação: a segunda.** Escrever casos é barato, o arnês já valida
   cada um, e placar com sete degraus se mexe mais que placar com cinco — que é
   o ponto desta spec inteira.
4. **Duração máxima 600 s** nos dois modos. Você falou que 480 era demais para
   um problema — com placar por caso eu acho que 600 passa rápido, mas é seu
   chamado.
