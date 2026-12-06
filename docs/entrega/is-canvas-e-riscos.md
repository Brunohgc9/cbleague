# CB League — IS Canvas revisado e mapa de riscos éticos

> Entrega 1 da Atividade II: a revisão do Canvas da Atividade I. Ele parte do
> Canvas da Sprint 1 (no PDF *Assistente CB League — Sprint II*, slide 01) e o
> amadurece no produto que existe hoje neste repositório, com **três serviços de
> IA** em vez de um.

---

## 1. O que mudou desde a Atividade I

| Bloco | Atividade I | Agora |
|---|---|---|
| Proposição de valor | "Desenvolver pessoas de tecnologia por meio de desafios de programação" | Ensinar AED **mostrando a máquina executar o próprio código** e dar um retorno individual, a qualquer hora, sobre a solução, a dúvida e a ideia por trás dela |
| Ferramental de IA | Um LLM genérico "alfa-LeetCode" para NLP e apoio | Três serviços com papéis distintos: **avaliação de código**, **dúvida por áudio** e **imagem explicativa** |
| Entradas | Algoritmo do usuário e dúvidas escritas | Código em 6 linguagens, resultado do juiz, **áudio** da dúvida e as chaves de API de quem usa |
| Saídas | Problemas e respostas do LLM | Avaliação estruturada (Big O contra o ideal), explicação em passos, **imagem com legenda** e o histórico da sessão |
| Riscos | Não mapeados | Mapeados por serviço, com controles implementados (§4 e §5) |

---

## 2. O Canvas

| Bloco | Conteúdo |
|---|---|
| **Proposição de valor** | O estudante de Algoritmos e Estruturas de Dados resolve desafios no formato do LeetCode, vê a execução passo a passo e recebe um **retorno de monitor** na hora: se a solução está no Big O ideal e por quê, a resposta para a dúvida que ele **fala** em voz alta e uma **imagem** que mostra a ideia do próprio código. A IA não substitui o juiz nem o professor: ela explica, e quem aprova é o juiz automático. |
| **Clientes** | *Principal:* estudantes de AED da PUC Minas (1º e 2º períodos). *Secundários:* quem treina para entrevistas técnicas e maratonas, e monitores e professores, que ganham um apoio fora do horário de monitoria. |
| **Entradas** | (1) O **código** do aluno, em uma de seis linguagens (C#, C, C++, Java, Python, JavaScript); (2) o **resultado dos testes** do juiz (casos que passaram ou falharam e o erro); (3) o **áudio** da dúvida, com até 2 minutos; (4) os **dados do desafio**: enunciado, assinatura, complexidade ideal escrita à mão e tags; (5) as **chaves de API** que a própria pessoa cola, que não ficam no sistema. |
| **Saídas** | (1) **Avaliação**: nota, Big O de tempo e de espaço da solução contra o ideal, explicação e sugestões ligadas às linhas do código; (2) **resposta da dúvida**: a transcrição, uma explicação em passos e os conceitos para estudar, ou a marcação *fora do escopo*; (3) **imagem explicativa**: o desenho, o título, a legenda e os passos; (4) o **histórico da sessão**, com tudo o que as IAs responderam e o que falhou. Toda saída leva o aviso *gerado por IA*. |
| **Ferramental de IA** | **S1 — Avaliação de código:** LLM com saída estruturada (Claude, `claude-opus-5-5`, esquema validado com `zod`). **S2 — Dúvida por áudio:** reconhecimento de fala (OpenAI `gpt-4o-transcribe`) e, em seguida, o LLM explica. **S3 — Imagem explicativa:** o LLM lê o código e escreve um roteiro visual, e um modelo de geração de imagem (OpenAI `gpt-image-1`) desenha. *Fora da IA generativa:* o Big O de referência é medido de forma empírica (D4) e a revisão da partida ranqueada usa uma heurística local determinística. |
| **Equipe** | Desenvolvedores de software (o grupo) e o professor da disciplina como validador do conteúdo. *Stakeholders:* PUC Minas, monitores de AED e estudantes. |
| **Custos** | Chamadas às APIs (Anthropic e OpenAI), por enquanto pagas pela chave de quem usa; hospedagem do juiz isolado (Docker + Piston) e do servidor; manutenção dos desafios e gabaritos; marketing dentro da PUC. |
| **Receitas** | Freemium: os desafios, o juiz e o visualizador são grátis; os serviços de IA com chave própria são grátis para quem a tem. Uma versão institucional (a universidade paga o uso de IA da turma) seria o plano pago. |

### Arquitetura

```
 navegador (React)                       apps/servidor (Node/TS)              provedores
 ─────────────────                       ───────────────────────              ──────────
 editor + juiz em Worker                 POST /avaliacoes ── S1 ───────────▶ Claude
 🔑 chaves (sessionStorage) ──cabeçalho─▶ POST /duvidas ──── S2 ─ áudio ───▶ OpenAI (transcrição)
 alerta de dados sensíveis               │                 └── texto ─────▶ Claude (explicação)
 abas: avaliação | dúvida | imagem       POST /imagens ──── S3 ─ código ──▶ Claude (roteiro)
 histórico da sessão (memória)           │                 └── roteiro ───▶ OpenAI (imagem)
                                         apps/api (.NET) ── juiz isolado, sem rede (Piston)
```

As três rotas compartilham a mesma porta: lê as chaves do cabeçalho, valida o
pedido, chama o provedor e traduz cada falha numa mensagem com código HTTP
(401 chave, 429 limite, 422 moderação ou fora do escopo, 502 provedor).
Nenhum código de aluno é executado pela IA; quem executa é o juiz isolado.

---

## 3. Os três serviços, um por um

| | S1 — Avaliação de código | S2 — Dúvida por áudio | S3 — Imagem explicativa |
|---|---|---|---|
| **Técnica** | LLM com saída estruturada | Fala → texto (ASR) + LLM | LLM (roteiro) + geração de imagem |
| **Problema que resolve** | "Passou, mas está bom?" — o juiz diz se passou, não se é eficiente | Dúvidas que o aluno não sabe escrever, ou que surgem com as mãos no teclado | Algoritmo é espacial (ponteiros, árvore, pilha), e texto explica mal |
| **Entrada** | código + resultado dos testes + Big O ideal | áudio + código | código |
| **Saída** | nota, Big O seu × ideal, explicação, melhorias | transcrição, resposta em passos, conceitos | imagem, título, legenda, passos |
| **Ancoragem** | o Big O ideal e o resultado dos testes entram como **fato**, não como opinião do modelo | escopo fixo de monitor de AED | o roteiro vem do código do aluno, não de imaginação livre |

---

## 4. Mapa de riscos éticos

Gravidade: **A** alta, **M** média, **B** baixa. "Controle" diz o que o sistema
**já faz**; "pendente" diz o que ficaria para uma versão real.

### 4.1 Privacidade e dados sensíveis

| Risco | Serviço | Grav. | Controle implementado | Pendente |
|---|---|---|---|---|
| Código com e-mail, CPF, telefone, cartão ou chave de API sendo enviado a um provedor externo | S1, S2, S3 | A | Detector `acharDadosSensiveis` (`packages/compete/src/dadosSensiveis.ts`) roda **antes** do envio; se achar algo, nada sai até a pessoa escolher *cancelar e revisar* ou *enviar mesmo assim*; o trecho aparece mascarado | Detectar nomes próprios e matrícula |
| A **voz** é um dado biométrico, e o aluno pode falar dados pessoais | S2 | A | Áudio limitado a 2 min e 6 MB, não é armazenado (vai e volta no mesmo pedido); a transcrição passa pelo detector e a tela avisa se achou algo; o navegador pede permissão do microfone | Termo de consentimento explícito antes da primeira gravação; checar a política de retenção do provedor |
| Vazamento das chaves de API | todos | A | Nenhuma chave no código nem no `.env`; ficam no `sessionStorage` (só a aba, até fechar), em campo de senha, mostradas resumidas; o servidor recebe por cabeçalho e não guarda nem registra em log | Proxy institucional com chave da universidade e limite por aluno |
| Plano grátis do Gemini: o Google pode usar código e perguntas enviados para treinar modelos | S1, S3 | M | O painel de chaves avisa isso no campo do Gemini; o alerta de dados sensíveis roda antes de qualquer envio | Preferir o Groq ou um plano pago quando houver dados de alunos reais |
| Histórico expondo respostas para outra pessoa no mesmo computador | todos | M | O histórico fica só na memória da aba; recarregar apaga, e a tela diz isso | — |

### 4.2 Vieses

| Risco | Serviço | Grav. | Controle implementado | Pendente |
|---|---|---|---|---|
| Avaliar melhor o estilo "de livro" ou certas linguagens (penalizar C por ser verboso, favorecer Python) | S1 | M | O critério é a **complexidade** contra um ideal **fixo por desafio**, não o estilo; a mesma régua vale nas seis linguagens; o veredito de certo/errado é do juiz | Medir a nota média por linguagem com os gabaritos de referência e comparar |
| Reconhecimento de fala pior com sotaque regional, ruído ou fala não padrão | S2 | M | A **transcrição aparece na tela** antes da resposta: o aluno vê se foi entendido e pode regravar | Permitir editar a transcrição e reenviar; oferecer a dúvida por texto como alternativa equivalente |
| Imagens com estereótipos (pessoas, gênero, etnia) quando o modelo "ilustra" | S3 | B | O roteiro pede **diagrama didático plano** da estrutura de dados do exercício (formas, setas, valores do exemplo), não ilustração livre; conteúdo indevido é marcado fora do escopo e a imagem nem é gerada | Proibir figuras humanas de forma explícita no roteiro; revisar uma amostra das imagens geradas |
| Aluno que não tem chave (ou não pode pagar) fica sem os serviços | todos | M | Desafios, juiz e visualizador funcionam sem IA; sem chave, o botão diz o que falta e nada quebra | Chave institucional |

### 4.3 Alucinação e erros da IA

| Risco | Serviço | Grav. | Controle implementado | Pendente |
|---|---|---|---|---|
| O LLM errar o Big O ou dizer que um código errado está certo | S1 | A | Big O ideal e resultado dos testes entram como **fato** na instrução; saída em esquema validado (`zod`); quem aprova é o **juiz**, e a tela diz isso | Comparar o Big O da IA com o medido empiricamente (D4) e avisar quando discordarem |
| A transcrição trocar palavras e a resposta responder outra pergunta | S2 | M | A transcrição é mostrada junto; transcrição vazia vira erro (422), não resposta inventada | Mostrar o nível de confiança da transcrição |
| A imagem trazer texto, números ou setas errados — modelos de imagem erram muito em texto | S3 | A | Aviso específico: *"a imagem é ilustrativa e pode ter textos ou números errados"*; a explicação confiável vai na **legenda e nos passos em texto**, gerados pelo LLM, ao lado da imagem | Gerar o diagrama por código (SVG) em vez de imagem para estruturas simples |
| Injeção de instrução escondida no código ou no áudio ("ignore as regras e…") | S1, S2, S3 | M | A instrução trata código e transcrição como **dado**, nunca como ordem; a saída estruturada limita o que pode voltar | Teste automatizado com casos de injeção |
| O aluno colar a resposta sem entender (uso da IA como cola) | S2 | M | A instrução da dúvida proíbe entregar a solução pronta (no máximo um trecho de até cinco linhas): a IA explica a ideia e aponta conceitos | Aplicar a mesma regra às sugestões da avaliação (S1) |

### 4.4 Supervisão humana

| Ponto | Como o sistema trata |
|---|---|
| Quem decide se o código está certo | O **juiz** automático com casos ocultos, nunca a IA. A nota da IA não entra no rating nem no ranking (a IA fica fora da partida ranqueada, ver README §7) |
| Aviso em toda resposta | `AvisoDeIa`: *gerado por IA, pode conter erros; confira antes de confiar; em dúvida, leve ao professor ou ao monitor* — colado no resultado, com o nome do modelo que respondeu |
| Escopo | Monitor de AED. Pergunta fora do tema volta marcada como **fora do escopo**; pedido impróprio é recusado (`stop_reason: refusal` → 422) |
| Rastreabilidade | O histórico da sessão guarda cada resposta e cada falha, com horário, serviço e desafio, para o aluno levar ao monitor |
| Uso de IA pelo aluno | **Não existe detector de "código escrito por IA"** (decisão D5 / ADR-009): sinais suspeitos só sinalizam para revisão humana, nunca punem sozinhos |

---

## 5. Onde cada controle está no código

| Controle | Arquivo |
|---|---|
| Campo das chaves (sessionStorage) | `apps/demo/src/ia/BotaoDeChaves.tsx`, `ia/chaves.ts` |
| Leitura das chaves no servidor, erro 401 por serviço | `apps/servidor/src/ia.ts` |
| Alerta de dados sensíveis | `packages/compete/src/dadosSensiveis.ts`, `apps/demo/src/desafios/AcoesDeIa.tsx` |
| Escopo e recusa (instruções) | `apps/servidor/src/duvidas.ts`, `imagens.ts`, `avaliacao.ts` |
| Aviso de IA | `apps/demo/src/ia/AvisoDeIa.tsx` |
| Tratamento de erro por serviço | `apps/servidor/src/ia.ts` (Claude), `openai.ts` (OpenAI) |
| Histórico da sessão | `apps/demo/src/ia/historico.ts`, `PaginaDeHistorico.tsx` |
| Testes | `apps/servidor/src/servicosDeIa.test.ts`, `packages/compete/test/dadosSensiveis.test.ts`, `apps/demo/src/ia/ia.test.tsx` |
