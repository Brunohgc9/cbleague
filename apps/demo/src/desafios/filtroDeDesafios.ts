/**
 * Filtrar, buscar e ordenar a lista de desafios — como a lista de problemas do
 * LeetCode. Puro de propósito: a tela só guarda o estado, e as regras são
 * testadas sem montar componente nenhum.
 */
import type { DesafioDeCodigo, Dificuldade } from '@cbleague/compete';

export type Ordem = 'padrao' | 'numero' | 'dificuldade-crescente' | 'dificuldade-decrescente' | 'titulo';
export type Situacao = 'todas' | 'resolvidas' | 'pendentes';

export interface Filtro {
  readonly busca: string;
  /** Todas as escolhidas precisam estar no desafio — escolher mais tags estreita a lista. */
  readonly tags: ReadonlySet<string>;
  /** Vazio é "qualquer dificuldade". */
  readonly dificuldades: ReadonlySet<Dificuldade>;
  readonly situacao: Situacao;
}

export const FILTRO_VAZIO: Filtro = { busca: '', tags: new Set(), dificuldades: new Set(), situacao: 'todas' };

export const NOME_DA_ORDEM: Readonly<Record<Ordem, string>> = {
  padrao: 'padrão',
  numero: 'número',
  'dificuldade-crescente': 'dificuldade: fácil → difícil',
  'dificuldade-decrescente': 'dificuldade: difícil → fácil',
  titulo: 'título (A–Z)',
};

const PESO: Readonly<Record<Dificuldade, number>> = { facil: 0, medio: 1, dificil: 2 };

/** Cada tag com quantos desafios a usam, da mais usada para a menos — a nuvem do topo. */
export function contarTags(desafios: readonly DesafioDeCodigo[]): readonly { readonly tag: string; readonly quantos: number }[] {
  const contagem = new Map<string, number>();
  for (const d of desafios) for (const t of d.tags) contagem.set(t, (contagem.get(t) ?? 0) + 1);
  return [...contagem]
    .map(([tag, quantos]) => ({ tag, quantos }))
    .sort((a, b) => b.quantos - a.quantos || a.tag.localeCompare(b.tag, 'pt-BR'));
}

/** Sem acento e em minúsculas: "busca binaria" acha "Busca binária". */
const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export function filtrar(
  desafios: readonly DesafioDeCodigo[],
  filtro: Filtro,
  resolvidos: ReadonlySet<string>,
): readonly DesafioDeCodigo[] {
  const termo = normalizar(filtro.busca.replace(/^#/, ''));

  return desafios.filter((d) => {
    if (termo !== '') {
      const onde = normalizar([d.titulo, String(d.numero), ...d.tags].join(' '));
      if (!onde.includes(termo)) return false;
    }
    for (const tag of filtro.tags) if (!d.tags.includes(tag)) return false;
    if (filtro.dificuldades.size > 0 && !filtro.dificuldades.has(d.dificuldade)) return false;
    if (filtro.situacao === 'resolvidas' && !resolvidos.has(d.id)) return false;
    if (filtro.situacao === 'pendentes' && resolvidos.has(d.id)) return false;
    return true;
  });
}

export function ordenar(desafios: readonly DesafioDeCodigo[], ordem: Ordem): readonly DesafioDeCodigo[] {
  const lista = [...desafios];
  if (ordem === 'numero') return lista.sort((a, b) => a.numero - b.numero);
  if (ordem === 'titulo') return lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  if (ordem === 'dificuldade-crescente') return lista.sort((a, b) => PESO[a.dificuldade] - PESO[b.dificuldade]);
  if (ordem === 'dificuldade-decrescente') return lista.sort((a, b) => PESO[b.dificuldade] - PESO[a.dificuldade]);
  return lista;
}

/** Quantos filtros estão ligados além da busca — o número no botão de filtrar. */
export function filtrosAtivos(filtro: Filtro): number {
  return filtro.tags.size + filtro.dificuldades.size + (filtro.situacao === 'todas' ? 0 : 1);
}
