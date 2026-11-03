# ADR-017 — Sem P2P

**Data:** 2026-11-03 · **Estado:** **proposta**

## Contexto

Surgiu a ideia de usar P2P para dividir o custo de servidores com os usuários.
Ela tem duas leituras, avaliadas em `docs/arquitetura/ARQUITETURA.md` §7.

## Decisão

**Não usar P2P**, em nenhuma das duas leituras.

**A. P2P para o tráfego da partida (WebRTC entre os navegadores).** O tráfego de
uma partida é de ~50 KB. Em 5 mil partidas por dia são ~7,5 GB por mês — menos de
US$ 1 de saída de rede; mesmo com 10× mais partidas, cerca de US$ 7. Não há o
que dividir. Em troca, o P2P:

- tira do servidor a palavra final sobre o resultado, e **sem ela o ranking não é
  confiável** (a prática da indústria para jogos ranqueados é servidor
  autoritativo);
- expõe o endereço IP de cada jogador ao par (comportamento documentado do
  protocolo, RFC 8828);
- **não elimina o servidor**: entre ~8% e ~25% das conexões (faixa de blogs de
  fornecedores, não de medição pública rigorosa) precisam de retransmissão TURN,
  que é servidor e é tráfego pago;
- elimina o log reproduzível e a auditoria.

**B. Computação voluntária (usuários emprestam CPU para julgar código).** É onde a
economia seria real, e onde o risco é maior: executar código de terceiros na
máquina de quem não aceitou o risco; resultado que o voluntário pode forjar (a
defesa, replicar cada trabalho 2–3×, **apaga a economia**); casos ocultos
entregues ao voluntário; latência sem garantia. E o problema que ela resolveria é
pequeno (~1,4 vCPU médios na fase 2).

## Alternativas que reduzem custo sem abrir mão da integridade

Prática local gratuita no navegador (já é assim); cache por hash do código;
limite por conta; instâncias *spot* para os workers do juiz; escalar a zero fora
do horário de aula.

## Se a pergunta de fundo for "quem paga"

O P2P não a responde. Licença institucional, patrocínio e cosméticos conquistados
respondem — decisão de produto, fora desta ADR.

## Gatilho para reconsiderar

Nenhum que eu consiga imaginar. O único uso defensável seria distribuição de
ativos estáticos, e mesmo ele perde para uma CDN.
