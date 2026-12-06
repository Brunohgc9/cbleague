# Prompt inicial para o Claude Code

Cole o texto abaixo na primeira sessão, com o repositório já contendo estes documentos.

---

```
Este repositório contém a especificação completa de um produto que ainda não foi
construído. Antes de escrever qualquer código, leia, nesta ordem:

1. CLAUDE.md            — o contrato de trabalho. As decisões e os limites.
2. docs/architecture.md — a arquitetura geral.
3. docs/tasks/T-001-monorepo.md — a primeira tarefa.

Depois de ler, faça exatamente isto:

- Me diga em até 10 linhas o que você entendeu que este produto é e qual é a
  decisão arquitetural mais importante dele.
- Aponte qualquer coisa na T-001 que esteja ambígua ou que você faria diferente,
  antes de começar.
- Só então implemente a T-001, e apenas a T-001.

Regras que valem em toda sessão deste repositório:

- Uma tarefa por vez. Não comece a próxima sem eu pedir.
- Não gere scaffolding "para depois". Nada de pastas vazias com index.ts, nada de
  componentes que ninguém usa ainda.
- Se um requisito estiver ambíguo, pergunte. Não escreva TODO no lugar de perguntar.
- Se a tarefa parecer grande demais, proponha uma divisão antes de começar.
- Nenhuma dependência nova sem justificar tamanho e alternativa considerada.
```

---

## Sessões seguintes

Depois da T-001, cada sessão começa assim:

```
Leia CLAUDE.md e docs/tasks/T-00X-<nome>.md.
Implemente apenas essa tarefa, seguindo os critérios de aceitação dela.
Se algo estiver ambíguo, pergunte antes.
```

## O que fazer quando ele quiser correr

O padrão de falha mais provável é o Claude Code querer entregar três tarefas de uma vez, ou criar a estrutura inteira do app "já que estamos aqui". Resposta curta e suficiente:

```
Só a tarefa atual. O resto está planejado e tem data. Reverta o que estiver fora
do escopo desta tarefa.
```

## O momento em que você precisa prestar atenção

Na **T-008**. Ela termina com uma pergunta que precisa ser respondida por escrito: *foi preciso escrever código específico para árvore ou grafo?*

Se a resposta for "sim" e você deixar passar, o custo por algoritmo nunca cai para 3 horas, e o catálogo — que é o produto — nunca escala. É o único ponto do plano onde parar e refazer é claramente melhor que seguir.
