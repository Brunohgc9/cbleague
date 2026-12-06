---
id: S2
tipo: trabalho
area: trabalho
status: vigente
prioridade: alta
depende_de: []
arquivos: []
verificado: 2026-11-03
---
# S2 — Chaves de API nunca vêm do chat

**Resumo:** O Bruno já colou uma chave do Gemini no chat.

O Bruno já colou uma chave do Gemini no chat. **Nunca usar, repetir ou gravar no código uma credencial vinda da conversa.** Caminho construtivo: ele exporta `GEMINI_API_KEY` no ambiente (`setx GEMINI_API_KEY "..."`), o backend lê de lá. Chave em frontend é pública. Em atividades acadêmicas, a chave fica num campo da página, nunca no código entregue. Dê o comando e siga; não repita o argumento.

## Relacionados
- [[P6-gemini-real|P6]]
- [[S1-ia-so-para-exibir|S1]]
