# Roadmap — 32 semanas

Cada fase tem uma **pergunta de saída**. Se a pergunta não for respondida, a fase não fecha, mesmo com o código escrito.

## Semestre 1 — Fundação e MVP

| Fase | Sem. | Entregas | Pergunta de saída |
|---|---|---|---|
| **F0** Fundação | 1-2 | Monorepo, CI, ADR-000, ambiente, esqueleto do DS, contrato de tipos do trace | O time inteiro roda o projeto localmente e o CI está verde? |
| **F1** Design System | 2-5 *(paralelo)* | Tokens, componentes base, movimento, som, **uma tela ao pixel final** | Um componente novo é montado sem inventar nenhum valor solto? |
| **F2** Motor de trace | 3-8 | `core`: eventos, gravador, timeline, layouts grid/lista/árvore, SVG, springs. Prova com bubble sort, inserção em BST e DFS | **Os 3 rodam no mesmo motor sem gambiarra?** |
| **F3** Camada pedagógica | 7-10 | `predict`, `invariant`, `say`, `cost`; PRIMM; entrada editável; replay por URL | Uma lição funciona ponta a ponta e alguém de fora aprende com ela? |
| **F4** Módulo 0 | 9-12 | As 6 lições da notional machine + teste com ≥8 pessoas reais | Alguém que não entendia cópia vs. referência passou a entender? |
| **F5** Editor + execução | 10-13 | CodeMirror 6, Tier V (Pyodide + QuickJS), Tier J (juiz, 8 linguagens), diff de trace | Código errado gera visualização parcial útil em vez de tela quebrada? |
| **F6** Speed Code | 12-14 | Realtime, matchmaking, cronômetro autoritativo, reconexão, Glicko-2, resultado auditável | Duas pessoas em redes diferentes jogam uma partida inteira, uma cai no meio, e o resultado é correto e explicável? |
| **▶ R1** | **14** | **MVP — entrega do semestre 1** | |

## Semestre 2 — Produto

| Fase | Sem. | Entregas | Pergunta de saída |
|---|---|---|---|
| **F7** Escala de conteúdo | 15-20 | Trilhas 2-4, +12 algoritmos, +70 desafios, trilhas por lente | O custo por algoritmo caiu para ≤3h e está medido? |
| **F8** Retenção | 17-22 | FSRS sobre padrões, sessão diária, problema-impostor, andaime adaptativo | A revisão traz a pessoa de volta sem que o streak seja o motivo? |
| **F9** Modo LeetCode | 20-24 | Modo completo, medição empírica de Big O, painel de complexidade | Um jogador audita a própria pontuação e concorda com ela? |
| **F10** Ranking | 22-26 | Ligas, divisões, leaderboards, conquistas, streak, domínio | O ranking é explicável e resiste a tentativa de farm? |
| **▶ R2** | **26** | **V1 público** | |
| **F11** Trick Towers | 25-30 | Torre, blocos, ataques, habilidades, sincronia autoritativa | A torre nunca diverge visualmente do estado do servidor? |
| **F12** Eventos dinâmicos | 29-31 | Catálogo, seletor determinístico, orçamento de impacto, auditoria | A partida é reproduzível a partir do log de eventos? |
| **F13** Validação e polimento | 30-32 | Estudo A/B, som, microinterações, performance, a11y final, docs | A hipótese pedagógica se confirmou? |
| **▶ R3** | **32** | **V2 — entrega final** | |

## Marcos de risco — datas em que se decide algo

| Sem. | Decisão forçada |
|---|---|
| **8** | Se os 3 algoritmos de prova exigiram código especial, **parar e refazer o vocabulário de eventos**. Refazer aqui custa 2 semanas; na semana 24 custa o projeto |
| **13** | Se o juiz não estiver seguro, **cortar Tier J para 3 linguagens** (Python, C, Java) e entregar o MVP assim. Segurança não negocia com escopo |
| **20** | Se o custo por algoritmo estiver acima de 6h, **congelar o catálogo** e investir em ferramenta de autoria |
| **26** | Se R2 não estiver estável, **Trick Towers sai** e F11-F12 viram polimento. Decidido agora, sem drama depois |
