/**
 * As duas peças pequenas da caça: a trilha do que já foi achado e o retorno de
 * um palpite.
 *
 * Saem do painel porque ele passou das 200 linhas do contrato — e porque as
 * duas são puramente de leitura: não tocam a máquina, só desenham o que ela
 * respondeu.
 */
import type { JSX } from 'react';
import type { CacaAoBug, RespostaDePalpite } from '@cbleague/compete';

export function Progresso({ jogo }: { readonly jogo: CacaAoBug }): JSX.Element {
  const achados = jogo.encontrados;
  const passos = [
    ['linha', achados.linha],
    ['caso', achados.caso],
    ['causa', achados.causa],
    ['conserto', achados.correcao],
  ] as const;

  return (
    <ol className="caca-trilha" aria-label="o que já foi encontrado neste código">
      {passos.map(([nome, feito]) => (
        <li key={nome} data-feito={feito ? 'sim' : 'nao'}>
          <span aria-hidden="true">{feito ? '✓' : '○'}</span> {nome}
        </li>
      ))}
    </ol>
  );
}

/**
 * O retorno de um palpite.
 *
 * Errar não tira ponto, e o texto diz isso com todas as letras — o P1 vale aqui
 * como vale no duelo. O que custa é tempo, e o tempo aparece como número, não
 * como repreensão.
 */
export function Retorno({ resposta }: { readonly resposta: RespostaDePalpite }): JSX.Element | null {
  if (!resposta.aceito) return null;

  return (
    <p className="problema-retorno" data-correta={resposta.certo ? 'sim' : 'nao'} role="status">
      {resposta.certo ? (
        <>
          <strong>achou</strong> {resposta.fechou ? 'código fechado — vai o próximo.' : 'o placar subiu.'}
        </>
      ) : (
        <>
          <strong>não é aí</strong> o placar não cai; você espera {resposta.castigo}s.
        </>
      )}
    </p>
  );
}

