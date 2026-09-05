# CBLeague Trace Protocol v1

> A biblioteca **não executa código**. Ela desenha um *trace*.
> Essa é a decisão que faz CBLeague funcionar com C, C++, C#, Java, Go, Rust, Python e JS
> sem escrever um interpretador para nenhuma delas.

## 1. O formato

Um trace é **NDJSON**: uma linha JSON por evento. A primeira linha é o cabeçalho.

```ndjson
{"v":1,"algo":"subsets","title":"78. Subsets","lang":"csharp","source":"Solution.cs"}
{"e":"group","id":"nums","kind":"array","label":"nums"}
{"e":"node","id":"nums/0","group":"nums","slot":"0","value":1}
{"e":"line","n":7}
{"e":"cmp","a":"nums/0","b":"nums/1","r":-1}
{"e":"swap","a":"nums/0","b":"nums/1"}
```

Por que NDJSON e não um JSON só: o emissor pode escrever **em fluxo**, sem guardar o
trace inteiro em memória, e o processo pode ser morto no meio que o que já saiu continua
válido. Trace parcial é caso de uso, não erro.

Chaves curtas (`e`, `a`, `b`, `r`, `n`) porque um trace de 10⁵ eventos com chaves longas
dobra de tamanho sem dizer mais nada.

## 2. Cabeçalho

| Campo | Obrigatório | O que é |
|---|:-:|---|
| `v` | sim | versão do protocolo. Hoje `1` |
| `algo` | sim | id estável do algoritmo |
| `title` | não | título legível |
| `lang` | não | `c` · `cpp` · `csharp` · `java` · `go` · `rust` · `python` · `js` |
| `source` | não | o código-fonte exibido, ou o caminho dele |
| `input` | não | a entrada, para replay |

## 3. Os eventos

Vinte e um verbos. **A restrição é a feature**: um renderer que entende 21 verbos
desenha qualquer algoritmo; um renderer que entende "bubble sort" desenha um.

### 3.1 Estrutura

| `e` | Campos | Significa |
|---|---|---|
| `group` | `id`, `kind`, `label?`, `rows?`, `cols?` | declara uma estrutura na cena |
| `node` | `id`, `group?`, `slot?`, `value?`, `label?` | cria um elemento |
| `drop` | `id` | remove um elemento |
| `set` | `id`, `value` | escreve valor (o `from` é deduzido do estado) |
| `link` | `from`, `to`, `slot?` | liga dois elementos (`left`, `right`, `next`, aresta…) |
| `unlink` | `from`, `slot?` | desfaz a ligação |

`kind` de `group`: `array` · `list` · `stack` · `queue` · `tree` · `graph` · `matrix` ·
`hashmap` · `callstack`.

### 3.2 Leitura, decisão e movimento

| `e` | Campos | Significa |
|---|---|---|
| `read` | `id` | leu — pisca, não muda nada |
| `cmp` | `a`, `b`, `r` (-1/0/1) | comparou. **É onde mora o aprendizado** |
| `swap` | `a`, `b` | trocou de lugar |
| `point` | `name`, `to` (id ou `null`) | ponteiro nomeado (`i`, `lo`, `hi`, `head`) |
| `mark` | `ids`, `role` | região semântica |
| `unmark` | `ids`, `role?` | tira a marca (sem `role`, tira todas) |
| `branch` | `label`, `taken` | decisão tomada |

`role` de `mark`: `sorted` · `active` · `visited` · `frontier` · `candidate` · `pivot` ·
`window` · `path` · `ghost` (fora de escopo) · `error`.

### 3.3 Recursão — o que quase nenhum visualizador tem

| `e` | Campos | Significa |
|---|---|---|
| `push` | `frame`, `fn`, `args?`, `parent?`, `line?` | entrou numa chamada |
| `pop` | `frame`, `value?` | saiu, devolvendo `value` |

Com `parent`, os mesmos dois eventos dão **três visões ao mesmo tempo**:

1. a **pilha de chamadas** viva (frames sem `pop`);
2. a **árvore de recursão** inteira, incluindo os ramos já fechados;
3. o **fluxo de dados de volta** — `pop.value` subindo pela árvore.

A literatura aponta exatamente a ausência de (2) e (3) como o buraco das ferramentas
existentes: elas mostram o fluxo de ida e escondem a volta.

### 3.4 Pedagogia

| `e` | Campos | Significa |
|---|---|---|
| `line` | `n` | linha ativa do código exibido |
| `say` | `text`, `level` (0/1/2) | narração por nível — o andaime que morre |
| `predict` | `q`, `options`, `answer`, `whyWrong?` | **parada obrigatória**: a pessoa aposta |
| `inv` | `text`, `holds` | invariante em prosa |
| `cost` | `label`, `n` | contador da operação característica |
| `fault` | `kind`, `msg`, `line?` | falha. Evento normal, não exceção |

`kind` de `fault`: `runtime` · `step-budget` · `memory-budget` · `timeout` · `compile` ·
`internal`.

## 4. Compatibilidade

- Evento desconhecido é **ignorado com aviso**, nunca quebra a reprodução. Isso permite
  que um emissor novo fale com um renderer velho.
- Campo extra é preservado no evento e ignorado pelo layout.
- `v` diferente de 1 é recusado com mensagem clara.

## 5. Como cada linguagem produz isso

| Caminho | Linguagens | Estado |
|---|---|---|
| **Emissor** — biblioteca de ~200 linhas que imprime NDJSON | C, C++, **C#**, Java, Go, Rust, Python, JS | `emitters/` |
| **Runtime no browser** — roda e instrumenta sem servidor | JS/TS (Worker), Python (Pyodide) | `packages/core` |
| **Ponte DAP** — Debug Adapter Protocol, sem instrumentar o fonte | qualquer uma com debugger (netcoredbg, lldb-dap) | projetado, não construído |

O emissor é o caminho que funciona **hoje, em qualquer lugar**: roda local, roda em CI,
roda dentro de um juiz online. O trace sai por stdout ou por arquivo.
