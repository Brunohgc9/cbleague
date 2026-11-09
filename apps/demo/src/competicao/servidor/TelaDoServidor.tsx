/**
 * A partida de duelo mantida pelo servidor (ADR-015).
 *
 * É a mesma tela de partida, com duas diferenças que importam: o código sobe
 * para o servidor em vez de ir ao juiz direto, e o placar é o que ele devolve.
 * Esta tela não conta nada — só mostra.
 */
import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import type { ContasDaPartida, DesafioDeCodigo, RespostaDeSubmissao } from '@cbleague/compete';

import { PainelDeDesafio } from '../PainelDeDesafio.js';
import { TelaDePartida } from '../TelaDePartida.js';
import type { PartidaRemota } from './PartidaRemota.js';

export interface TelaDoServidorProps {
  readonly partida: PartidaRemota;
  readonly desafio: DesafioDeCodigo;
  readonly onFim: (contas: ContasDaPartida) => void;
  readonly onSair: () => void;
  readonly onRevanche: () => void;
}

export function TelaDoServidor({ partida, desafio, onFim, onSair, onRevanche }: TelaDoServidorProps): JSX.Element {
  // A resposta do servidor passa do `julgar` ao `onSubmeter` sem sair daqui:
  // o painel pede a contagem, a tela guarda o veredito completo.
  const ultima = useRef<RespostaDeSubmissao | null>(null);

  useEffect(() => partida.acompanhar(), [partida]);

  return (
    <TelaDePartida
      partida={partida}
      acao={(redesenhar) => (
        <>
          {partida.consultasPerdidas > 0 && (
            <p className="aviso-de-conexao" role="alert">
              sem resposta do servidor da partida — tentando de novo. O relógio é dele e a partida
              segue lá; seu código só pode ser enviado quando a conexão voltar.
            </p>
          )}
          <PainelDeDesafio
            desafio={desafio}
            bloqueado={partida.terminou}
            espera={partida.espera}
            julgar={async (codigo) => {
              const { resposta } = await partida.submeter(codigo);
              ultima.current = resposta;
              redesenhar();
              return { aprovados: resposta.aceita ? resposta.passados : 0 };
            }}
            onSubmeter={() => ultima.current ?? { aceita: false, motivo: 'terminou', faltam: 0 }}
            onEstrutura={() => undefined}
            // O servidor não tem rota de desistência: sair abandona a partida,
            // que acaba sozinha no relógio dele.
            onDesistir={onSair}
          />
        </>
      )}
      controlesDeTempo={false}
      onFim={onFim}
      onSair={onSair}
      onRevanche={onRevanche}
    />
  );
}
