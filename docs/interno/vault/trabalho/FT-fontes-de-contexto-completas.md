---
id: FT
tipo: trabalho
area: trabalho
status: vigente
prioridade: alta
depende_de: []
arquivos: [docs/interno/origem/prd.md, docs/arquitetura/ARQUITETURA.md, docs/specs, docs/interno/sprints.md, docs/interno/banco-de-ideias.md]
verificado: 2026-11-05
---
# FT — Onde buscar o contexto completo (quando o vault não bastar)

**Resumo:** mapa de todas as fontes, da mais barata à mais cara. Leia na ordem; só desça um nível se o anterior não responder.

## Níveis (do mais barato ao mais caro)
1. **Vault** `docs/interno/vault/00-INDEX.md` → [[MC-mapa-do-codigo|MC]] [[RN-regras-de-negocio|RN]] [[AS-arquitetura-como-construida|AS]] [[ID-ideia-do-projeto|ID]] [[OR-origem-e-divergencias|OR]]. Cobre 49 pedidos do Bruno, problemas, decisões e armadilhas.
2. **Documentos do repo:** `docs/interno/banco-de-ideias.md` (ideias soltas), `docs/specs/` (SPEC-001, 002…), `docs/interno/sprints.md`, `docs/interno/plano-frontend-cbleague.md`, `docs/interno/estetica-lazyvim.md`, `docs/arquitetura/ARQUITETURA.md`, `docs/adr/` (código) e `docs/interno/origem/` (PRD de 240 requisitos, ADR-000..010, realtime, security, roadmap de 32 semanas).
3. **Código:** use grep/Glob nos pacotes de [[MC-mapa-do-codigo|MC]]; as constantes de negócio estão em [[RN-regras-de-negocio|RN]].
4. **Repositório legado** (somente leitura): `C:\Users\hgc9b\Downloads\cb-league-handoff\cb-league-legado` (commit `d5c5bda`).
5. **Transcrições de sessões anteriores** (JSONL), em `C:\Users\hgc9b\.claude\projects\C--Users-hgc9b-Downloads-cb-league-handoff\`: a sessão principal é `f3e9df88-bae5-4b63-af53-aa3a02ae3d55.jsonl` (32 MB); há mais quatro menores. Procure por palavra-chave (`grep -n` com contexto curto ou a ferramenta de busca em transcrições), nunca leia inteiro.
6. **Artefatos privados:** Estado https://claude.ai/artifact/GnD5FsQCne8GKyhxkcPhdv · Arquitetura https://claude.ai/artifact/WroKDfKXhiV7LnWTwCmPeP (abrir com a ferramenta Artifact, ação read).

## Regra de segurança — leia antes do nível 5
Duas transcrições (`00f2c5fe…` e `f3e9df88…`) contêm uma **chave de API colada pelo Bruno**. Nunca imprima, repita, copie ou salve linhas com `AIza`; ao buscar, exclua esse padrão. Por isso as transcrições **não** foram copiadas para o repositório. Ver [[S2-seguranca-de-chaves|S2]].

## Memória fora do repo
`C:\Users\hgc9b\.claude\projects\<pasta-da-sessão>\memory\` é por pasta de trabalho. Para a pasta `cbleague` foram copiadas as 4 notas CBLeague em 2026-11-05. O claude-mem estava sem login desde 2026-10-19 e **não tem nada que o vault não tenha**.

## Relacionados
- [[W2-antes-de-comecar-uma-sessao|W2]] · [[W1-como-o-bruno-trabalha|W1]]
