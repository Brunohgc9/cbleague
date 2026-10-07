# ADR-012 — Piston como motor do juiz server-side

**Data:** 2026-09-09 · **Estado:** aceita

## Contexto

A **ADR-003** partiu a execução em duas
camadas: Python e JavaScript rodam no browser, instrumentados, e produzem trace
visualizável; C, C++, C#, Java, Go e Rust rodam **só** no servidor e devolvem
veredito, tempo e memória. Até agora só a primeira metade existia — o produto
julgava JavaScript num Web Worker e nada mais.

Falta a segunda metade, e ela tem um requisito que não é de engenharia de
software, é de segurança: **executar código escrito por desconhecidos**. O
CLAUDE.md fecha a questão em uma linha — "nunca execute código de usuário no
servidor principal; o juiz é um host isolado, sem rede".

Isolar processo hostil de verdade é um problema resolvido há vinte anos por
gente que faz olimpíada de programação, e resolvido de um jeito só: `isolate`,
o sandbox do IOI, que usa cgroups e namespaces do Linux para limitar tempo,
memória, processos e sistema de arquivos. A pergunta desta ADR não é *como
isolar* — é **o que colocar em volta do `isolate`**.

## Alternativas consideradas

**1. Judge0.** O juiz mais usado do mundo, e o que mais gente conhece. Tem as
seis linguagens, tem fila, tem API pronta. Duas coisas o eliminam.

A primeira é a licença: **AGPL-3.0**. Copyleft de rede significa que oferecer o
serviço pela rede já conta como distribuição, e a obrigação de abrir o código
alcança o que for considerado obra derivada. Discutir onde exatamente cai a
fronteira entre "nosso backend" e "o juiz" é discussão de advogado, e é
exatamente o tipo de dúvida que não se quer no caminho crítico de um produto
que pode virar comercial. A pergunta certa não é "dá para argumentar que
estamos seguros?", é "por que assumir esse risco se existe MIT?".

A segunda é peso: o Judge0 pede PostgreSQL, Redis e um pool de workers. É a
arquitetura certa para quem julga milhões de submissões; para o marco da semana
8 é infraestrutura de sobra para manter, monitorar e migrar.

**2. `isolate` puro, chamado por nós.** Elimina camada e dá controle total sobre
cada limite. Também nos obriga a construir, com as nossas mãos, tudo que está em
volta: instalar e versionar seis toolchains, escrever o passo de compilação de
cada uma, montar caixa por execução, limpar depois, controlar concorrência e
enfileiramento. Isso é um produto inteiro, e não é o nosso.

Pior: é código onde bug é vazamento de sandbox. A superfície de erro de um
orquestrador escrito às pressas é grande e silenciosa — um flag de `isolate`
esquecido não dá erro, dá um contêiner escapável.

**3. Construir do zero.** Um subconjunto do item 2 com mais ambição. Descartada
pelo mesmo motivo, elevado ao quadrado.

**4. Contêiner efêmero por submissão (`docker run` a cada caso).** Parece
simples e é a armadilha mais comum. Contêiner não é fronteira de segurança
contra código hostil — é fronteira de empacotamento; e 200 ms de partida por
caso, vezes cinco casos, vezes duas linguagens compiladas, mata o orçamento de
resposta antes de o algoritmo rodar.

## Decisão

**Piston** (`engineer-man/piston`), **MIT**, como motor de execução, atrás da
nossa API em ASP.NET Core.

O que ele resolve, e que é a lista inteira do item 2: `isolate` já configurado,
seis linguagens empacotadas e versionadas, limite de tempo e de memória por
requisição, limite de processos e de saída, e uma API HTTP de duas rotas
(`/api/v2/execute`, `/api/v2/packages`). A licença MIT não faz pergunta nenhuma
sobre o nosso código.

Três decisões acompanham a escolha.

**A API nunca executa.** `apps/api` traduz submissão em requisição HTTP e
resposta em veredito. Não há `Process.Start` no projeto, e a imagem da API não
tem compilador nem interpretador nenhum instalado — ela não conseguiria executar
o código do aluno nem se alguém escrevesse essa linha. É a garantia mais barata
que existe: a que não depende de ninguém lembrar da regra.

**O motor não tem rota para a internet.** No `infra/docker-compose.yml` o Piston
vive numa rede `internal: true` — sem gateway, sem NAT. Não é regra de firewall
que alguém desliga por engano; a rota não existe. Isso fecha três buracos de uma
vez: exfiltração, uso da nossa infraestrutura para atacar terceiros, e o pior
deles — o aluno que busca a resposta do desafio num servidor próprio e
transforma o rating inteiro em ficção. Instalar pacotes precisa de internet, e
por isso mora numa **sobreposição separada**, usada uma vez e removida: o estado
normal do sistema é o seguro, e sair dele exige um segundo arquivo.

**O nome do motor mora em um arquivo só.** `ClienteDePiston` é a única classe
que sabe o que é `run_timeout` ou `c++`; o resto do juiz fala com a interface
`IClienteDePiston`. Isso não é abstração de enfeite: é o que permite testar a
tradução de veredito sem subir contêiner privilegiado, e é o que faz uma troca
futura de motor caber num arquivo.

## Consequências

**Boas.** O marco de julgar seis linguagens sai com uma imagem Docker e um
cliente HTTP. Adicionar uma sétima linguagem é instalar um pacote e acrescentar
uma linha ao catálogo — não é escrever um passo de compilação. E o mesmo teste
de veredito roda no CI sem Docker nenhum, porque o motor entra por uma
interface.

**Custo aceito: o Piston não mede recurso, só limita.** A resposta dele não traz
tempo de CPU nem pico de memória. Duas consequências, e as duas estão escritas
no contrato da API em vez de escondidas:

- `tempoMs` é **tempo de parede medido pela nossa API** — inclui ida e volta HTTP
  e fila do motor. Serve para detectar estouro e mostrar ordem de grandeza; não
  serve para desempatar duas submissões que diferem em 5 ms.
- `memoriaKb` é **sempre `null`**, e o campo existe assim mesmo. Campo ausente
  diria "esqueci"; campo nulo diz "não foi medido", que é a verdade. Quando o
  motor passar a medir, o contrato não muda.

Isso é a mesma disciplina da ADR-006 e da
[ADR-010](./ADR-010-inferencia-de-estrutura.md): medida fraca é **declarada**
fraca. Um número inventado com cara de precisão ensina errado, e ensinar errado
é pior que calar.

**Custo aceito: `memoria-excedida` sai de heurística de texto.** Sem número de
memória, a evidência disponível é a mensagem de falha de alocação —
`MemoryError`, `std::bad_alloc`, `OutOfMemoryError`, `bad alloc`, o que cada
linguagem diz quando o `prlimit` a impede de crescer. A lista está em
`TradutorDeVeredito`, com teste por linguagem. A alternativa era devolver
`erro-de-execucao` para todo estouro de memória — e mandar o aluno procurar bug
de lógica onde o problema é a estrutura de dados que ele escolheu, que é
exatamente a lição que este produto existe para ensinar.

**Custo aceito: contêiner privilegiado.** O `isolate` precisa criar cgroups e
namespaces. É a razão de o Piston morar num host separado do resto e de a rede
dele não ter saída — o isolamento em camadas existe justamente porque a camada
de dentro é privilegiada.

**O que não muda.** A ADR-003 continua valendo inteira: nada disto produz trace
passo a passo. Um veredito de C++ é um veredito, não uma animação — e é assim
que tem que ser.

## Fontes

- Piston — [github.com/engineer-man/piston](https://github.com/engineer-man/piston) (MIT)
- `isolate`, o sandbox do IOI — [github.com/ioi/isolate](https://github.com/ioi/isolate)
- Judge0, licença AGPL-3.0 — [github.com/judge0/judge0](https://github.com/judge0/judge0)
- Docker, redes `internal` — [docs.docker.com/engine/network/drivers/bridge](https://docs.docker.com/engine/network/drivers/bridge/)
