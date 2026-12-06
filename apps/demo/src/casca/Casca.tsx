/**
 * A casca: bufferline em cima, statusline embaixo, conteúdo no meio.
 *
 * É a moldura do LazyVim, e ela carrega informação de verdade em vez de ser
 * enfeite. A aba mostra a **tecla** que a alcança — a barra é a documentação
 * viva dos atalhos, como no editor. O bloco de modo diz em que estado a sessão
 * está, e é o único lugar da moldura onde uma cor grita.
 *
 * A moldura não anima, ela acende: `--tr-quick`, 80ms, linear.
 */
import { useEffect } from 'react';
import type { JSX, ReactNode } from 'react';

export interface Aba {
  readonly id: string;
  readonly rotulo: string;
  /** A tecla que leva até ela. Aparece na aba, não num tutorial. */
  readonly tecla: string;
  /** Contagem de pendência — o "diagnóstico" da aba. Zero não desenha nada. */
  readonly aviso?: number;
}

/** O modo tinge o bloco e a seta. Três estados, três cores, sem ambiguidade. */
export type Modo = 'aprendendo' | 'partida' | 'ranqueada';

const NOME_DO_MODO: Readonly<Record<Modo, string>> = {
  aprendendo: 'APRENDENDO',
  partida: 'EM PARTIDA',
  ranqueada: 'RANQUEADA',
};

export interface BlocoDeStatus {
  readonly rotulo: string;
  readonly valor: string;
}

export interface CascaProps {
  /** Tema ativo: storm, night, moon, day ou estudio. Trocado pelo comando `:tema` ou pelo botão de estilo. */
  readonly tema: string;
  /** Alterna entre a cara de terminal (o tema do tokyonight escolhido) e o `estudio`. */
  readonly onAlternarEstilo?: () => void;
  /** Controles da ponta direita da barra, antes do estilo — o botão das chaves de IA. */
  readonly extras?: ReactNode;
  readonly abas: readonly Aba[];
  readonly ativa: string;
  readonly onTrocar: (id: string) => void;
  readonly modo: Modo;
  /** Blocos à esquerda: o contexto do que está aberto. */
  readonly blocos: readonly BlocoDeStatus[];
  /** Blocos à direita: posição, rank, relógio — o que o lualine põe lá. */
  readonly direita: readonly BlocoDeStatus[];
  readonly children: ReactNode;
}

export function Casca({
  tema,
  onAlternarEstilo,
  extras,
  abas,
  ativa,
  onTrocar,
  modo,
  blocos,
  direita,
  children,
}: CascaProps): JSX.Element {
  // O tema mora no elemento raiz para alcancar tambem o que e renderizado
  // fora da casca — janela flutuante e linha de comando sao filhas do body.
  useEffect(() => {
    document.getElementById('raiz')?.setAttribute('data-cbleague-theme', tema);
  }, [tema]);

  return (
    <div className="casca">
      <nav className="bufferline" aria-label="áreas">
        <span className="bufferline-marca" aria-hidden="true">
          CBLEAGUE
        </span>

        {abas.map((aba) => (
          <button
            key={aba.id}
            type="button"
            className="aba"
            data-ativa={ativa === aba.id ? 'sim' : 'nao'}
            aria-current={ativa === aba.id ? 'page' : undefined}
            onClick={() => onTrocar(aba.id)}
          >
            <span className="aba-tecla" aria-hidden="true">
              {aba.tecla}
            </span>
            <span>{aba.rotulo}</span>
            {aba.aviso !== undefined && aba.aviso > 0 && (
              <span className="aba-aviso">
                ●{aba.aviso}
                <span className="visualmente-oculto"> pendências</span>
              </span>
            )}
          </button>
        ))}

        <span className="bufferline-fim" />

        {extras}

        {onAlternarEstilo !== undefined && (
          <button
            type="button"
            className="alternar-estilo"
            aria-pressed={tema === 'estudio'}
            title="alterna entre o estilo de terminal e o estilo estúdio"
            onClick={onAlternarEstilo}
          >
            estilo: {tema === 'estudio' ? 'estúdio' : 'terminal'}
          </button>
        )}
      </nav>

      <main className="casca-corpo">{children}</main>

      <div className="statusline">
        <span className="statusline-modo" data-modo={modo}>
          {NOME_DO_MODO[modo]}
        </span>
        <span className="statusline-seta" aria-hidden="true" />

        <div className="statusline-blocos">
          {blocos.map((b) => (
            <span key={b.rotulo} className="statusline-bloco">
              <span className="comentario">{b.rotulo}</span>
              <span className="statusline-valor">{b.valor}</span>
            </span>
          ))}
        </div>

        <div className="statusline-direita">
          {direita.map((b) => (
            <span key={b.rotulo} className="statusline-bloco">
              <span className="comentario">{b.rotulo}</span>
              <span className="statusline-valor">{b.valor}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
