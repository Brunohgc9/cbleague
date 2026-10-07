# Como escrever uma spec no CBLeague

> Spec Driven Design aqui significa uma coisa concreta: **o critério de aceitação
> existe antes do código, e é executável.** Não é documento cerimonial — é o
> teste escrito em português antes de ser escrito em TypeScript.

## Por que, neste projeto especificamente

Quatro vezes neste repositório uma mudança passou por `typecheck` e por centenas
de testes e **mesmo assim estava errada** — colisão de nome de classe CSS, o
editor renderizando um caractere por linha, a solução nunca sendo chamada. O que
faltava nas quatro não era teste: era alguém ter escrito antes **o que deveria
acontecer na tela**.

Spec não substitui teste. Ela diz **o que testar**.

## O formato

Toda spec tem estas sete seções, nesta ordem. Nenhuma é opcional.

### 1. O problema, em uma frase

O que está ruim hoje. Com número quando houver — *"8 desafios"* vale mais que
*"poucos desafios"*. Se você não consegue medir o problema, a spec está cedo
demais.

### 2. Como você saberá que funcionou

**Escreva isto antes de desenhar a solução.** Lista curta de afirmações
verificáveis, cada uma com **como** se verifica:

```
- [ ] Submeter `return 1;` em C# devolve veredito `resposta-errada` em < 3 s
      → teste de integração, com o compose de pé
- [ ] Um `while(true)` em Java devolve `tempo-excedido` e não derruba a API
      → teste de integração
- [ ] A rota principal continua ≤ 250 KB gzip
      → `npm run build`, olhar o chunk
```

Se um critério não tem "como se verifica", ele não é critério — é desejo.

### 3. O que está fora

Tão importante quanto o que está dentro. Escopo que não é declarado como fora
vira escopo esquecido, e depois vira bug.

### 4. As decisões, com a alternativa recusada

Uma linha por decisão: **o que foi escolhido, contra o quê, e por quê.** Decisão
grande o bastante para mudar a arquitetura vira ADR em `docs/adr/` e a spec só
aponta para ela.

### 5. O contrato

Se a spec cria interface entre partes — HTTP, tipo público, formato de arquivo —
ele vai aqui, inteiro, antes da implementação. Contrato combinado depois da
implementação é implementação com nome de contrato.

### 6. Os riscos conhecidos

O que pode dar errado e **o que acontece quando der**. Degradar bem é requisito,
não gentileza: o juiz fora do ar não pode deixar a tela em branco.

### 7. O que só apareceu rodando

Preenchida **depois**, na mesma PR. É a seção mais útil do documento e a que
todo mundo pula. Registra o que a spec não previu.

## Regras

- **Uma spec, um módulo.** Se ela precisa de duas semanas, divida.
- **Português do Brasil**, explicando **por quê**.
- Numeração sequencial: `SPEC-001`, `SPEC-002`.
- A spec aponta para o `CLAUDE.md` e para as ADRs; **nunca os contradiz**. Se
  precisar contradizer, a saída é uma ADR nova, não uma exceção na spec.
- Spec sem a seção 2 preenchida não começa a ser implementada.
