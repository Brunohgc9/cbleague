/**
 * A tela de entrada.
 *
 * Uma pergunta só: como você quer ser chamado. Sem e-mail, sem senha, sem
 * confirmação — e **dizendo em voz alta** que a conta é local, porque a pessoa
 * merece saber que o rating dela mora no navegador antes de investir cinquenta
 * partidas nele.
 *
 * O botão de entrar sem conta existe de propósito: quem chegou para ver a
 * ferramenta funcionando não deveria precisar se identificar para isso.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import { NOME_MAXIMO, criarConta, validarNome, type PerfilDeJogador } from '@cbleague/compete';

import { Sprite, SpriteAnimado, CURSOR, LOGO } from '@cbleague/pixel';

import type { Acessos } from './armazenamento.js';

export interface EntradaProps {
  readonly acessos: Acessos | null;
  readonly onEntrar: (perfil: PerfilDeJogador) => void;
  readonly onVisitar: () => void;
}

export function Entrada({ acessos, onEntrar, onVisitar }: EntradaProps): JSX.Element {
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const entrar = (): void => {
    const validacao = validarNome(nome);
    if (!validacao.ok) {
      setErro(validacao.motivo);
      return;
    }
    onEntrar(criarConta(nome));
  };

  return (
    <div className="tela-entrada">
      <div className="entrada-caixa">
        <h1 className="entrada-logo">
          <Sprite desenho={LOGO} escala={5} rotulo="Code Behind League" />
          <SpriteAnimado animado={CURSOR} escala={5} />
        </h1>

        <p className="entrada-texto">
          Veja a máquina executando o algoritmo, aposte no próximo passo, e depois dispute isso
          contra outra pessoa.
        </p>

        <form
          className="entrada-form"
          onSubmit={(evento) => {
            evento.preventDefault();
            entrar();
          }}
        >
          <label className="entrada-campo">
            <span>escolha seu nome</span>
            <input
              value={nome}
              onChange={(evento) => {
                setNome(evento.target.value);
                setErro(null);
              }}
              maxLength={NOME_MAXIMO}
              placeholder="ex.: bea.sorts"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="entrada-aviso"
              aria-invalid={erro !== null}
            />
          </label>

          {erro !== null && (
            <p className="entrada-erro" role="alert">
              {erro}
            </p>
          )}

          <button type="submit" className="botao botao-grande">
            criar conta e jogar
          </button>

          <button type="button" className="botao botao-discreto" onClick={onVisitar}>
            só olhar, sem conta
          </button>
        </form>

        {/* Honestidade sobre o que a conta é — antes de a pessoa investir nela. */}
        <p id="entrada-aviso" className="entrada-aviso">
          Sem e-mail e sem senha: a conta fica <strong>só neste navegador</strong>. Limpar os dados
          do site apaga o rating. Quando existir servidor, isto vira conta de verdade — e o aviso
          sai daqui.
        </p>

        {acessos !== null && (
          <p className="entrada-acessos">
            <strong>{acessos.total.toLocaleString('pt-BR')}</strong>{' '}
            {acessos.origem === 'global' ? 'acessos ao site' : 'acessos seus (contador offline)'}
          </p>
        )}
      </div>
    </div>
  );
}
