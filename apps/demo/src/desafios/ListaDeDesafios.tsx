/**
 * O índice dos desafios, como a lista de problemas do LeetCode: a nuvem de
 * tags com quantos desafios cada uma tem, a busca e, ao lado dela, ordenar e
 * filtrar; à direita, quantos você já resolveu.
 *
 * O que ela mostra por problema é o que ajuda a escolher: número, título,
 * dificuldade e as etiquetas — e **nada** sobre qual estrutura resolve.
 * Adiantar isso na lista entregaria a resposta antes de a pessoa abrir o
 * enunciado, que é o contrário do que o produto faz.
 *
 * "Resolvido" é ter uma submissão aceita no histórico local (`submissoes.ts`).
 */
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { Sprite, estrutura } from '@cbleague/pixel';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { BarraDeFiltros } from './BarraDeFiltros.js';
import { FILTRO_VAZIO, contarTags, filtrar, ordenar, type Filtro, type Ordem } from './filtroDeDesafios.js';
import { lerSubmissoes } from './submissoes.js';

/** Ícone pela dificuldade, não pela estrutura — a estrutura é o exercício. */
const ICONE: Readonly<Record<string, string>> = {
  facil: 'array',
  medio: 'matriz',
  dificil: 'grafo',
};

export interface ListaDeDesafiosProps {
  readonly desafios: readonly DesafioDeCodigo[];
  readonly onAbrir: (id: string) => void;
}

export function ListaDeDesafios({ desafios, onAbrir }: ListaDeDesafiosProps): JSX.Element {
  const [filtro, setFiltro] = useState<Filtro>(FILTRO_VAZIO);
  const [ordem, setOrdem] = useState<Ordem>('padrao');

  // Lido ao abrir a lista: quem volta de um desafio resolvido já vê o ✓.
  const resolvidos = useMemo(
    () => new Set(desafios.filter((d) => lerSubmissoes(d.id).some((s) => s.veredito === 'aceito')).map((d) => d.id)),
    [desafios],
  );
  const tags = useMemo(() => contarTags(desafios), [desafios]);
  const visiveis = ordenar(filtrar(desafios, filtro, resolvidos), ordem);

  const alternarTag = (tag: string): void => {
    const novas = new Set(filtro.tags);
    if (novas.has(tag)) novas.delete(tag);
    else novas.add(tag);
    setFiltro({ ...filtro, tags: novas });
  };

  return (
    <div className="desafios">
      <header className="desafios-topo">
        <h1 className="desafios-titulo">DESAFIOS</h1>
        <p className="comentario">
          Só o enunciado. Você escreve a solução do seu jeito, e a tela descobre
          sozinha que estrutura você construiu.
        </p>
      </header>

      <div className="desafios-tags-nuvem" role="group" aria-label="filtrar por tag">
        {tags.map(({ tag, quantos }) => (
          <button
            key={tag}
            type="button"
            className="desafios-tag"
            aria-pressed={filtro.tags.has(tag)}
            onClick={() => alternarTag(tag)}
          >
            {tag} <span className="desafios-tag-conta">{quantos}</span>
          </button>
        ))}
      </div>

      <div className="desafios-controles">
        <BarraDeFiltros filtro={filtro} ordem={ordem} onFiltro={setFiltro} onOrdem={setOrdem} />
        <span className="desafios-progresso" aria-live="polite">
          {resolvidos.size}/{desafios.length} resolvidos
        </span>
      </div>

      {visiveis.length === 0 ? (
        <div className="desafios-vazio">
          <p>nenhum desafio com esses filtros</p>
          <button type="button" className="botao" onClick={() => setFiltro(FILTRO_VAZIO)}>
            limpar filtros
          </button>
        </div>
      ) : (
        <ul className="desafios-lista">
          {visiveis.map((d) => (
            <li key={d.id}>
              <button type="button" className="desafios-item" onClick={() => onAbrir(d.id)}>
                <span className="desafios-resolvido" aria-label={resolvidos.has(d.id) ? 'resolvido' : undefined}>
                  {resolvidos.has(d.id) ? '✓' : ''}
                </span>
                <span className="desafios-numero">#{d.numero}</span>
                <Sprite desenho={estrutura(ICONE[d.dificuldade] ?? 'array')} escala={1} />
                <span className="desafios-nome">{d.titulo}</span>
                <span className="desafios-tags comentario">{d.tags.join(' · ')}</span>
                <span className="desafios-dificuldade" data-nivel={d.dificuldade}>
                  {d.dificuldade}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
