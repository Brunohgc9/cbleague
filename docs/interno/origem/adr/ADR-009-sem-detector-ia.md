# ADR-009 — Não haverá classificador de "código escrito por IA"

**Status:** aceita · **Data:** 2026-08-18 · **Diverge do documento de idealização original**

## Contexto
O documento de idealização do projeto (repositório Gurizes) listava "IA que reconheça uso de IA nos algoritmos" como recurso do sistema. A preocupação por trás é legítima: uma plataforma competitiva de programação em 2026 será alvo de submissões geradas por modelo.

## Decisão
**Não construir classificador de código gerado por IA.**

Em vez disso, usar sinais comportamentais: colagem de bloco grande, tempo até a primeira execução incompatível com o tamanho do código, ausência de edição iterativa, e similaridade de código estilo MOSS/JPlag entre submissões.

**Esses sinais sinalizam para revisão humana. Nunca punem automaticamente (REG-25).**

## Justificativa
1. Detectores de texto e código gerados por IA têm taxa de falso positivo alta e mal caracterizada.
2. Os erros não são simétricos: um falso positivo pune um estudante real por algo que ele não fez — dano concreto e indefensável. Um falso negativo é um jogo perdido.
3. Um sistema que acusa injustamente perde legitimidade inteira, não parcialmente.
4. Sinais comportamentais são observáveis, explicáveis ao usuário, e declaráveis com antecedência.

## Consequências
+ Nenhum estudante é punido por um classificador que não sabe o que está fazendo.
+ Os sinais comportamentais servem também para calibrar dificuldade, não só para integridade.
− Alguma fração de submissões geradas por modelo vai passar. É o custo aceito conscientemente.

## Regra derivada (REG-28)
Antes de entrar na fila, o usuário vê e aceita quais sinais são coletados durante a partida. Transparência é requisito, não cortesia.
