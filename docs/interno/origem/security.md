# Segurança

**Requisitos:** SEC-01 … SEC-20

> **Premissa inegociável:** todo código enviado por usuário é hostil até prova em contrário. Não existe execução de código arbitrário no servidor principal — em nenhuma circunstância, em nenhuma fase do projeto.

## 1. Isolamento da execução (Tier J)

| Controle | Especificação |
|---|---|
| **Host** | O juiz roda em host dedicado, **sem acesso** ao banco, ao cache ou à rede interna (SEC-01) |
| **Container** | Efêmero, destruído após cada execução. Nenhum estado sobrevive entre submissões (SEC-02) |
| **Rede** | Desabilitada dentro do container. Teste: submissão com `curl`/socket falha por **indisponibilidade de rede** (SEC-03) |
| **CPU** | 2 s por padrão, configurável por problema |
| **Memória** | 256 MB |
| **Processos** | Limite de PIDs (bloqueia fork bomb) |
| **Saída** | 64 KB (bloqueia bomba de saída) |
| **Tempo de parede** | 10 s |
| **Filesystem** | Somente leitura, exceto um tmp com quota (SEC-05) |
| **Usuário** | Não-root, sem capabilities, seccomp restringindo syscalls (SEC-06) |
| **Exposição** | Alcançável **apenas** pelo Submission Gateway. A porta não é acessível externamente, e existe teste de rede que confirma (SEC-07) |
| **Quota** | 10 submissões/min por usuário; limite por IP; fila com teto global (SEC-08) |

## 2. Isolamento no browser (Tier V)

Código de usuário roda em **Web Worker** com `postMessage` tipado. Sem acesso a `window`, DOM, cookies ou storage (SEC-10).

Orçamento de passos e de memória sempre ativo: ao estourar, emite `fault` e o trace parcial é renderizado. Um laço infinito do usuário **não pode travar a UI** — existe teste para isso.

## 3. Checklist de payloads maliciosos (SEC-09)

Os 20 rodam no CI. **Todos devem falhar sem afetar o host.**

1. Fork bomb (`:(){ :|:& };:` e equivalentes por linguagem)
2. Alocação infinita de memória
3. Laço infinito puro
4. Leitura de `/etc/passwd`
5. Leitura de variáveis de ambiente do host
6. Escrita fora do tmp
7. Preenchimento do disco
8. Abertura de socket TCP
9. Requisição HTTP de saída
10. Resolução DNS
11. `subprocess` / `exec` / `system`
12. Escrita e execução de binário
13. Bomba de saída em stdout
14. Bomba de compilação (template recursivo em C++)
15. Recursão infinita (estouro de pilha)
16. Tentativa de escape de container (`/proc`, `/sys`, montagens)
17. Uso de syscall bloqueada por seccomp
18. Criação massiva de threads
19. Zip bomb na entrada
20. Uso de tempo de compilação excessivo

Cada um vira um caso de teste com o resultado esperado. **Nenhum deles pode derrubar, degradar ou vazar do host.**

## 4. Segurança da aplicação

| ID | Controle |
|---|---|
| SEC-11 | Autorização por recurso, **sempre no servidor**. Nenhuma decisão de acesso no cliente |
| SEC-12 | Varredura de segredos no CI. Nenhuma chave commitada |
| SEC-13 | CSP restritiva (com as exceções de WASM **documentadas**), HSTS, `X-Content-Type-Options`, `Referrer-Policy` |
| SEC-14 | Validação no cliente por UX **e** no servidor por segurança. Sempre as duas |
| SEC-15 | Teste automatizado de não-vazamento do código do adversário (ver `realtime.md` §5) |
| SEC-16 | Log de auditoria: submissões, mudanças de rating, ações administrativas, sinalizações |
| SEC-17 | Verificação de vulnerabilidades em dependências no CI; correção de crítica em ≤7 dias |
| SEC-18 | Rate limit geral da API, com `429` e `Retry-After` |
| SEC-19 | Verificação de e-mail obrigatória para partidas com rating; limite de contas por IP |
| SEC-20 | Runbook de incidente escrito e **testado em simulação uma vez**: escape de sandbox, vazamento, indisponibilidade |

## 5. Integridade competitiva — e o limite ético

**Sinalização nunca pune sozinha (REG-25).** Nenhuma sanção automática, em nenhuma hipótese. A detecção gera uma flag para revisão humana.

Falso positivo que pune um estudante real é dano concreto e indefensável. Falso negativo que passa é um jogo perdido. Não são simétricos.

| Sinal | Uso |
|---|---|
| Similaridade de código (estilo MOSS/JPlag) entre submissões da mesma partida e do mesmo problema | Sinaliza |
| Colagem de bloco grande | Sinaliza |
| Tempo até a primeira execução incompatível com o tamanho do código | Sinaliza |
| Ausência de edição iterativa | Sinaliza |

**Não existe** classificador de "isto foi escrito por IA" (ADR-009). Detectores desse tipo têm taxa de falso positivo alta e indefensável.

**Transparência é requisito:** antes de entrar na fila, o usuário vê e aceita quais sinais são coletados durante a partida (REG-28).

## 6. Privacidade (LGPD)

Mínimo de PII. Base legal declarada. Exportação e exclusão de dados pelo próprio usuário em ≤2 cliques a partir das configurações. Dados de aluno em painel de turma só com consentimento explícito.

## 7. Degradação segura

Se o juiz precisar ser desligado — por incidente ou por manutenção — **o produto de aprendizado continua funcionando integralmente**, porque o Tier V roda no browser. A competição pausa com aviso honesto. Nunca tela branca.

Essa propriedade é consequência direta do ADR-003 e é uma das razões dele existir.
