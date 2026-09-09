/**
 * A pilha e a árvore de chamadas.
 *
 * Mostra os dois de uma vez, e é de propósito: a literatura de visualização de
 * recursão repete que as ferramentas mostram a **descida** e escondem a
 * **volta**, e é na volta que a recursão realmente acontece. Aqui a mesma
 * chamada aparece como um degrau na árvore e o valor devolvido volta a subir
 * por ela.
 *
 * O quadro que **recalculou** um subproblema é marcado. Não é decoração: é a
 * lição de memoização, e ela é visível antes de qualquer explicação — o aluno
 * vê a mesma caixa aparecer cinco vezes e pergunta sozinho.
 */
import type { JSX } from 'react';
import type { InferenciaDeRecursao } from '@cbleague/inferencia';

const NOME: Readonly<Record<string, string>> = {
  nenhuma: 'sem recursão',
  linear: 'recursão linear',
  'em-arvore': 'recursão em árvore',
  mutua: 'recursão mútua',
};

export interface PilhaProps {
  readonly recursao: InferenciaDeRecursao;
  /** Teto de quadros desenhados: fibonacci de 25 tem milhares. */
  readonly limite?: number;
  readonly className?: string;
}

export function Pilha({ recursao, limite = 120, className }: PilhaProps): JSX.Element {
  if (recursao.totalDeChamadas === 0) {
    return (
      <div className={`pilha pilha-vazia ${className ?? ''}`}>
        <p className="pilha-nada">nenhuma função foi chamada ainda</p>
      </div>
    );
  }

  const mostradas = recursao.chamadas.slice(0, limite);
  const cortou = recursao.chamadas.length > limite;

  return (
    <div className={`pilha ${className ?? ''}`} data-classe={recursao.classe}>
      <header className="pilha-selo">
        <span className="pilha-classe">{NOME[recursao.classe] ?? recursao.classe}</span>
        <span className="pilha-porque">{recursao.porque}</span>
      </header>

      <dl className="pilha-medidas">
        <Medida rotulo="chamadas" valor={recursao.totalDeChamadas} />
        <Medida rotulo="profundidade" valor={recursao.profundidadeMaxima} />
        <Medida rotulo="ramificação" valor={recursao.ramificacao.toFixed(1)} />
        <Medida
          rotulo="recalculados"
          valor={recursao.repetidos}
          alerta={recursao.repetidos > 0}
        />
      </dl>

      {recursao.repetidos > 0 && (
        <p className="pilha-aviso">
          {recursao.repetidos} chamada{recursao.repetidos === 1 ? '' : 's'} refizeram trabalho já
          feito. Guardar o resultado de cada argumento resolve.
        </p>
      )}

      <ol className="pilha-arvore">
        {mostradas.map((c, i) => (
          <li
            key={`${c.funcao}-${c.argumentos}-${i}`}
            className="pilha-quadro"
            data-recalculado={c.recalculado ? 'sim' : 'nao'}
            data-folha={c.filhos === 0 ? 'sim' : 'nao'}
            style={{ '--nivel': String(c.profundidade) } as React.CSSProperties}
          >
            <span className="pilha-chamada">
              {c.funcao}
              <span className="pilha-args">({c.argumentos})</span>
            </span>
            {c.filhos === 0 && <span className="pilha-marca">caso-base</span>}
            {c.recalculado && <span className="pilha-marca pilha-marca-alerta">já resolvido</span>}
          </li>
        ))}
        {cortou && (
          <li className="pilha-quadro pilha-corte">
            e mais {recursao.chamadas.length - limite} quadros
          </li>
        )}
      </ol>
    </div>
  );
}

function Medida({
  rotulo,
  valor,
  alerta = false,
}: {
  rotulo: string;
  valor: string | number;
  alerta?: boolean;
}): JSX.Element {
  return (
    <div className="pilha-medida" data-alerta={alerta ? 'sim' : 'nao'}>
      <dt>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  );
}
