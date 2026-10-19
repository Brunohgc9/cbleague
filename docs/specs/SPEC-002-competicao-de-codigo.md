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

---

## 1.b A pesquisa, e o que ela mudou nesta spec

Duas buscas, e as duas mexeram no desenho.

### O produto só tem o degrau de cima

**Lopez et al. (2008)** e a linha de trabalho que se seguiu (Venables, Tan &
Lister; Philpott, Robbins & Whalley; Sheard et al.) mediram uma hierarquia de
habilidades em quem está aprendendo a programar:

> **rastrear → explicar → escrever**

E o número que importa: **rastrear código iterativo e explicar o que um trecho
faz respondem por 46% da variação na capacidade de escrever código.** Quem
rastreia com menos de 50% de acerto normalmente **não consegue** explicar o
mesmo código — rastrear está abaixo de explicar, que está abaixo de escrever.

Agora olhe o CBLeague:

| Degrau | Onde está no produto |
|---|---|
| **rastrear** | a área "aprender" mostra o rastro **pronto**; a pessoa assiste |
| **explicar** | não existe |
| **escrever** | desafios e competição — **é só isso que o produto cobra** |

**O produto cobra o degrau de cima e não exercita os dois de baixo.** A sua
sugestão — *"analisar código que já vem e achar o problema sem compilar"* — é
exatamente o degrau que falta, e é o que mais prediz o de cima.

Isso é a mesma conclusão da taxonomia de Naps por outro caminho: lá o buraco era
"responder" e "mudar"; aqui é "rastrear" e "explicar". Duas literaturas
independentes apontando o mesmo vão.

### Competição funciona, e falha de um jeito previsível

A revisão sobre aprendizado por competição em computação é positiva —
motivação, aprofundamento, resolução de problema — com **uma ressalva específica
e dura**:

> *"a incapacidade de obter bons resultados costuma enfraquecer a motivação de
> participar na edição seguinte"*

Ou seja: **quem tira zero não volta.** E o formato de hoje produz zero com
facilidade — um evento de pontuação, tudo ou nada.

Isso deixou de ser só uma escolha de ritmo e virou requisito: **o placar por
caso garante que quase ninguém termina em zero.** Passar 3 de 10 é um resultado,
e um resultado traz a pessoa de volta. É o mesmo princípio do P1 do contrato —
errar não pune — aplicado ao placar.

A outra recomendação da literatura: o desenho tem que empurrar para o
**resultado de aprendizado**, não só para ganhar. É o que o modo novo abaixo faz
— ele só tem como ser vencido lendo código.

---

## 1.c O modo novo: Caça ao bug

**O código já vem escrito, com um defeito. Ganha quem achar primeiro — e não dá
para compilar.**

É o degrau "rastrear + explicar" virando partida.

### Como funciona

1. Os dois recebem **o mesmo código**, com **um** defeito plantado, e os casos
   de teste **com o resultado esperado** — mas o botão de rodar está **desligado**.
2. A pessoa aponta: **a linha** do defeito, e **qual** dos casos ele quebra.
3. Acertar a linha vale ponto. Acertar a linha **e** o caso vale mais.
4. Chute custa: cada palpite errado tem espera crescente — 10 s, 20 s, 40 s.
   Sem isso, clicar em todas as linhas ganha a partida, e aí o modo mede
   velocidade de clique em vez de leitura.
5. Opcional, e é o que fecha o degrau "explicar": depois de apontar, a pessoa
   escolhe **por que** quebra, entre quatro causas. O desenho é a predição do
   P1, no mesmo formato que o produto já usa.

### Por que ele é o modo mais barato de construir

Não precisa de juiz, não precisa de execução, não precisa de rede. O defeito e a
resposta são **dados**, não resultado de rodar nada. É o único modo desta spec
que funciona offline e nas seis linguagens no mesmo dia — porque ninguém compila.

E ele reaproveita coisa que já existe: o visualizador pode mostrar o rastro da
execução **correta** depois que a partida acaba, e aí a pessoa vê onde o seu
palpite estava.

### O dado novo

```ts
interface DesafioDeCaca {
  readonly id: string;
  readonly linguagem: IdDeLinguagem;
  readonly codigo: string;
  /** Linha onde mora o defeito, 1-indexada. */
  readonly linhaDoDefeito: number;
  /** Quais casos ele quebra. Mais de um é permitido e é mais difícil. */
  readonly casosQuebrados: readonly number[];
  readonly casos: readonly CasoDeTeste[];
  /** Quatro causas; uma certa. É o degrau "explicar". */
  readonly causas: readonly string[];
  readonly causaCerta: number;
  /** O mesmo código sem o defeito — vira o rastro mostrado no fim. */
  readonly correto: string;
}
```

**Como nasce um desafio de caça, sem trabalho manual:** pegue um desafio que já
existe, plante um defeito na solução de referência, e o arnês que já roda prova
duas coisas de graça — que o código com defeito **falha** nos casos declarados,
e que o `correto` **passa** em todos. Desafio de caça inválido não entra na
build.

---

## 2. Como saberei que funcionou

- [x] Nenhum modo de competição apresenta pergunta de múltipla escolha
      → `grep -rn "opcoes\|resposta:" packages/compete/src apps/demo/src/competicao`
      não acha estrutura de alternativa nenhuma
      · *(a régua original era `grep "pergunta:"`, e ela dava falso-positivo no
      parâmetro de `explicarErro` — que a fatia C vai usar justamente para
      explicar a causa errada na caça ao bug)*
- [x] Numa partida de duelo, o placar muda **pelo menos 3 vezes** antes de
      qualquer submissão final → teste da máquina de partida com relógio falso
- [x] Passar o caso 3 de 10 soma ponto na hora, sem submeter
      → teste da máquina de partida
- [x] Quebrar um caso que já passava **não tira** ponto
      → teste: o placar é monotônico
- [x] Caso oculto pontua sem revelar entrada nem esperado
      → teste: o estado enviado ao cliente não contém `entrada` de caso oculto
- [x] Quem passa todos os casos **encerra a partida na hora**, sem esperar o
      relógio → teste da máquina de partida
- [x] O bot produz progresso **parcial** ao longo do tempo, não um salto no fim
      → teste com semente fixa: o placar do bot tem ≥ 3 degraus
- [x] A mesma semente produz a mesma partida → teste de determinismo
- [x] O código do adversário **nunca** chega ao cliente
      → o teste automatizado que o `CLAUDE.md` já exige continua verde
- [x] A classe de estrutura do adversário aparece quando há evidência, e some
      quando não há → `EstruturaDoCompetidor.componente.test.tsx`, com os dois
      casos mais o de confiança baixa, que mostra sem afirmar
- [x] Trick Towers derruba bloco por **caso de teste passado**
      → teste da máquina de partida
- [x] Caça ao bug: o botão de rodar **não existe** na tela do modo
      → `PainelDeCaca.componente.test.tsx`, que monta a tela de verdade e
      varre todos os botões procurando por "rodar". A ADR-013 trouxe a
      infraestrutura; o teste que lia o fonte foi substituído, não somado.
- [x] Caça ao bug: palpite errado aumenta a espera (10 s, 20 s, 40 s)
      → teste da máquina de partida com relógio falso
- [x] Todo desafio de caça tem o defeito **comprovado**: o código quebrado falha
      **exatamente** nos casos declarados e o `correto` passa em todos
      → `packages/compete/test/caca-validos.test.ts`
- [x] Caça ao bug: a pessoa **conserta** o código, e a correção só vale com
      todos os casos passando → teste da máquina + partida jogada no navegador
- [x] `npm test`, `npm run typecheck` verdes; rota principal ≤ 250 KB gzip
      · medido: **176 KB** gzip (164,3 de JS + 11,7 de CSS). O CodeMirror
      continua em pedaço próprio, 113,7 KB, carregado sob demanda.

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
export type Modo = 'duelo' | 'torres' | 'caca';   // 'rapida' e 'maratona' saem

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
  caca: {
    nome: 'Caça ao bug',
    resumo: 'O código já vem com um defeito. Ache sem rodar.',
    duracaoMaxima: 300,
    jogadores: 2,
    // Espera depois de cada palpite errado. Sem isso o modo mede velocidade
    // de clique, nao leitura de codigo.
    esperaPorErro: [10, 20, 40],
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

*(fatias A e B — 2026-10-06)*

### 1. A fatia A não existe sem a B

Era para a torre ficar para depois. Não dá: o quiz **era** o que derrubava
bloco. Cortar o quiz sem reconstruir a torre deixaria o modo quebrado entre uma
fatia e outra, então A e B saíram juntas. A ordem da spec continua certa como
ordem de raciocínio — só não é separável como entrega.

### 2. A torre de 14 blocos não podia cair

O defeito mais caro, e só apareceu jogando: **o dano máximo que alguém consegue
dar é o número de casos do problema**. Cada caso passado tira um bloco, e os
casos acabam. Com 7 casos contra uma torre de 14, ninguém derruba ninguém — o
modo virava um duelo com desenho de tijolo em volta, e terminava sempre por
tempo.

O 14 tinha sido calibrado para o quiz, que não tinha fim. Agora a altura sai do
problema: `alturaDeTorre(casos) = max(3, ceil(casos × 0,7))`. Com 7 casos a torre
tem 5, e passar 5 de 7 derruba as outras — que é o que o Trick Towers sempre foi.

### 3. Quem acerta derruba; quem erra não cai

A regra do modo precisou ser escrita, porque "errar derruba sua torre" seria o
contrário do P1. Ficou: **o caso que você passa tira um bloco de cada
adversário**. Punir o erro faria a pessoa parar de submeter com a torre baixa —
exatamente quando ela mais precisa tentar.

### 4. Dois eventos aleatórios morreram com o quiz

"Pontuação dobrada" e "problema-relâmpago" multiplicavam **pontos**, e pontos
deixaram de existir. Dobrar "casos passados" seria inventar casos que o código
não passou. Foram cortados; sobraram seis. Há teste que falha se algum evento
voltar a prometer pontos, multiplicador ou combo.

### 5. Os eventos aleatórios não estão ligados ao motor novo

Dívida declarada: o catálogo está correto e testado, mas `partida.ts` não sorteia
evento nenhum. A regra "nunca nos 20 s finais", que o `eventos.ts` enuncia, hoje
não é imposta por código nenhum — o teste que a cobria usava o motor antigo e
caiu junto. Fatia própria.

### 6. O rating saiu do motor

`FimDePartida` não carrega rating: a partida sabe contar casos, não sabe o que é
Glicko-2. As contas foram para `resultado.ts`, com a decisão que dá trabalho
explicar — o placar do rating é o do **confronto direto** (1 / 0,5 / 0), não
`casos/total`. Passar 6 de 7 contra quem passou 7 é derrota, e o rating precisa
dizer isso, senão ele mede esforço em vez de resultado.

### 7. Terminar partida como visitante apagava o resultado

Defeito que não dava erro em lugar nenhum. `<Competicao>` é chaveada pelo id da
conta; gravar o resultado promovia o visitante a conta, a chave mudava, o React
remontava a competição — e a tela de resultado, com rating e classificação, ia
embora no mesmo quadro em que aparecia. Visitante agora não vira conta por ter
terminado uma partida.

### 8. O placar não se reordenava durante a partida

A posição só era calculada no fim. Durante o jogo a tela mostrava "1º · 0/7"
com o adversário em 1/7 — a tela contradizendo o número escrito ao lado dela.

---

*(fatia C — 2026-10-07)*

### C.1 O modo mudou de nome no meio: achar virou achar **e consertar**

A spec parava na causa. O Bruno pediu, com a implementação em curso: *"ele tem
q achar e corrigir o erro"*. Está certo, e fecha a hierarquia de Lopez — a spec
exercitava rastrear e explicar, e parava a um passo de **escrever**.

Consequência que precisou de decisão: **conferir uma correção exige
executá-la**. A regra que importa ficou de pé — não existe botão de rodar
enquanto se procura. A execução acontece uma vez só, na submissão da correção,
com a pessoa já comprometida com um diagnóstico; não serve para varrer
hipóteses, que é o que o modo existe para impedir. Correção que ainda falha
custa a mesma espera crescente de qualquer palpite errado.

Números que mudaram junto: **4 etapas** por código (era 3), **12 degraus** por
partida (era 9), duração **600 s** (era 300) — escrever custa mais que apontar,
e a duração é teto de qualquer jeito.

### C.2 O arnês reprovou quatro dos meus próprios defeitos

Escrevi seis códigos com defeito plantado. O arnês rejeitou quatro:

- **melhor lucro** com `menor = 0` quebrava **cinco dos seis** casos. Defeito
  que derruba quase tudo se acha rodando o primeiro caso, e aí a partida não
  exige leitura. Virou "esqueceu de guardar o máximo", que quebra dois.
- **duas somas** gravando no mapa antes de consultar quebrava cinco de seis,
  pelo mesmo motivo. Virou um off-by-one no laço, que quebra três.
- **ilhas** quebrava um caso a mais do que eu tinha declarado: na grade 4×4 as
  terras de (2,2) e (3,3) se tocam **pelo canto**, e a varredura de oito
  vizinhos funde as duas. Eu só tinha visto o caso explícito da diagonal.
- a régua "a linha apontada tem que diferir do `correto`" reprovava um defeito
  que **move** uma linha em vez de mudá-la. A régua estava errada, não o dado:
  passou a comparar o **mesmo índice** nas duas versões.

Nenhum desses quatro teria dado erro em lugar nenhum. Teriam dado partida em que
a resposta certa é marcada como errada.

### C.3 A caça dirige a partida, não substitui

`CacaAoBug` monta e opera uma `Partida` comum. Para o motor, acertar a linha de
um código é indistinguível de passar um caso de teste no duelo — e é por isso
que placar, rating, determinismo e registro funcionam sem o motor saber que este
modo existe. O que é só da caça (escada, ordem das perguntas, penalidade
crescente) mora na caça.

Duas coisas o motor precisou ganhar, ambas com motivo escrito: espera mínima
**configurável** (a caça passa 0, porque lá o freio é a penalidade e um acerto
tem que registrar na hora) e `penalizar(segundos)`, que é regra de partida e não
de tela.

### C.4 Teste de componente: ADR-013 aberta e aceita

A spec pede teste de componente para "o botão de rodar não existe". Entrou
primeiro um teste que lia o **fonte** das telas — zero dependência, e provava a
coisa errada: o que foi escrito, não o que aparece.

O Bruno autorizou a dependência. A [ADR-013](../adr/ADR-013-teste-de-componente.md)
trouxe `@testing-library/react`, `user-event` e `happy-dom`, e o teste de fonte
foi **substituído** — duas provas da mesma regra divergem com o tempo, e a mais
fraca é a que sobrevive por inércia.

O teste de verdade achou **dois defeitos** que o de fonte não via:

- durante a espera por palpite errado, as linhas deixavam de ser botões e
  viravam texto. Quem navega por teclado perdia o foco, e o estado "descartada"
  sumia justamente quando é a informação mais útil da tela. Agora elas
  continuam botões, desabilitados.
- pular um código **não aparecia na tela**. O painel só redesenhava quando o
  pai redesenhava por outro motivo: a máquina é estado mutável fora do React, e
  nenhuma mutação dela dispara render sozinha. O painel passou a declarar
  quando mudou.

Um teste que encontra dois defeitos no primeiro dia paga a dependência.

### C.5 O que a fatia C deixou pendente

- **Seis linguagens.** Só `javascript` entrou, porque o arnês só prova o defeito
  na linguagem que ele roda. O campo `linguagem` já existe e o carregador já o
  lê; as outras cinco entram com o juiz da SPEC-001 de pé.
- **O rastro da execução correta no fim.** A spec previa mostrar o visualizador
  rodando o `correto` depois da partida, para a pessoa ver onde o palpite dela
  estava. O dado existe (`correto` em todo desafio); a tela não.

---

---

*(fatia D — 2026-10-19)*

### D.1 O rótulo do adversário é **medido**, não escrito

Cada desafio declara o que a inferência lê da sua solução de referência, e
`test/estruturas-de-referencia.test.ts` roda a inferência de verdade e falha se
divergir. Era a única forma honesta: um rótulo escrito à mão seria a tela
afirmando algo sobre uma execução que nunca aconteceu.

E a medição surpreendeu. **Duas somas** lê `sequência`, não `mapa` — o `Map`
existe no código, mas com a entrada do primeiro caso ele nunca passa de duas
chaves antes do retorno. A inferência relata a **execução**, não a intenção, e
naquele tamanho de entrada o mapa realmente não é o que está acontecendo.
Deixei como está: é verdade, e é a verdade mais útil.

### D.2 A estrutura aparece quando há evidência — e as fontes são diferentes

A do adversário entra na **primeira pontuação** dele: antes de rodar alguma
coisa não há o que inferir. A sua entra pela inferência que já roda enquanto
você digita.

A assimetria é proposital e explicável: do seu código você vê o processo; do
dele você vê só o que a execução provou.

### D.3 O cartão de quem **ganhava** era o único sem rótulo

Defeito que só apareceu rodando, e do pior tipo: ele aparecia exatamente no
melhor caso. A inferência roda no Worker com atraso; quem resolve o problema de
uma vez encerra a partida no mesmo instante em que submete, e a leitura chega
alguns centésimos **depois** — quando o motor já recusava mudanças.

Duas correções: a leitura ganhou caminho próprio (`lerEstrutura`), que não conta
tentativa nem move placar; e ela vale **depois do fim**, porque é display e
porque é justamente aí que ela chega. Foi o piloto automático que expôs — e
seria a demonstração em sala que o mostraria quebrado.

### D.4 Inferência a cada tecla deixou o piloto lento

O objeto de chamada era novo a cada render, então o efeito do hook rodava de
novo — com `JSON.stringify` dos argumentos — a cada caractere digitado. Com a
solução de referência inteira, segundos de atraso visível. `useMemo` resolveu.

### D.5 O rastro da caça fingia um diff onde não havia

O rastro mostra a linha quebrada contra a corrigida. Funciona em cinco dos seis
desafios. No **Troco mínimo** não: o conserto troca guloso por programação
dinâmica, e a tela exibia um `while` contra um `Math.min` em cima de um array
de programação dinâmica, como se um virasse o outro.

Agora o rastro conta quantas linhas mudaram. Até duas, o par "estava / era";
acima disso ele diz que o conserto não é uma linha e mostra o código correto
inteiro. Um diff que mente é pior que nenhum diff.

---

### 9. O que ficou em aberto, e por quê

- **Contraste — resolvido em 2026-10-07.** Eram 24 violações sérias, todas do
  token `--tr-graphite` (`#565f89`, o `comment` do tokyonight) usado como texto
  secundário em 11px e 13px. O Bruno escolheu corrigir **só onde o texto é
  pequeno**: entrou `--tr-graphite-mini`, que passa de 4,5:1 e continua mais
  escuro que o `--tr-graphite-light`, preservando os três degraus. 25 regras
  trocadas, mais duas que herdavam o tamanho sem declarar. **Storm, night e
  moon: zero violações sérias nas quatro rotas.**

  Sobrou o tema **`day`**, com 2 por rota — e não são deste token: são o azul
  de destaque (`#2e7de9`) e o corpo de texto (`#3760bf`) sobre `#c4c8da`, a
  superfície mais escura dele. A causa provável é a inversão que gerou o tema:
  num claro, a cromagem deveria ser **mais clara** que a página, e ali ela ficou
  mais escura. É conserto do tema `day`, não deste token.

- **Cobertura medida.** `CLAUDE.md` exige ≥85% no motor e 100% em pontuação e
  rating. Não há ferramenta de cobertura instalada, e instalar `@vitest/coverage-v8`
  pede ADR. `resultado.ts` tem 22 testes escritos para cobrir cada ramo, mas o
  número não está medido.

---

## Ordem de implementação

Três fatias, cada uma funcionando ponta a ponta:

| Fatia | O que entrega | Por que nesta ordem |
|---|---|---|
| **A** ✅ | Cortar quiz e "decisão rápida"; o duelo passa a pontuar por caso; bot com progresso parcial | é o coração. Se o placar não se mexe, nada mais importa |
| **B** ✅ | Trick Towers como pele do duelo: caso passado derruba bloco | saiu junto com A: o quiz **era** o que derrubava bloco (§7.1) |
| **C** ✅ | **Caça ao bug** — achar **e consertar** | não depende de A nem do juiz: sem execução, sem rede, e já funciona nas seis linguagens |
| **D** ✅ | Estrutura do adversário ao lado da sua, mais o rastro da caça | depende de A, e é o que ninguém copia |

A fatia **A** sozinha já responde às suas três queixas. **C** é a que mais
ensina — é o degrau que o produto não exercitava. **D** é a que ninguém copia.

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
