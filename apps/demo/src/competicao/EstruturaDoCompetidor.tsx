/**
 * O que o competidor está construindo — o rótulo, nunca o código.
 *
 * ── Por que este pedaço de tela existe ─────────────────────────────────────
 *
 * Num placar comum você vê que o adversário está ganhando. Aqui você vê **por
 * quê**: ele está montando um mapa enquanto você percorre dois laços aninhados.
 * É a informação que transforma a derrota em aula — e é a única coisa deste
 * produto que não dá para copiar olhando a tela de outro, porque ela não vem do
 * código, vem da **execução**.
 *
 * ── O que ele nunca mostra ────────────────────────────────────────────────
 *
 * Nenhum trecho do código do adversário. O `CLAUDE.md` proíbe, e o rótulo
 * respeita a proibição por construção: "árvore binária, 0,82" não reconstrói
 * solução nenhuma. É essa a diferença entre espiar e saber o que o outro está
 * construindo.
 *
 * ── Os dois estados, e o segundo é o que custa ────────────────────────────
 *
 * Com evidência, o rótulo aparece. **Sem evidência, ele some** — não vira
 * "desconhecido", não vira traço, não ocupa lugar. Uma tela que mostra
 * "indeterminada" a cada submissão ensina a ignorar aquele canto, e aí quando a
 * estrutura aparecer de verdade ninguém olha. Abaixo de 0,5 de confiança o
 * rótulo aparece mas **não afirma**: diz "parece", porque é o que a inferência
 * tem.
 */
import type { JSX } from 'react';
import type { EstruturaLida } from '@cbleague/compete';
import { Sprite, estrutura as spriteDeEstrutura } from '@cbleague/pixel';

/** Abaixo disto a inferência mostra, mas não afirma. É o corte da ADR-010. */
const AFIRMA = 0.5;

/** `Classe` da inferência → nome em português. */
const NOME: Record<string, string> = {
  sequencia: 'sequência',
  matriz: 'matriz',
  mapa: 'mapa',
  lista: 'lista',
  'lista-dupla': 'lista dupla',
  'lista-circular': 'lista circular',
  'arvore-binaria': 'árvore binária',
  arvore: 'árvore',
  dag: 'DAG',
  grafo: 'grafo',
  indeterminada: 'indeterminada',
};

/**
 * `Classe` da inferência → nome do sprite.
 *
 * São dois vocabulários diferentes de propósito: a inferência classifica o que
 * a execução **construiu** (dez classes, incluindo `dag` e `lista-circular`),
 * e o atlas desenha as oito famílias do catálogo. Mapear aqui é mais honesto
 * que forçar um dos dois a falar a língua do outro — `dag` e `grafo` dividem o
 * ícone porque a diferença entre eles é o ciclo, que o rótulo escrito já diz.
 */
const SPRITE: Record<string, string> = {
  sequencia: 'array',
  matriz: 'matriz',
  mapa: 'hash map',
  lista: 'lista ligada',
  'lista-dupla': 'lista ligada',
  'lista-circular': 'lista ligada',
  'arvore-binaria': 'árvore',
  arvore: 'árvore',
  dag: 'grafo',
  grafo: 'grafo',
};

export interface EstruturaDoCompetidorProps {
  readonly estrutura: EstruturaLida | null;
  /** `true` no seu cartão: muda o texto de "está montando" para "você montou". */
  readonly seu?: boolean;
}

export function EstruturaDoCompetidor({
  estrutura,
  seu = false,
}: EstruturaDoCompetidorProps): JSX.Element | null {
  // Sem evidência não há rótulo. `indeterminada` é o mesmo caso: a inferência
  // rodou e não achou estrutura, e anunciar isso é ruído com nome técnico.
  if (estrutura === null || estrutura.classe === 'indeterminada') return null;

  const afirma = estrutura.confianca >= AFIRMA;
  const nome = NOME[estrutura.classe] ?? estrutura.classe;
  const quem = seu ? 'você está montando' : 'está montando';

  return (
    <span
      className="competidor-estrutura"
      data-afirma={afirma ? 'sim' : 'nao'}
      title={`${Math.round(estrutura.confianca * 100)}% de confiança — inferido da execução, não do código`}
      aria-label={`${quem} ${afirma ? '' : 'o que parece ser '}${nome}`}
    >
      <Sprite desenho={spriteDeEstrutura(SPRITE[estrutura.classe] ?? 'array')} escala={1} />
      <span className="competidor-estrutura-nome">
        {afirma ? nome : `~ ${nome}`}
      </span>
    </span>
  );
}
