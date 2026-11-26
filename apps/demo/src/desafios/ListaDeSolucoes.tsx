/**
 * A aba "soluções": o que outras pessoas publicaram no mural do servidor, e as
 * soluções de referência do CBLeague em cada linguagem.
 *
 * Cada solução abre ao clicar (o código não ocupa a aba inteira de uma vez) e
 * pode ser levada para o editor, para rodar e mexer. As de referência têm selo
 * próprio: misturar "o que alguém escreveu" com "o gabarito" confundiria quem
 * está comparando estilos.
 */
import { useState } from 'react';
import type { JSX } from 'react';

import type { IdDeLinguagem } from './juiz.js';
import { LINGUAGENS, linguagemDe } from './linguagens.js';
import type { EstadoDoMural } from './mural.js';

export interface ListaDeSolucoesProps {
  readonly estado: EstadoDoMural;
  readonly onRecarregar: () => void;
  readonly onAbrirNoEditor: (linguagem: IdDeLinguagem, codigo: string) => void;
}

export const quando = (iso: string): string =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function ListaDeSolucoes({ estado, onRecarregar, onAbrirNoEditor }: ListaDeSolucoesProps): JSX.Element {
  const [filtro, setFiltro] = useState<IdDeLinguagem | 'todas'>('todas');

  if (estado.fase === 'carregando') return <p className="problema-vazio" role="status">carregando as soluções…</p>;

  if (estado.fase === 'erro') {
    return (
      <div className="problema-vazio" role="alert">
        <p>{estado.mensagem}</p>
        <button type="button" className="botao" onClick={onRecarregar}>
          tentar de novo
        </button>
      </div>
    );
  }

  const visiveis = estado.solucoes.filter((s) => filtro === 'todas' || s.linguagem === filtro);
  const deGente = estado.solucoes.filter((s) => !s.referencia).length;

  return (
    <div className="solucoes">
      <div className="solucoes-topo">
        <label className="problema-nota">
          linguagem{' '}
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as IdDeLinguagem | 'todas')}>
            <option value="todas">todas</option>
            {LINGUAGENS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.rotulo}
              </option>
            ))}
          </select>
        </label>
        <span className="problema-nota">
          {deGente === 0 ? 'ninguém publicou ainda' : `${deGente} de outras pessoas`} · publique a sua pela aba submissões
        </span>
      </div>

      {visiveis.length === 0 && <p className="problema-vazio">nenhuma solução nesta linguagem</p>}

      <ul className="solucoes-lista">
        {visiveis.map((s) => (
          <li key={s.id}>
            <details className="solucao">
              <summary>
                <span className="solucao-autor">{s.autor}</span>
                {s.referencia && <span className="editorial-selo">referência</span>}
                <span className="solucao-meta">
                  {linguagemDe(s.linguagem).rotulo}
                  {!s.referencia && ` · ${quando(s.quando)}`}
                </span>
              </summary>
              <pre className="solucao-codigo">
                <code>{s.codigo}</code>
              </pre>
              <button type="button" className="botao" onClick={() => onAbrirNoEditor(s.linguagem, s.codigo)}>
                abrir no editor
              </button>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
