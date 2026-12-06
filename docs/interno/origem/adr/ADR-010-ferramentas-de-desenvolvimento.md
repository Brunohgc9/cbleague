# ADR-010 — Ferramentas de desenvolvimento e gerenciador de pacotes

**Status:** aceita · **Data:** 2026-08-17 · **Tarefa:** T-001

## Contexto

CLAUDE.md exige que **toda** dependência tenha ADR, tamanho e alternativa considerada. A T-001 precisa de gerenciador de workspaces, compilador, lint, testes e CI. Essas escolhas entram no repositório antes de qualquer linha de produto e são caras de trocar depois, então ficam registradas aqui em vez de aparecerem sem explicação num `package.json`.

Princípio que guiou todas elas: **o repositório roda com o que já vem instalado**. Cada ferramenta a mais é uma pergunta a mais no onboarding e um passo a mais no CI.

## Decisão

| Necessidade | Escolha | Alternativa descartada | Motivo |
|---|---|---|---|
| Workspaces | **npm workspaces** (nativo, 0 KB) | pnpm, Yarn, Turborepo, Nx | O critério de aceitação da T-001 é literalmente `npm install && npm test`. pnpm economiza disco e é mais rígido com dependências fantasma, mas exige instalação prévia — quebra "roda a partir do clone". Turborepo/Nx resolvem cache distribuído de build, problema que 2 pacotes não têm |
| Tipos | **TypeScript 5.9** (~22 MB dev) | — | Não é escolha, é o contrato |
| Lint | **ESLint 9** flat config + `typescript-eslint` + `@eslint/js` | Biome, oxlint | Biome é ~10× mais rápido e teria bastado para formatação, mas **não tem equivalente a `no-restricted-imports` com mensagem por grupo**, que é justamente o mecanismo que executa a fronteira do ADR-002. A regra de fronteira é o motivo de existir lint aqui; velocidade vem depois |
| Testes | **Vitest 3** + `@vitest/coverage-v8` | Jest, node:test | Já decidido em `frontend-architecture.md` §2. `node:test` não tem cobertura com limiar nem watch decente; Jest exige transform para ESM/TS |
| Tipos de Node | **`@types/node`** | — | Necessário para os scripts de infraestrutura e para os testes que leem arquivo |
| Formatação | **`.editorconfig` apenas** | Prettier | Prettier resolveria estilo, mas nenhum estilo está em disputa hoje e ele traz um passo a mais de CI e conflito recorrente com ESLint. Reavaliar quando houver mais de uma pessoa escrevendo por dia |
| Conventional Commits | **`scripts/check-conventional-commits.mjs`** (80 linhas, 0 dep) | commitlint + husky | commitlint + config + husky são ~40 pacotes transitivos para uma regex sobre `git log`. O script faz o mesmo, roda no CI e é lido em um minuto |
| CI | **GitHub Actions**, um job | matriz de SO/versões | Uma versão de Node (22), um SO. Matriz custa minutos e não protege contra nada que o projeto tenha hoje |

Total de dependências diretas de desenvolvimento: **7**. Nenhuma dependência de produção.

### Decisões de configuração que valem registro

1. **`strict: true` e mais quatro travas.** `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`/`noUnusedParameters`. A primeira é a que mais vai incomodar e a mais valiosa: o motor é feito de acesso indexado a array, e é exatamente ali que erro fora-de-limites vira bug de visualização silencioso.

2. **`packages/core` compila sem a lib `DOM`.** Não é só convenção: o compilador recusa `document` dentro do motor. Quando o `SvgRenderer` entrar na T-006, a exceção terá que ser escrita explicitamente em `packages/core/tsconfig.json` — o custo de quebrar a RNF-09 passa a ser um diff visível em vez de um import distraído.

3. **Workspaces materializados sob demanda.** A T-001 lista `apps/web`, `packages/design-system` e `packages/schema` entre os workspaces. Os globs (`apps/*`, `packages/*`) já os contemplam, mas **as pastas não foram criadas vazias** — CLAUDE.md proíbe scaffolding "para depois", e uma pasta com `index.ts` vazio é ruído que atrapalha review por semanas. `packages/design-system` nasce na T-002, `packages/schema` na T-003, `apps/web` na T-006.

4. **Portabilidade é testada contra o `dist`, não contra o fonte.** `scripts/portability-check.mjs` roda fora do Vitest, em Node puro, importando o pacote construído. Testar o fonte sob Vitest não provaria nada sobre o pacote publicado — que é o artefato que precisa rodar em Web Worker e no npm.

## Consequências

+ `git clone && npm install && npm test` funciona sem nenhum passo manual.
+ A violação arquitetural mais provável (motor importando UI) falha no lint, com mensagem que explica o porquê e diz onde a dependência deveria morar.
− npm workspaces não impede dependência fantasma (usar um pacote sem declará-lo). Mitigação hoje: são dois `package.json`. Se virar problema real, é o gatilho para reavaliar pnpm.
− Sem Prettier, divergência de formatação vira discussão de review. Aceito enquanto o time for pequeno.

## Revisão

Reabrir se: (a) o `npm install` passar de ~60 s, (b) o CI passar de 5 min, ou (c) surgir dependência fantasma em produção. Qualquer um dos três justifica pnpm e/ou cache de build.
