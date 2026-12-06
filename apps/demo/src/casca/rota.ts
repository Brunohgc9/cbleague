/**
 * O roteador.
 *
 * Cinquenta linhas em vez de uma dependência, e não por avareza: o produto tem
 * cinco rotas e uma delas leva um id. Um roteador de verdade traz resolução
 * aninhada, carregamento assíncrono e transições que nada aqui usa — e traria
 * junto a decisão de qual, que é uma ADR inteira para resolver um `switch`.
 *
 * Usa `hash` porque a demo é servida como arquivo estático: sem servidor para
 * reescrever caminho, `/desafios/duas-somas` daria 404 num recarregamento, e a
 * primeira coisa que alguém faz com um link de problema é recarregar.
 */
import { useEffect, useState } from 'react';

export type Rota =
  | { readonly nome: 'inicio' }
  | { readonly nome: 'aprender'; readonly estrutura?: string; readonly algoritmo?: string }
  | { readonly nome: 'competir' }
  | { readonly nome: 'desafios' }
  | { readonly nome: 'desafio'; readonly id: string }
  | { readonly nome: 'historico' };

export const INICIO: Rota = { nome: 'inicio' };

/**
 * `decodeURIComponent` que não derruba a tela.
 *
 * O hash vem de fora: um link colado, um `%` perdido. A função nativa lança
 * `URIError` num `%` malformado, e como `lerRota` roda durante o render, uma
 * exceção aqui vira tela branca — para um erro que só significa "esse link não
 * existe".
 */
function decodificar(texto: string): string {
  try {
    return decodeURIComponent(texto);
  } catch {
    return texto;
  }
}

/** Texto do hash → rota. Desconhecido cai no início em vez de tela branca. */
export function lerRota(hash: string): Rota {
  const limpo = hash.replace(/^#\/?/, '').trim();
  if (limpo === '') return INICIO;

  // Todos os segmentos de uma vez. A versão anterior desestruturava só dois
  // (`[area, resto]`) e depois fazia `resto.split('/')` — mas `resto` já era o
  // segundo segmento, sem barra nenhuma. O algoritmo nunca era lido: a URL
  // `#/aprender/array/insertion-sort` escrevia o hash certo e, ao recarregar,
  // a tela mostrava a lição padrão. Todo link de lição compartilhado abria a
  // lição errada, sem erro em lugar nenhum.
  const [area = '', primeiro = '', segundo = ''] = limpo.split('/');

  if (area === 'aprender') {
    const estruturaVal = decodificar(primeiro);
    const algoritmoVal = decodificar(segundo);
    return {
      nome: 'aprender',
      ...(estruturaVal !== '' ? { estrutura: estruturaVal } : {}),
      ...(algoritmoVal !== '' ? { algoritmo: algoritmoVal } : {}),
    };
  }
  if (area === 'competir') return { nome: 'competir' };
  if (area === 'historico') return { nome: 'historico' };
  if (area === 'desafios') {
    // O id é tudo depois de `desafios/`, para não depender de ele não ter barra.
    const id = decodificar(limpo.slice('desafios/'.length));
    return primeiro === '' ? { nome: 'desafios' } : { nome: 'desafio', id };
  }
  return INICIO;
}

/** Rota → texto do hash. Uma função só, para os dois lados nunca divergirem. */
export function escreverRota(rota: Rota): string {
  if (rota.nome === 'inicio') return '#/';
  if (rota.nome === 'desafio') return `#/desafios/${encodeURIComponent(rota.id)}`;
  if (rota.nome === 'aprender') {
    if (rota.estrutura !== undefined && rota.algoritmo !== undefined) {
      return `#/aprender/${encodeURIComponent(rota.estrutura)}/${encodeURIComponent(rota.algoritmo)}`;
    }
    return '#/aprender';
  }
  return `#/${rota.nome}`;
}

export function useRota(): [Rota, (rota: Rota) => void] {
  const [rota, setRota] = useState<Rota>(() =>
    lerRota(typeof window === 'undefined' ? '' : window.location.hash),
  );

  useEffect(() => {
    const aoMudar = (): void => setRota(lerRota(window.location.hash));
    // `hashchange` cobre o botão voltar do navegador, que é o caminho que a
    // pessoa usa para sair de um problema — e o único que um estado local
    // sozinho não atenderia.
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);

  const ir = (destino: Rota): void => {
    const novo = escreverRota(destino);
    if (window.location.hash === novo) return;
    window.location.hash = novo;
    setRota(destino);
  };

  return [rota, ir];
}
