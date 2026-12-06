# ADR-003 — Duas camadas de execução (Tier V / Tier J)

**Status:** aceita · **Data:** 2026-08-18 · **É a decisão mais consequente do projeto**

## Contexto
O requisito original pede oito linguagens (Python, JS/TS, C, C++, C#, Java, Go, Rust) **e** visualização dinâmica do código do aluno durante a execução.

Tomadas juntas e literalmente, essas duas exigências significam construir um instrumentador de execução por linguagem. Referência de dimensionamento: o Python Tutor usa **Valgrind** para C/C++ e um backend próprio de depuração para Java, levou anos, e ainda declara limitações (`fopen()` não suportado). É um projeto de pesquisa por linguagem, não uma feature.

## Decisão
Separar execução em duas camadas com contratos diferentes.

| | **Tier V — Visualizado** | **Tier J — Julgado** |
|---|---|---|
| Linguagens | Python, JavaScript/TypeScript | C, C++, C#, Java, Go, Rust + as do Tier V |
| Onde | Browser, Web Worker (Pyodide, QuickJS-wasm) | Servidor, sandbox isolado |
| Devolve | Trace completo de eventos | Veredito, tempo, memória, stdout |
| Serve para | Aprender | Competir e provar |

## Alternativas consideradas
- **Visualizar as oito.** Inviável em 32 semanas com um grupo acadêmico.
- **Reduzir para duas linguagens no produto todo.** Corta a ambição competitiva sem necessidade — o juiz suporta as oito sem custo adicional relevante.
- **Visualizar tudo server-side.** Latência de rede por passo, custo de infra por visualização (que é a operação mais frequente do produto), e o aprendizado pararia junto com o juiz.

## Consequências
+ Tese pedagógica intacta: quem está construindo a notional machine está em Python ou JS de qualquer forma.
+ Ambição competitiva intacta: compete-se em C++ ou Rust normalmente.
+ Custo e latência zero na operação mais frequente do produto.
+ **Degradação graciosa:** se o juiz cair, o produto de aprendizado continua 100% funcional.
− As seis linguagens não têm visualização passo a passo. **Isso é comunicado honestamente na UI**, com ícone de olho no seletor de linguagem e tooltip explicando.

## Caminho futuro (Tier V2, fora do horizonte)
Visualização de C/C++ via backend Valgrind e de Java via JDI. Viável e caro. A arquitetura já está preparada: o backend só precisa emitir eventos no mesmo vocabulário do `core`. O motor não muda.
