# ADR-006 — Big O medido empiricamente, nunca analisado estaticamente

**Status:** aceita · **Data:** 2026-08-18

## Contexto
A complexidade computacional é mecânica de jogo: ela entra na pontuação (termo `Q` da fórmula, PRD §9.2). Isso exige uma classificação em que o jogador confie.

## O problema com análise estática
Determinar a complexidade de um programa arbitrário é indecidível no caso geral. Heurísticas de contagem de laços aninhados erram de forma humilhante — um `for` que roda 3 vezes vira O(n). Um sistema que dá ou tira pontos com base numa heurística errada perde a confiança do usuário competitivo na primeira partida, e ele vai embora fazendo barulho.

## Decisão
Medição empírica por escalonamento de entrada:

1. executar a submissão contra baterias de tamanho `n, 2n, 4n, 8n, 16n`;
2. medir contagem de operações (Tier V, via evento `cost`) ou tempo de CPU (Tier J);
3. tomar a **mediana de 3 execuções**;
4. ajustar regressão em escala log-log;
5. classificar na classe mais próxima entre `O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(n³) < O(2ⁿ)`.

**Se R² < 0,90 ou as medições divergirem além de 20%, a classe é declarada `indeterminada`, `Q` recebe o valor neutro 0,5, e a UI informa isso ao jogador.**

## Consequências
+ Tem uma propriedade que a análise estática nunca terá: **quando não sabe, sabe que não sabe**.
+ No Tier V a medição é exata e livre de ruído de máquina — `cost` conta operações, não milissegundos.
+ É auditável: o jogador vê a curva medida.
− No Tier J há ruído de máquina. É precisamente por isso que a regra de indeterminação existe.
− Custa execuções extras por submissão. Aceitável: só roda em submissão pontuada, não em cada execução de aprendizado.

## Regra derivada
`Q` jamais responde por mais de 55% do score. Uma solução assintoticamente ótima e absurdamente lenta na prática não vence uma solução boa nos dois eixos.
