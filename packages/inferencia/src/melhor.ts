/**
 * Qual instante representa "a estrutura que você construiu".
 *
 * A resposta óbvia — o último — está errada, e o caso que prova isso é o mais
 * comum de todos: numa solução de LeetCode a estrutura interessante é uma
 * **variável local dentro da função**. Quando o programa termina, aquele quadro
 * já morreu e a memória do módulo só tem o argumento e o resultado. Olhar o fim
 * mostraria a matriz que veio de presente no enunciado, e não o grafo que a
 * pessoa montou para resolvê-lo.
 *
 * Então a regra é outra: **a estrutura da solução é a mais rica que o programa
 * segurou em algum momento.** Este arquivo procura esse momento.
 *
 * ── Como se compara duas formas ────────────────────────────────────────────
 * Por especificidade primeiro, não por tamanho. Um grafo de três nós diz mais
 * sobre o que a pessoa fez do que um array de mil — o array quase sempre é a
 * entrada. Empatou na classe, ganha a confiança; empatou nas duas, ganha o
 * tamanho.
 */
import type { Execucao, Instante } from './executar.js';
import { inferir, type Inferencia } from './forma.js';

/**
 * O quanto cada classe **afirma**.
 *
 * As estruturas ligadas estão no topo porque são construídas de propósito;
 * matriz, sequência e mapa costumam ser a entrada ou um acumulador, e não a
 * ideia da solução.
 */
const PESO: Readonly<Record<string, number>> = {
  grafo: 9,
  dag: 8,
  'arvore-binaria': 7,
  arvore: 7,
  'lista-dupla': 6,
  'lista-circular': 6,
  lista: 5,
  matriz: 3,
  mapa: 2,
  sequencia: 1,
  indeterminada: 0,
};

export interface MelhorForma {
  readonly indice: number;
  readonly instante: Instante;
  readonly inferencia: Inferencia;
}

/** Teto de instantes analisados. Acima disso, amostra uniforme. */
const AMOSTRA = 140;

/**
 * Varre a linha do tempo e devolve o instante mais expressivo.
 *
 * Amostra uniformemente quando a execução é longa: classificar seiscentos
 * instantes a cada tecla digitada travaria a digitação, e uma amostra
 * uniforme não perde a estrutura — ela existe por muitos passos seguidos, não
 * por um só.
 */
export function melhorForma(execucao: Execucao): MelhorForma | null {
  const { instantes } = execucao;
  if (instantes.length === 0) return null;

  const passo = Math.max(1, Math.ceil(instantes.length / AMOSTRA));
  const indices: number[] = [];
  for (let i = 0; i < instantes.length; i += passo) indices.push(i);
  // O último entra sempre: é o estado de repouso, e é o que a tela mostra
  // quando nenhuma outra forma se destacou.
  const ultimo = instantes.length - 1;
  if (indices[indices.length - 1] !== ultimo) indices.push(ultimo);

  let melhor: MelhorForma | null = null;

  for (const i of indices) {
    const instante = instantes[i];
    if (instante === undefined) continue;
    const inferencia = inferir(instante.heap);
    if (melhor === null || ganha(inferencia, melhor.inferencia)) {
      melhor = { indice: i, instante, inferencia };
    }
  }

  return melhor;
}

function ganha(candidata: Inferencia, atual: Inferencia): boolean {
  const pesoA = PESO[candidata.classe] ?? 0;
  const pesoB = PESO[atual.classe] ?? 0;
  if (pesoA !== pesoB) return pesoA > pesoB;

  // Confiança só desempata com folga: 0,80 contra 0,79 é a mesma evidência, e
  // deixar isso decidir faria a tela trocar de instante a cada tecla.
  if (Math.abs(candidata.confianca - atual.confianca) > 0.1) {
    return candidata.confianca > atual.confianca;
  }

  return candidata.metricas.nos > atual.metricas.nos;
}
