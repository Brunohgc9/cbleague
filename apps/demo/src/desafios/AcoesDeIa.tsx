/**
 * Os três botões de IA, ao lado de rodar e submeter: avaliar, perguntar por
 * áudio e gerar imagem. Embaixo deles, quando for o caso, o aviso (falta
 * chave) e o alerta de dados sensíveis, que segura o envio até a pessoa
 * decidir.
 */
import type { JSX } from 'react';

import { NOME_DO_SERVICO } from '../ia/historico.js';
import type { ServicosDeIa } from './useServicosDeIa.js';

const minutos = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export interface AcoesDeIaProps {
  readonly servicos: ServicosDeIa;
  readonly semCodigo: boolean;
}

export function AcoesDeIa({ servicos, semCodigo }: AcoesDeIaProps): JSX.Element {
  const { avaliacao, duvida, imagem, gravador, aviso, alerta } = servicos;
  const gravando = gravador.estado.fase === 'gravando';
  const ocupado = alerta !== null;

  return (
    <>
      <button
        type="button"
        className="botao botao-avaliar"
        disabled={ocupado || avaliacao.estado.fase === 'carregando' || semCodigo}
        onClick={servicos.avaliar}
      >
        {avaliacao.estado.fase === 'carregando' ? 'avaliando…' : 'avaliar com IA'}
      </button>

      <button
        type="button"
        className="botao botao-ia"
        data-gravando={gravando ? 'sim' : 'nao'}
        aria-pressed={gravando}
        disabled={ocupado || duvida.estado.fase === 'carregando' || gravador.estado.fase === 'pedindo-permissao'}
        onClick={servicos.gravarDuvida}
        title="grave a sua dúvida falando; a IA transcreve e explica"
      >
        {gravando && gravador.estado.fase === 'gravando'
          ? `■ parar e enviar ${minutos(gravador.estado.segundos)}`
          : duvida.estado.fase === 'carregando'
            ? 'ouvindo a dúvida…'
            : '🎙 perguntar'}
      </button>

      <button
        type="button"
        className="botao botao-ia"
        disabled={ocupado || imagem.estado.fase === 'carregando' || semCodigo}
        onClick={servicos.ilustrar}
        title="uma imagem explicativa gerada a partir do seu código"
      >
        {imagem.estado.fase === 'carregando' ? 'desenhando…' : '🖼 gerar imagem'}
      </button>

      {gravando && (
        <button type="button" className="botao botao-discreto" onClick={gravador.cancelar}>
          descartar
        </button>
      )}

      {(aviso !== null || gravador.estado.fase === 'erro') && (
        <p className="ia-aviso-de-acao" role="alert">
          {aviso ?? (gravador.estado.fase === 'erro' ? gravador.estado.mensagem : '')}
        </p>
      )}

      {alerta !== null && (
        <div className="alerta-sensivel" role="alertdialog" aria-labelledby="alerta-sensivel-titulo">
          <p id="alerta-sensivel-titulo">
            <strong>o seu código parece ter dados pessoais ou sigilosos</strong> — {NOME_DO_SERVICO[alerta.servico]} manda o
            código para um serviço de IA de fora.
          </p>
          <ul>
            {alerta.achados.map((a) => (
              <li key={a.trecho}>
                {a.tipo}: <code>{a.trecho}</code>
              </li>
            ))}
          </ul>
          <div className="alerta-sensivel-acoes">
            <button type="button" className="botao" onClick={alerta.cancelar} autoFocus>
              cancelar e revisar
            </button>
            <button type="button" className="botao botao-discreto" onClick={alerta.enviar}>
              enviar mesmo assim
            </button>
          </div>
        </div>
      )}
    </>
  );
}
