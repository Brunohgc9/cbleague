/**
 * A coluna do problema, com as quatro abas do LeetCode: enunciado, editorial,
 * soluções (o mural do servidor) e as suas submissões.
 *
 * Tudo aberto desde o primeiro segundo — foi a escolha para esta página, como
 * no LeetCode. O enunciado continua sendo o que abre.
 *
 * As abas usam a gramática das de estrutura/memória/pilha (`.frentes`), para a
 * página ter um tipo de aba só.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { Editorial } from './Editorial.js';
import { Enunciado } from './Enunciado.js';
import type { IdDeLinguagem } from './juiz.js';
import { ListaDeSolucoes } from './ListaDeSolucoes.js';
import { MinhasSubmissoes } from './MinhasSubmissoes.js';
import { criarClienteDoMural, useMural, type ClienteDoMural } from './mural.js';
import type { MinhaSubmissao } from './submissoes.js';

type AbaDoProblema = 'enunciado' | 'editorial' | 'solucoes' | 'submissoes';

const ABAS: readonly { readonly id: AbaDoProblema; readonly rotulo: string }[] = [
  { id: 'enunciado', rotulo: 'enunciado' },
  { id: 'editorial', rotulo: 'editorial' },
  { id: 'solucoes', rotulo: 'soluções' },
  { id: 'submissoes', rotulo: 'submissões' },
];

const clientePadrao = criarClienteDoMural();

export interface PainelDoProblemaProps {
  readonly desafio: DesafioDeCodigo;
  readonly submissoes: readonly MinhaSubmissao[];
  readonly autor: string | undefined;
  readonly onAbrirNoEditor: (linguagem: IdDeLinguagem, codigo: string) => void;
  readonly cliente?: ClienteDoMural;
}

export function PainelDoProblema({
  desafio,
  submissoes,
  autor,
  onAbrirNoEditor,
  cliente = clientePadrao,
}: PainelDoProblemaProps): JSX.Element {
  const [aba, setAba] = useState<AbaDoProblema>('enunciado');
  const mural = useMural(desafio.id, aba === 'solucoes', cliente);

  const publicar = async (s: MinhaSubmissao): Promise<void> => {
    if (autor === undefined) throw new Error('entre com uma conta para publicar');
    await cliente.publicar(desafio.id, { autor, linguagem: s.linguagem, codigo: s.codigo });
    mural.recarregar();
  };

  return (
    <section className="desafio-problema">
      <div className="frentes" role="tablist" aria-label="sobre o problema">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            id={`aba-${a.id}`}
            aria-controls="painel-do-problema"
            className="frente"
            data-ativa={aba === a.id ? 'sim' : 'nao'}
            aria-selected={aba === a.id}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
            {a.id === 'submissoes' && submissoes.length > 0 && <span className="frente-dica">{submissoes.length}</span>}
          </button>
        ))}
      </div>

      <div id="painel-do-problema" role="tabpanel" aria-labelledby={`aba-${aba}`} className="desafio-problema-conteudo">
        {aba === 'enunciado' && <Enunciado desafio={desafio} />}
        {aba === 'editorial' && <Editorial desafio={desafio} />}
        {aba === 'solucoes' && (
          <ListaDeSolucoes estado={mural.estado} onRecarregar={mural.recarregar} onAbrirNoEditor={onAbrirNoEditor} />
        )}
        {aba === 'submissoes' && (
          <MinhasSubmissoes lista={submissoes} autor={autor} onAbrirNoEditor={onAbrirNoEditor} onPublicar={publicar} />
        )}
      </div>
    </section>
  );
}
