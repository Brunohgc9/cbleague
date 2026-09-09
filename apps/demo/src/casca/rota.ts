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
  | { readonly nome: 'aprender' }
  | { readonly nome: 'competir' }
  | { readonly nome: 'desafios' }
  | { readonly nome: 'desafio'; readonly id: string };

export const INICIO: Rota = { nome: 'inicio' };

/** Texto do hash → rota. Desconhecido cai no início em vez de tela branca. */
export function lerRota(hash: string): Rota {
  const limpo = hash.replace(/^#\/?/, '').trim();
  if (limpo === '') return INICIO;

  const [area = '', id = ''] = limpo.split('/');
  if (area === 'aprender') return { nome: 'aprender' };
  if (area === 'competir') return { nome: 'competir' };
  if (area === 'desafios') {
    return id === '' ? { nome: 'desafios' } : { nome: 'desafio', id: decodeURIComponent(id) };
  }
  return INICIO;
}

/** Rota → texto do hash. Uma função só, para os dois lados nunca divergirem. */
export function escreverRota(rota: Rota): string {
  if (rota.nome === 'inicio') return '#/';
  if (rota.nome === 'desafio') return `#/desafios/${encodeURIComponent(rota.id)}`;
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
