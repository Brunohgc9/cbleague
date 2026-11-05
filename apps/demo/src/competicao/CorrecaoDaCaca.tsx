/**
 * A quarta etapa: consertar.
 *
 * Aparece **só depois** de a pessoa ter apontado a linha, o caso e a causa.
 * Apontar o defeito e não saber arrumá-lo é meio diagnóstico — a hierarquia de
 * Lopez et al. (2008) termina em escrever, e parar na causa deixaria o modo a
 * um passo de fechar o ciclo.
 *
 * ── Onde "sem compilar" fica delicado, e como fica honesto ─────────────────
 *
 * Conferir uma correção exige executá-la. A regra que importa segue de pé:
 * **não existe botão de rodar enquanto se procura**. Aqui há um botão só, e ele
 * é *submeter*: roda uma vez, com a pessoa já comprometida com um diagnóstico.
 * Não serve para varrer hipóteses, que é o que o modo existe para impedir — e
 * correção que ainda falha custa a mesma espera crescente de qualquer palpite.
 *
 * O código roda em **Web Worker**, como todo código de usuário no produto.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import type { DesafioDeCaca } from '@cbleague/compete';

import { EditorDeCodigo } from './EditorDeCodigo.js';
import { juizDaApi } from '../desafios/juizDaApi.js';

export interface CorrecaoDaCacaProps {
  readonly desafio: DesafioDeCaca;
  readonly bloqueado: boolean;
  readonly espera: number;
  /** Devolve quantos casos a correção passou, de quantos. */
  readonly onSubmeter: (aprovados: number, total: number) => void;
}

export function CorrecaoDaCaca({
  desafio,
  bloqueado,
  espera,
  onSubmeter,
}: CorrecaoDaCacaProps): JSX.Element {
  // O editor nasce com o código **quebrado**, não vazio: o exercício é
  // consertar o programa que está ali, não reescrevê-lo do zero.
  const [codigo, setCodigo] = useState(desafio.codigo);
  const [rodando, setRodando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  const submeter = async (): Promise<void> => {
    setRodando(true);
    setFalha(null);

    try {
      const resultado = await juizDaApi.corrigirCaca(desafio.id, codigo);
      setFalha(
        resultado.veredito === 'erro-de-execucao' || resultado.veredito === 'erro-de-compilacao'
          ? (resultado.casos.find((c) => c.detalhe)?.detalhe ?? 'o código não rodou')
          : null,
      );
      onSubmeter(resultado.aprovados, resultado.total);
    } catch (erro) {
      // O juiz não respondeu: não houve submissão, então nada é contado.
      setFalha(`o juiz não respondeu (${erro instanceof Error ? erro.message : 'erro'}). Nada foi submetido.`);
    } finally {
      setRodando(false);
    }
  };

  return (
    <div className="caca-correcao">
      <p className="caca-regra">
        Agora <strong>conserte</strong>. O editor já tem o código como está — mude
        o que precisa e submeta. Vale quando <strong>todos</strong> os casos passam.
      </p>

      <EditorDeCodigo
        valor={codigo}
        onChange={setCodigo}
        somenteLeitura={bloqueado}
        rotulo={`correção de ${desafio.titulo}`}
      />

      <button
        type="button"
        className="botao botao-grande"
        onClick={() => void submeter()}
        disabled={rodando || bloqueado || espera > 0}
        title={
          espera > 0
            ? `a próxima submissão abre em ${espera}s`
            : 'roda uma vez contra todos os casos'
        }
      >
        {rodando ? 'rodando…' : espera > 0 ? `submeter em ${espera}s` : 'submeter correção'}
      </button>

      {falha !== null && (
        <p className="problema-retorno" data-correta="nao" role="status">
          <strong>não rodou</strong> {falha}
        </p>
      )}
    </div>
  );
}
