# Relatório — juiz, avaliação por IA e página de desafio

Branch `diogo/juiz-ia-e-pagina-de-desafio` (commits `a7a04f1`, `1a50794`, `c3330da` sobre a `main`).

## 1. Juiz de código, como no LeetCode
- O servidor compila e roda o código do aluno em **6 linguagens** (JavaScript, Python, C, C++, Java, C#) usando o **Piston** em Docker.
- Todos os casos rodam num programa só; os esperados e os casos ocultos nunca vão para o navegador.
- Assinaturas no formato do LeetCode em cada linguagem (ex.: em C, `int* nums, int numsTamanho`).
- Veredito por caso: aceito, resposta errada, erro de compilação, erro de execução, tempo esgotado.

## 2. Avaliação por IA
- Botão **"avaliar com IA"** (Claude, via SDK da Anthropic em `apps/servidor`): compara o **Big O da solução com o ideal**, como no LeetCode, e sugere como melhorar.
- Abre numa aba dentro da área do código, sem rolar a página.
- A chave fica num `.env` local, fora do Git (`apps/servidor/.env.exemplo` mostra o formato).

## 3. Página de desafio
- Ocupa a tela inteira; cada painel rola por dentro.
- Seletor de linguagem compacto, editor maior.
- Abas no painel do problema: **Enunciado** (exemplos, explicações, restrições, acompanhamento), **Editorial** (abordagens da ingênua à ótima), **Soluções** (mural compartilhado no servidor, já com as de referência) e **Submissões** (histórico próprio).

## 4. Lista de desafios
- Filtro por tag, busca por título/número/tag, menus de ordenar e filtrar (dificuldade e situação).
- Contador de resolvidos e ✓ nos já resolvidos.
- Na tela grande, só a lista rola; título, tags e busca ficam parados.

## 5. Conteúdo
- Enunciados reescritos no estilo do LeetCode.
- De 7 para **28 desafios**, cada um com casos ocultos, editorial, complexidade ideal e gabaritos em 5 linguagens, verificados no juiz real.

## 6. Visual
- Tema alternativo **"estúdio"** (inspirado na Adobe), alternável por um botão; o tema atual continua igual.

## Testes
- 1221 testes de JavaScript e typecheck limpo.
- 257 testes da API, incluindo os 140 gabaritos rodados no juiz real.

## Como rodar
1. `npm install && npm run build && npm run dev` — site em `localhost:5183`.
2. Juiz: container `ghcr.io/engineer-man/piston` + a API (`apps/api/Dockerfile`) na mesma rede Docker, API em `:5000`.
3. `apps/servidor`: `JUIZ_URL=http://localhost:5000 npm start` — porta `:5100` (mural e IA; a IA precisa de `ANTHROPIC_API_KEY` no `.env`).

## Pendências conhecidas
- Deploy da Vercel bloqueado na conta do dono do repositório (acontece também na `main`).
- Do repositório original: editor do duelo perdendo teclas; rating inconsistente ao desistir.
- Falta ADR para as dependências novas (`@anthropic-ai/sdk`, `zod`), exigida pelo `CLAUDE.md`.
- `PaginaDeDesafio.tsx` passou de 200 linhas.
