/**
 * A barra de cima da lista: busca, e ao lado os botões de ordenar e filtrar —
 * a mesma disposição da lista de problemas do LeetCode.
 *
 * Os menus fecham com clique fora ou Esc. O Esc para aqui: sem isso, ele
 * subiria até o atalho global de "voltar" (`casca/atalhos.ts`) e fechar o menu
 * tiraria a pessoa da página.
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX, ReactNode } from 'react';
import type { Dificuldade } from '@cbleague/compete';

import { NOME_DA_ORDEM, filtrosAtivos, type Filtro, type Ordem, type Situacao } from './filtroDeDesafios.js';

function MenuSuspenso({
  rotulo,
  icone,
  selo,
  children,
}: {
  readonly rotulo: string;
  readonly icone: ReactNode;
  readonly selo?: number;
  readonly children: ReactNode;
}): JSX.Element {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent): void => {
      if (raiz.current !== null && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  return (
    <div
      className="menu-suspenso"
      ref={raiz}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && aberto) {
          e.stopPropagation();
          setAberto(false);
        }
      }}
    >
      <button
        type="button"
        className="filtros-botao"
        aria-label={rotulo}
        title={rotulo}
        aria-expanded={aberto}
        aria-haspopup="true"
        onClick={() => setAberto((a) => !a)}
      >
        <span aria-hidden="true">{icone}</span>
        {selo !== undefined && selo > 0 && <span className="filtros-selo">{selo}</span>}
      </button>
      {aberto && <div className="menu-suspenso-painel">{children}</div>}
    </div>
  );
}

/** O funil do botão de filtrar — não há glifo de funil confiável em todas as fontes. */
function Funil(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M2 3h12l-4.5 5.5V13l-3-1.5V8.5Z" />
    </svg>
  );
}

const DIFICULDADES: readonly { readonly id: Dificuldade; readonly rotulo: string }[] = [
  { id: 'facil', rotulo: 'fácil' },
  { id: 'medio', rotulo: 'médio' },
  { id: 'dificil', rotulo: 'difícil' },
];

const SITUACOES: readonly { readonly id: Situacao; readonly rotulo: string }[] = [
  { id: 'todas', rotulo: 'todas' },
  { id: 'resolvidas', rotulo: 'resolvidas' },
  { id: 'pendentes', rotulo: 'não resolvidas' },
];

export interface BarraDeFiltrosProps {
  readonly filtro: Filtro;
  readonly ordem: Ordem;
  readonly onFiltro: (filtro: Filtro) => void;
  readonly onOrdem: (ordem: Ordem) => void;
}

export function BarraDeFiltros({ filtro, ordem, onFiltro, onOrdem }: BarraDeFiltrosProps): JSX.Element {
  const alternarDificuldade = (d: Dificuldade): void => {
    const novas = new Set(filtro.dificuldades);
    if (novas.has(d)) novas.delete(d);
    else novas.add(d);
    onFiltro({ ...filtro, dificuldades: novas });
  };

  return (
    <div className="filtros-barra">
      <label className="filtros-busca">
        <span aria-hidden="true">⌕</span>
        <input
          type="search"
          placeholder="buscar desafios"
          aria-label="buscar desafios por título, número ou tag"
          value={filtro.busca}
          onChange={(e) => onFiltro({ ...filtro, busca: e.target.value })}
        />
      </label>

      <MenuSuspenso rotulo={`ordenar: ${NOME_DA_ORDEM[ordem]}`} icone="⇅" selo={ordem === 'padrao' ? 0 : 1}>
        <p className="menu-suspenso-titulo">ordenar por</p>
        {(Object.keys(NOME_DA_ORDEM) as Ordem[]).map((o) => (
          <label key={o} className="menu-suspenso-opcao">
            <input type="radio" name="ordem" checked={ordem === o} onChange={() => onOrdem(o)} />
            {NOME_DA_ORDEM[o]}
          </label>
        ))}
      </MenuSuspenso>

      <MenuSuspenso rotulo="filtrar" icone={<Funil />} selo={filtrosAtivos(filtro)}>
        <p className="menu-suspenso-titulo">dificuldade</p>
        {DIFICULDADES.map((d) => (
          <label key={d.id} className="menu-suspenso-opcao" data-nivel={d.id}>
            <input type="checkbox" checked={filtro.dificuldades.has(d.id)} onChange={() => alternarDificuldade(d.id)} />
            {d.rotulo}
          </label>
        ))}
        <p className="menu-suspenso-titulo">situação</p>
        {SITUACOES.map((s) => (
          <label key={s.id} className="menu-suspenso-opcao">
            <input
              type="radio"
              name="situacao"
              checked={filtro.situacao === s.id}
              onChange={() => onFiltro({ ...filtro, situacao: s.id })}
            />
            {s.rotulo}
          </label>
        ))}
      </MenuSuspenso>
    </div>
  );
}
