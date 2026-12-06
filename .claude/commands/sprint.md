---
description: Executa a próxima sprint do CBLeague inteira, com a barra de qualidade do repositório
---

# Sprint

Executa **uma** sprint de `docs/interno/sprints.md`, do começo ao fim, sem parar para
perguntar. Se `$ARGUMENTS` nomear uma sprint, é essa; senão, a próxima que a
tabela de estado marcar como pendente.

## Antes de escrever a primeira linha

Leia, nesta ordem:

1. `CLAUDE.md` — o contrato. Ele **reprova** trabalho que não o siga.
2. `docs/interno/sprints.md` — o escopo da sprint e o porquê dela.
3. `docs/interno/estetica-lazyvim.md` — a estética, se a sprint toca tela.
4. `docs/adr/` — as decisões que não se reabrem sem ADR nova.

## A barra de qualidade — não é negociável

O dono do produto disse, com estas palavras: **"não me importo tempo, me
importo mais com qualidade"**. Então:

- **Nunca** entregue com teste vermelho ou typecheck sujo.
- **Nunca** escreva `TODO`. Requisito ambíguo: escolha o caminho mais simples e
  **escreva por que** num comentário.
- **Nunca** adicione dependência sem ADR com tamanho e alternativa considerada.
- **Zero hex solto**: todo valor de estilo vem de token `--tr-*`.
- **Nenhuma borda de 2px em painel, nenhuma sombra.** A cor de destaque vira
  traço interno (`box-shadow: inset 2px 0 0 …`). Botão pode ter borda colorida;
  painel não. A pergunta que separa: a moldura está em volta de conteúdo, ou a
  moldura **é** o objeto?
- Componentes ≤ 200 linhas. Passou, quebre em arquivos.
- TypeScript `strict`, zero `any` implícito.
- Comentários e nomes em **português do Brasil**, explicando **por quê**.
- Cobertura do motor ≥ 85%; pontuação e rating, 100%.

## A armadilha que já mordeu quatro vezes

**Antes de criar uma classe CSS, procure se o nome já existe:**

```bash
grep -rn "\.NOME\b" apps/demo/src packages/*/src --include=*.css
```

Já colidiram `.aba`, `.entrada`, `.editor` e o escopo `.cbleague`. Nenhuma deu
erro — todas deram **resultado errado em silêncio**. O editor do desafio chegou
a renderizar um caractere por linha por causa disso.

## O ciclo, para cada pedaço da sprint

1. **Leia o que existe** antes de escrever o que falta.
2. **Implemente a fatia mínima que funciona ponta a ponta.** Não gere
   scaffolding "para depois".
3. **Teste.** Teste que prova a regra, não teste que repete a implementação.
4. **Verifique no navegador** se a mudança é visível: suba o dev server, abra a
   tela, tire captura e **olhe**. Bug de layout não aparece em teste — o
   caractere-por-linha passou por typecheck e por 292 testes.
5. **Commit** com mensagem que explica a **decisão**, não o diff.
6. Só então o próximo pedaço.

## Ao terminar a sprint

- `npm run typecheck` limpo e `npm test` verde.
- `npm run build` passa; reporte o tamanho do chunk da rota principal
  (orçamento: 250 KB gzip).
- Atualize a tabela de estado em `docs/interno/sprints.md`.
- Registre em `docs/interno/sprints.md`, na seção da sprint: **o que a sprint previa e
  o que só apareceu rodando.** Essa seção é a mais útil do documento.
- Faça o push.

## O que reportar no fim

Três coisas, curtas:

1. O que passou a funcionar que não funcionava — com evidência, não adjetivo.
2. O que você descobriu que estava errado e não estava no escopo.
3. O que ficou de fora e por quê.

Nunca diga "pronto" sobre coisa que você não viu funcionando.
