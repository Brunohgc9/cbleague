/**
 * Assistente de IA.
 *
 * ── A decisão que vem antes do modelo ──────────────────────────────────────
 *
 * A IA **não entra no caminho crítico da partida ranqueada**. Latência,
 * custo e não-determinismo são inaceitáveis onde o rating muda de valor: uma
 * partida precisa ser reproduzível a partir da semente, e uma resposta de
 * modelo não é. Então a IA age onde ela vale muito e não custa nada disso:
 * **depois da submissão** (revisão do código que você escreveu), **entre
 * partidas** (o que estudar em seguida) e **na narração** (comentário, nunca
 * decisão).
 *
 * ── O que está aqui ───────────────────────────────────────────────────────
 *
 * `AssistenteDeIA` é o contrato. `assistenteHeuristico` é a implementação que
 * roda hoje: análise estática de verdade sobre o código submetido — contagem
 * de laços aninhados, detecção de hash, de ordenação e de recursão — mais
 * regras sobre o desempenho da partida. Não é um modelo de linguagem, e a tela
 * diz isso com todas as letras.
 *
 * Trocar por um modelo real é escrever outro objeto que implementa a mesma
 * interface. Nada do resto do produto muda — e a revisão heurística continua
 * como resposta imediata enquanto o modelo pensa, que é o comportamento certo
 * de qualquer forma.
 */
import type { DesafioDeCodigo } from './desafios.js';
import type { PerfilDeJogador } from './jogadores.js';
import type { EstadoDoCompetidor, EventoDaPartida } from './partida.js';

export type Complexidade = 'O(1)' | 'O(log n)' | 'O(n)' | 'O(n log n)' | 'O(n²)' | 'O(n³)' | 'exponencial';

export interface ObservacaoDeCodigo {
  readonly tipo: 'elogio' | 'alerta' | 'sugestao';
  readonly texto: string;
  /** Linha do código a que a observação se refere, quando aplicável. */
  readonly linha?: number;
}

export interface RevisaoDeCodigo {
  readonly complexidadeEstimada: Complexidade;
  readonly complexidadeAlvo: Complexidade;
  readonly dentroDoAlvo: boolean;
  readonly observacoes: readonly ObservacaoDeCodigo[];
  /** Uma frase de resumo, do jeito que um monitor diria em pé ao lado. */
  readonly veredito: string;
  /** De onde veio a análise. A tela mostra isto — honestidade não é opcional. */
  readonly origem: 'heurística local' | 'modelo';
}

export interface Recomendacao {
  readonly padrao: string;
  readonly motivo: string;
  readonly acao: string;
  /** 1 = urgente. Ordena a lista. */
  readonly prioridade: number;
}

export interface AssistenteDeIA {
  readonly nome: string;
  /** Revisa o código submetido: complexidade, riscos e o que melhorar. */
  revisarCodigo(codigo: string, desafio: DesafioDeCodigo): RevisaoDeCodigo;
  /** Explica um erro de decisão mirando a intuição que falhou. */
  explicarErro(pergunta: string, escolhida: string, correta: string): string;
  /** O que estudar em seguida, a partir do desempenho por padrão. */
  recomendarEstudo(
    perfil: PerfilDeJogador,
    desempenho: ReadonlyMap<string, { acertos: number; erros: number }>,
  ): readonly Recomendacao[];
  /** Comentário de partida. Nunca decide nada — só narra. */
  narrar(
    placar: readonly EstadoDoCompetidor[],
    registro: readonly EventoDaPartida[],
    segundos: number,
  ): string;
}

// ── análise estática ────────────────────────────────────────────────────────

const ESCALA: readonly Complexidade[] = [
  'O(1)',
  'O(log n)',
  'O(n)',
  'O(n log n)',
  'O(n²)',
  'O(n³)',
  'exponencial',
];

function piorEntre(a: Complexidade, b: Complexidade): Complexidade {
  return ESCALA.indexOf(a) >= ESCALA.indexOf(b) ? a : b;
}

/** Profundidade máxima de laços aninhados, contando por indentação de blocos. */
function profundidadeDeLacos(codigo: string): { profundidade: number; linhaMaisFunda: number } {
  const linhas = codigo.split('\n');
  let atual = 0;
  let maxima = 0;
  let linhaMaisFunda = 0;
  const pilha: number[] = [];

  linhas.forEach((linha, indice) => {
    const semTexto = linha.replace(/["'].*?["']/g, '');
    const abre = (semTexto.match(/\{/g) ?? []).length;
    const fecha = (semTexto.match(/\}/g) ?? []).length;
    const ehLaco = /\b(for|while)\s*\(/.test(semTexto) || /\.(forEach|map|filter|reduce)\s*\(/.test(semTexto);

    if (ehLaco) {
      atual++;
      pilha.push(abre - fecha);
      if (atual > maxima) {
        maxima = atual;
        linhaMaisFunda = indice + 1;
      }
    }

    // Fechou mais chaves do que abriu: saiu de um bloco de laço.
    if (fecha > abre && pilha.length > 0) {
      pilha.pop();
      atual = Math.max(0, atual - 1);
    }
  });

  return { profundidade: maxima, linhaMaisFunda };
}

function ehRecursivo(codigo: string, nomeDaFuncao: string): boolean {
  const corpo = codigo.slice(codigo.indexOf('{'));
  return new RegExp(`\\b${nomeDaFuncao}\\s*\\(`).test(corpo);
}

function estimarComplexidade(codigo: string, desafio: DesafioDeCodigo): Complexidade {
  const { profundidade } = profundidadeDeLacos(codigo);
  const ordena = /\.sort\s*\(/.test(codigo);
  const recursivo = ehRecursivo(codigo, desafio.funcao);
  const memoriza = /(memo|cache|dp)\b/i.test(codigo) || /new (Map|Set|Array)\(/.test(codigo);

  let estimativa: Complexidade =
    profundidade >= 3 ? 'O(n³)' : profundidade === 2 ? 'O(n²)' : profundidade === 1 ? 'O(n)' : 'O(1)';

  if (ordena) estimativa = piorEntre(estimativa, 'O(n log n)');
  if (recursivo && !memoriza) estimativa = piorEntre(estimativa, 'exponencial');

  return estimativa;
}

const ALVO_POR_DESAFIO: Record<string, Complexidade> = {
  'duas-somas': 'O(n)',
  balanceado: 'O(n)',
  'melhor-lucro': 'O(n)',
  'maior-substring': 'O(n)',
  anagramas: 'O(n log n)',
  moedas: 'O(n²)',
  ilhas: 'O(n)',
  'contem-duplicado': 'O(n)',
  'busca-binaria': 'O(log n)',
  escadas: 'O(n)',
  'maior-soma': 'O(n)',
  'produto-exceto-si': 'O(n)',
  'mesclar-intervalos': 'O(n log n)',
  'palindromo-valido': 'O(n)',
  'anagrama-valido': 'O(n)',
  'mover-zeros': 'O(n)',
  'elemento-majoritario': 'O(n)',
  'mais-agua': 'O(n)',
  'soma-de-tres': 'O(n²)',
  'roubo-de-casas': 'O(n)',
  'busca-rotacionada': 'O(log n)',
  'agua-da-chuva': 'O(n)',
  'distancia-de-edicao': 'O(n²)',
  'prefixo-comum': 'O(n)',
  'sequencia-consecutiva': 'O(n)',
  'subarray-soma-k': 'O(n)',
  'temperaturas-diarias': 'O(n)',
  'janela-maxima': 'O(n)',
};

// ── a implementação que roda hoje ───────────────────────────────────────────

export const assistenteHeuristico: AssistenteDeIA = {
  nome: 'revisor heurístico',

  revisarCodigo(codigo, desafio) {
    const { profundidade, linhaMaisFunda } = profundidadeDeLacos(codigo);
    const estimada = estimarComplexidade(codigo, desafio);
    const alvo = ALVO_POR_DESAFIO[desafio.id] ?? 'O(n)';
    const dentroDoAlvo = ESCALA.indexOf(estimada) <= ESCALA.indexOf(alvo);

    const observacoes: ObservacaoDeCodigo[] = [];
    const usaHash = /new (Map|Set)\(/.test(codigo) || /\{\s*\}/.test(codigo);
    const usaSort = /\.sort\s*\(/.test(codigo);
    const recursivo = ehRecursivo(codigo, desafio.funcao);

    if (profundidade >= 2) {
      observacoes.push({
        tipo: 'alerta',
        texto: `laços aninhados em ${profundidade} níveis — é daqui que vem a estimativa de ${estimada}`,
        linha: linhaMaisFunda,
      });
    }

    if (usaHash) {
      observacoes.push({
        tipo: 'elogio',
        texto: 'usa estrutura de acesso constante (Map/Set) — é o que troca varredura por consulta',
      });
    }

    if (usaSort && !dentroDoAlvo) {
      observacoes.push({
        tipo: 'sugestao',
        texto: 'a ordenação impõe um piso de O(n log n); contar ocorrências costuma resolver em O(n)',
      });
    }

    if (recursivo && !/(memo|cache|dp)\b/i.test(codigo)) {
      observacoes.push({
        tipo: 'alerta',
        texto: 'recursão sem memo: subproblemas repetidos vão ser recalculados',
      });
    }

    if (!dentroDoAlvo) {
      observacoes.push({
        tipo: 'sugestao',
        texto: `o alvo deste problema é ${alvo}. ${desafio.dica}`,
      });
    }

    if (codigo.split('\n').filter((linha) => linha.trim() !== '').length > 30) {
      observacoes.push({
        tipo: 'sugestao',
        texto: 'a solução está longa para o problema; costuma haver um caminho mais direto',
      });
    }

    if (observacoes.length === 0) {
      observacoes.push({
        tipo: 'elogio',
        texto: 'nada a apontar: estrutura direta e dentro do alvo de complexidade',
      });
    }

    return {
      complexidadeEstimada: estimada,
      complexidadeAlvo: alvo,
      dentroDoAlvo,
      observacoes,
      veredito: dentroDoAlvo
        ? `Passou e está em ${estimada} — dentro do alvo.`
        : `Passou, mas em ${estimada}; dá para chegar a ${alvo}.`,
      origem: 'heurística local',
    };
  },

  explicarErro(pergunta, escolhida, correta) {
    return (
      `Você respondeu "${escolhida}" para "${pergunta}". A resposta é "${correta}". ` +
      'O caminho para não errar de novo é olhar o que o problema pede de garantia: ' +
      'estrutura se escolhe pela operação que precisa ser barata, não pela que parece familiar.'
    );
  },

  recomendarEstudo(perfil, desempenho) {
    const recomendacoes: Recomendacao[] = [];

    for (const [padrao, { acertos, erros }] of desempenho) {
      const total = acertos + erros;
      if (total === 0) continue;
      const taxa = acertos / total;

      if (taxa < 0.6) {
        recomendacoes.push({
          padrao,
          motivo: `${erros} erro(s) em ${total} tentativa(s) neste padrão`,
          acao: `abra a visualização de ${padrao} no modo aprender e rode passo a passo antes da próxima partida`,
          prioridade: 1 + taxa,
        });
      }
    }

    if (recomendacoes.length === 0) {
      const proximo = perfil.rating.rating < 1400 ? 'árvore' : perfil.rating.rating < 1900 ? 'grafo' : 'programação dinâmica';
      recomendacoes.push({
        padrao: proximo,
        motivo: 'nenhum padrão travou nesta partida',
        acao: `subir de faixa costuma passar por ${proximo} — é o próximo degrau para o seu rating`,
        prioridade: 3,
      });
    }

    return recomendacoes.sort((a, b) => a.prioridade - b.prioridade).slice(0, 3);
  },

  // A narração passou a falar a língua do placar novo: casos que passaram,
  // não pontos. "Lidera por 200" não dizia nada sobre o problema; "passou 5 de
  // 7" diz exatamente onde o adversário está.
  narrar(placar, registro, segundos) {
    const vivos = placar.filter((quem) => quem.vivo);
    const ordenados = [...placar].sort(
      (a, b) => b.casosPassados - a.casosPassados || a.tentativas - b.tentativas,
    );
    const lider = ordenados[0];
    const segundo = ordenados[1];
    const eu = placar[0];

    if (eu !== undefined && eu.blocosDePe !== undefined && eu.blocosDePe > 0 && eu.blocosDePe <= 3) {
      return `A torre de ${eu.perfil.nome} está em ${eu.blocosDePe} bloco(s). Mais um caso do adversário encerra.`;
    }

    // Só os últimos 12 segundos: narração que comenta algo de dois minutos
    // atrás soa como locutor que não está vendo o jogo.
    //
    // E dentro da janela a escolha é por **relevância**, não pelo último
    // evento da lista. Toda submissão que avança empilha um `submissao` depois
    // dos `caso-passou` dela; pegar o último faria a narração anunciar "houve
    // uma submissão" justamente quando havia um caso novo para contar.
    const janela = registro.filter((e) => segundos - e.em < 12);
    const nome = (id: string) => placar.find((c) => c.perfil.id === id)?.perfil.nome ?? id;

    const caiu = [...janela].reverse().find((e) => e.tipo === 'caiu');
    if (caiu?.tipo === 'caiu') {
      const quantos = vivos.length === 1 ? 'Resta 1' : `Restam ${vivos.length}`;
      return `${nome(caiu.quem)} ficou sem torre. ${quantos} de pé.`;
    }

    const passou = [...janela].reverse().find((e) => e.tipo === 'caso-passou');
    if (passou?.tipo === 'caso-passou') {
      if (passou.total - passou.indice === 1) return `${nome(passou.quem)} está a um caso de fechar.`;
      return `${nome(passou.quem)} passou o caso ${passou.indice} de ${passou.total}.`;
    }

    const parada = [...janela].reverse().find((e) => e.tipo === 'submissao' && !e.avancou);
    if (parada?.tipo === 'submissao') {
      // Sem tom de reprovação: o P1 diz que errar abre a explicação, e a
      // narração é parte da tela que a pessoa está lendo quando erra.
      return `${nome(parada.quem)} submeteu sem avançar — o placar não cai, o tempo é que anda.`;
    }

    if (lider !== undefined && segundo !== undefined) {
      const diferenca = lider.casosPassados - segundo.casosPassados;
      if (diferenca === 0) {
        return `Empate em ${lider.casosPassados} de ${lider.totalDeCasos}. O próximo caso abre vantagem.`;
      }
      return `${lider.perfil.nome} lidera ${lider.casosPassados} a ${segundo.casosPassados}.`;
    }

    return 'Partida começando.';
  },
};

/** O assistente em uso. Trocar por um modelo é trocar esta constante. */
export const assistente: AssistenteDeIA = assistenteHeuristico;
