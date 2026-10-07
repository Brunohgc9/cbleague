# ADR-013 — Testing Library e happy-dom para teste de componente

**Data:** 2026-10-07 · **Estado:** aceita

## Contexto

Três critérios de aceitação da [SPEC-002](../specs/SPEC-002-competicao-de-codigo.md)
pedem teste de componente, e nenhum podia ser cumprido:

- o botão de rodar **não existe** na tela da caça ao bug;
- a classe de estrutura do adversário aparece quando há evidência e some quando
  não há;
- a página de desafio continua funcionando com o juiz fora do ar (SPEC-001).

Os 496 testes do repositório cobrem motor, inferência, rating, sprites e dados.
Nenhum monta um componente. O `CLAUDE.md` exige que **todo componente com dados
implemente os 5 estados** — vazio, carregando, erro, parcial, pleno — e hoje não
existe forma de provar que algum deles existe.

O que entrou no lugar, na fatia C, foi um teste que lê o **código-fonte** da
tela e procura por `executar(` e por "rodar testes". Ele pega a regressão que
importa, custa zero dependência, e prova a coisa errada: prova o que foi
escrito, não o que aparece. Um componente pode importar o executor e nunca
renderizar o botão, ou renderizá-lo por um caminho que o grep não vê.

## Alternativas consideradas

**1. Continuar com o teste de fonte.** Zero dependência e zero tempo de
instalação. Mas não escala: "os 5 estados existem" e "o aviso some quando não há
evidência" não são perguntas que um `grep` responde. E um teste que pode passar
com a tela quebrada ensina a confiar nele.

**2. Teste de ponta a ponta no navegador (Playwright).** Prova o que realmente
aparece, que é mais forte. Custa ~250 MB com os navegadores baixados, sobe a
aplicação inteira por teste, e é lento o bastante para sair do laço de
desenvolvimento — vira teste que só roda no CI, e teste que não roda localmente
não é rede de proteção, é relatório. Continua fazendo sentido **depois**, para
os fluxos completos; não substitui o de componente.

**3. `jsdom` em vez de `happy-dom`.** É o padrão histórico e o mais completo.
Também é ~3× mais lento para montar e desmontar, e ~2 MB maior. O que estes
testes precisam — renderizar, consultar por papel e rótulo, disparar clique e
tecla — o `happy-dom` faz. Se algum dia faltar uma API, trocar é uma linha no
`vitest.config`.

**4. Renderizar com `react-dom/test-utils` na mão.** Sem dependência nova além
do DOM falso. Mas aí se reimplementa consulta por papel acessível, espera de
atualização e limpeza entre testes — exatamente o que a Testing Library existe
para dar, e com menos cuidado.

## Decisão

**`@testing-library/react` + `@testing-library/user-event` + `happy-dom`**, só
em `devDependencies`.

| Pacote | Tamanho instalado | Por quê |
|---|---|---|
| `@testing-library/react` | ~1,1 MB | consulta por **papel acessível e rótulo**, não por classe CSS |
| `@testing-library/user-event` | ~0,4 MB | clique e tecla como o navegador os entrega, incluindo foco |
| `happy-dom` | ~3,5 MB | DOM falso; mais rápido e menor que o `jsdom` |

Nada disso vai para o pacote publicado: `packages/*` continuam sem dependência
de teste de UI, e o orçamento de 250 KB gzip da rota principal não muda.

**A consulta é por papel e rótulo, nunca por classe.** Um teste que procura
`.caca-texto-botao` passa a quebrar quando alguém renomeia a classe e continua
passando quando o botão perde o rótulo acessível — o contrário do que se quer.
Procurar `getByRole('button', { name: /linha 3/ })` prova a mesma coisa que um
leitor de tela enxerga, e é por isso que a regra existe: o teste vira a
verificação de acessibilidade que o `CLAUDE.md` pede, de graça.

## Consequências

- Os três critérios da SPEC-002 passam a ser verificáveis.
- Os **5 estados de tela** ganham rede de proteção. É a dívida mais antiga do
  contrato: a regra existe desde o começo e nunca foi testada.
- `apps/demo` passa a ter `environment: 'happy-dom'` no vitest; os pacotes
  continuam em ambiente `node`, que é mais rápido e é o certo para eles.
- O teste de fonte da caça (`caca-sem-rodar.test.ts`) é **substituído**, não
  somado: duas provas da mesma regra divergem com o tempo, e a mais fraca é a
  que sobrevive por inércia.
- Mais ~5 MB em `node_modules` e alguns segundos de instalação. É o custo, e é
  pequeno perto de uma tela que quebra em produção sem ninguém saber.
