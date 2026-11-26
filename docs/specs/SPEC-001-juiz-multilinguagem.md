# SPEC-001 — O juiz multilinguagem

**Estado:** implementado (2026-11-26) · **Depende de:** ADR-003, ADR-012 · **Data:** 2026-10-06

---

## 1. O problema

O código do aluno só executa em **JavaScript**, num Web Worker do browser. As
outras cinco linguagens que o produto oferece — C#, C, C++, Java, Python —
aparecem no seletor do editor e **não rodam**. Quem escolhe C# escreve a solução,
aperta "rodar", e não acontece nada.

Medido hoje: 1 das 6 linguagens executa. O seletor promete seis.

## 2. Como saberei que funcionou

- [ ] `POST /submissoes` com uma solução correta em **cada** uma das 6 linguagens
      devolve `aceito` em todos os casos de teste
      → teste de integração, um por linguagem, com o compose de pé
- [ ] Solução errada devolve `resposta-errada` **com o caso que falhou**, não só
      o veredito → teste de integração
- [ ] `while(true)` devolve `tempo-excedido` e a API continua respondendo
      → teste de integração, mais um `GET /saude` depois dele
- [ ] Erro de compilação devolve `erro-de-compilacao` **com a mensagem do
      compilador**, na linha certa → teste de integração
- [ ] Código que tenta abrir socket falha por **falta de rede**, não por
      permissão → teste de integração; é a prova de que o isolamento existe
- [ ] A API **nunca** executa código: `grep -rn "Process.Start\|exec(" apps/api/src`
      não retorna nada que receba código de usuário → verificação no code review
- [ ] Com o juiz **fora do ar**, a página de desafio continua funcionando em
      JavaScript e mostra um aviso calmo → teste de componente com o cliente
      falhando
- [ ] Rota principal ≤ 250 KB gzip → `npm run build`
- [ ] `npm test` e `npm run typecheck` verdes → CI

## 3. O que está fora

- **Visualização passo a passo nas cinco linguagens.** O juiz devolve veredito.
  A estrutura ao vivo continua só em JavaScript (ADR-011) e, nas outras, só
  quando houver emissor — hoje C# e C, via `emitters/`.
- **Fila distribuída e escala.** Uma instância, execução síncrona com teto de
  tempo. Fila entra quando houver concorrência real.
- **Autenticação.** A conta ainda é local e sem senha. O juiz não sabe quem é
  ninguém.
- **Competição usando o juiz.** A SPEC-002 cuida disso.

## 4. Decisões

| Decisão | Contra | Por quê |
|---|---|---|
| **Piston** como motor | Judge0 | MIT contra AGPL-3.0 — copyleft de rede num serviço hospedado é problema real. Infra mais leve: o Judge0 pede Rails + Redis + Postgres. E o Judge0 teve escape de sandbox com CVE em 2024 |
| **Piston** | sandbox própria | construir sandbox do zero é como se ganha incidente de segurança. O Piston usa `isolate`, a sandbox das olimpíadas |
| **ASP.NET Core (.NET 9)** | Node no backend | D2 do contrato, e é a stack que você quer aprender |
| A API **encaminha**, nunca executa | executar na API | `CLAUDE.md`: "o juiz é um host isolado, sem rede" |
| Rede do contêiner **desligada** | rede com allowlist | allowlist é superfície; desligada é ausência de superfície |
| Veredito por **caso**, não só agregado | só passou/não passou | o aluno precisa saber **qual** caso quebrou; e a SPEC-002 pontua por caso |

Detalhe completo da escolha do motor: `docs/adr/ADR-012-juiz-piston.md`.

## 5. O contrato

### `GET /linguagens`

```jsonc
{
  "linguagens": [
    { "id": "csharp", "rotulo": "C#", "versao": "12.0", "extensao": "cs" }
    // c, cpp, java, python, javascript
  ]
}
```

### `POST /submissoes`

```jsonc
// pedido
{
  "linguagem": "csharp",
  "codigo": "public class Solucao { … }",
  "funcao": "duasSomas",
  "casos": [
    { "entrada": [[2,7,11,15], 9], "esperado": [0,1], "oculto": false }
  ],
  "comparador": "exato"          // ou "conjunto"
}

// resposta
{
  "veredito": "aceito",          // ver tabela abaixo
  "aprovados": 3,
  "total": 3,
  "duracaoMs": 412,
  "casos": [
    {
      "indice": 0,
      "oculto": false,
      "passou": true,
      "obtido": "[0,1]",
      "ms": 12,
      "memoriaKb": 2048
    }
  ],
  "compilacao": null             // ou { "mensagem": "…", "linha": 7 }
}
```

### Vereditos

`aceito` · `resposta-errada` · `erro-de-compilacao` · `erro-de-execucao` ·
`tempo-excedido` · `memoria-excedida` · `juiz-indisponivel`

O último é o que a tela usa para degradar com calma. Ele **não** é culpa do
aluno e a interface não pode escrever como se fosse.

### Caso oculto

A resposta **nunca** devolve `entrada` nem `esperado` de caso oculto. Devolve
`passou` e `ms`. Caso contrário o aluno lê os ocultos pela rede.

## 6. Limites e riscos

| Limite | Padrão | Por quê |
|---|---|---|
| tempo por caso | 5 s | acima disso é laço, não lentidão |
| memória | 256 MB | cabe qualquer exercício de catálogo |
| saída | 64 KB | `print` dentro de laço enche disco |
| tamanho do código | 64 KB | ninguém escreve solução de 64 KB |
| compilação | 10 s | C++ com template pesado chega perto |

**Riscos:**

1. **Piston fora do ar.** Veredito `juiz-indisponivel`, a tela avisa e o
   JavaScript continua rodando no browser. A aula não para.
2. **Primeira execução lenta.** O Piston baixa o runtime sob demanda. Mitigação:
   `prewarm` das seis linguagens na subida do compose, documentado no README.
3. **Docker ausente na máquina de demonstração.** É o risco real da sua
   apresentação. Mitigação: JavaScript roda sem backend nenhum — abrir a demo em
   JS e só depois mostrar o juiz.
4. **Escape de sandbox.** Mitigado por `isolate` e rede desligada, não eliminado.
   Enquanto a conta for local e sem rating de verdade, o custo de um escape é a
   máquina de desenvolvimento.

## 7. O que só apareceu rodando

Medido em 2026-11-26, Piston `latest` (gcc 10.2.0, Java 15.0.2, .NET 5.0.201,
Python 3.10.0, Node 18.15.0) em Docker com cgroup v2. Nada disto aparecia nos
testes com motor falso — todos estavam verdes.

1. **O C# nunca compilava.** O pacote do Piston cria um projeto com
   `dotnet new console` e roda `dotnet build`: ~10,6 s de parede e ~12,7 s de
   CPU para um "olá". O teto de fábrica é 10 s; o motor matava a compilação com
   `SIGKILL`. Agora `Linguagem.TempoDeCompilacaoMs` = 40 s para o C#, e o pedido
   manda também `compile_cpu_time`.
2. **O Java estourava o tempo de execução.** O pacote roda `java Main.java`, que
   **compila dentro da execução**: ~1,1 s de parede e ~2,5 s de CPU (a JVM usa
   várias threads) num "olá", contra o teto de fábrica de 3 s de CPU.
   `Linguagem.TempoDeExecucaoMs` = 6 s para o Java.
3. **O launcher do Java escolhe a primeira classe do arquivo** como principal.
   A `Main` do harness vai numa linha só, colada depois do último `import` do
   aluno — os números de linha dos erros continuam os do editor.
4. **Um pedido por caso não serve fora do JavaScript.** O motor não guarda
   compilação: sete casos em C# seriam sete compilações, mais de um minuto. O
   julgamento é em **lote** (`HarnessEmLote`): um programa com todos os casos,
   uma linha marcada por caso, `flush` a cada uma. Se o processo morre no caso
   4, os casos 0–3 continuam julgados e o 4 leva o motivo da morte.
5. **Os argumentos não podem estar no fonte.** A primeira versão do lote os
   escrevia como literais. O compilador cita a linha do erro, e um `}`
   esquecido fazia o `gcc`/`javac` mostrar linhas do harness com as **entradas
   dos casos ocultos**. Agora vão pelo stdin (JSON para Python; números
   separados por espaço para C, C++, C# e Java) e o harness os consome antes de
   chamar a função do aluno.
6. **O teto de saída de fábrica é 1 KB.** Um erro do `javac` passa disso, e o
   motor mata o processo com o mesmo `SIGKILL` do tempo: a tela dizia "tempo
   excedido" em 0,8 s. O teto agora é igual a `SaidaMaximaBytes` (64 KB), e o
   `status` do motor (`OL`/`EL` × `TO`) separa as duas coisas.
7. **O relógio da API não decide tempo excedido no lote** — ele mede a
   compilação junto. Vale o `status`/sinal que o motor dá para a execução.
8. Erro de compilação do Java e erro de sintaxe do Python aparecem na
   **execução** (nenhum dos dois tem estágio de compilação no motor); são
   tratados como `erro-de-compilacao`.

Os tetos do motor estão em `infra/docker-compose.yml`. Tempos típicos de uma
submissão: C ~0,4 s · Python ~0,1 s · C++ ~2 s · Java ~2,5 s · C# ~11 s.
