/**
 * O painel de código: enunciado, editor, testes e piloto automático.
 *
 * O **piloto automático** existe para uma situação concreta: demonstrar a
 * mecânica na frente de uma sala sem depender de alguém codar ao vivo — o que
 * sempre dá errado, sempre demora, e sempre rouba a atenção do que estava sendo
 * explicado. Ele digita a solução de referência caractere a caractere, roda os
 * testes e submete. Fica **rotulado na tela** enquanto age: demonstração que se
 * disfarça de habilidade é o começo de um produto que mente.
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { assistente, type DesafioDeCodigo, type ResultadoDaSubmissao, type RevisaoDeCodigo } from '@cbleague/compete';

import { EditorDeCodigo } from './EditorDeCodigo.js';
import { executar, type ResultadoDaExecucao } from './executor.js';

export interface PainelDeDesafioProps {
  readonly desafio: DesafioDeCodigo | null;
  readonly bloqueado: boolean;
  readonly onSortear: () => void;
  readonly onSubmeter: (aprovados: number, total: number) => ResultadoDaSubmissao;
  readonly onPular: () => void;
}

/**
 * Caracteres por quadro. Quatro dá ~1,5s numa solução típica: tempo de a sala
 * acompanhar o código aparecendo, sem virar espera. Nove — o valor que testei
 * antes — some antes de alguém olhar para a tela.
 */
const VELOCIDADE_DO_PILOTO = 4;

export function PainelDeDesafio({
  desafio,
  bloqueado,
  onSortear,
  onSubmeter,
  onPular,
}: PainelDeDesafioProps): JSX.Element {
  const [codigo, setCodigo] = useState('');
  const [execucao, setExecucao] = useState<ResultadoDaExecucao | null>(null);
  const [rodando, setRodando] = useState(false);
  const [pilotando, setPilotando] = useState(false);
  const [submissao, setSubmissao] = useState<ResultadoDaSubmissao | null>(null);
  const [ultimoDesafio, setUltimoDesafio] = useState<DesafioDeCodigo | null>(null);
  const [revisao, setRevisao] = useState<RevisaoDeCodigo | null>(null);
  const pilotoRef = useRef<number | null>(null);

  useEffect(() => {
    if (desafio === null) return;
    setCodigo(desafio.assinatura);
    setExecucao(null);
    setSubmissao(null);
    setRevisao(null);
  }, [desafio?.id, desafio?.assinatura, desafio]);

  useEffect(
    () => () => {
      if (pilotoRef.current !== null) clearInterval(pilotoRef.current);
    },
    [],
  );

  const rodar = async (codigoParaRodar = codigo): Promise<ResultadoDaExecucao | null> => {
    if (desafio === null) return null;
    setRodando(true);

    const resultado = await executar({
      codigo: codigoParaRodar,
      funcao: desafio.funcao,
      casos: desafio.casos,
      comparador: desafio.comparador,
    });

    setExecucao(resultado);
    setRodando(false);
    return resultado;
  };

  /**
   * A revisão só roda **depois** da submissão, nunca durante a escrita.
   *
   * Assistente que comenta enquanto a pessoa digita ensina a esperar a dica em
   * vez de pensar — e numa competição ainda por cima entrega vantagem a quem
   * escreve devagar. Depois de submeter, a mesma análise vira aula.
   */
  const revisar = (codigoSubmetido: string): void => {
    if (desafio === null) return;
    setRevisao(assistente.revisarCodigo(codigoSubmetido, desafio));
  };

  const submeter = (resultado: ResultadoDaExecucao): void => {
    // Guarda o desafio antes de submeter: o motor limpa `desafioAtual` no
    // acerto, e sem isto a tela apagaria os testes verdes no exato segundo em
    // que eles são a coisa mais interessante da demonstração.
    setUltimoDesafio(desafio);
    setSubmissao(onSubmeter(resultado.aprovados, resultado.total));
  };

  /** Digita a solução de referência e submete. Só para demonstração. */
  const pilotoAutomatico = (): void => {
    if (desafio === null || pilotando) return;

    setPilotando(true);
    setExecucao(null);
    setSubmissao(null);
    setRevisao(null);

    const alvo = desafio.solucao;
    let escrito = 0;

    pilotoRef.current = window.setInterval(() => {
      escrito = Math.min(alvo.length, escrito + VELOCIDADE_DO_PILOTO);
      setCodigo(alvo.slice(0, escrito));

      if (escrito >= alvo.length) {
        if (pilotoRef.current !== null) clearInterval(pilotoRef.current);
        pilotoRef.current = null;

        void rodar(alvo).then((resultado) => {
          setPilotando(false);
          if (resultado === null || resultado.aprovados !== resultado.total) return;
          revisar(alvo);
          submeter(resultado);
        });
      }
    }, 16);
  };

  if (desafio === null) {
    return (
      <section className="desafio desafio-vazio">
        <div>
          <h3>modo código</h3>
          <p>
            Aqui você <strong>escreve o algoritmo</strong>. O código roda contra casos de teste
            num Web Worker — laço infinito não trava a tela, ele é interrompido de fora.
          </p>
        </div>

        {submissao !== null && (
          <p className="problema-retorno" data-correta={submissao.correta ? 'sim' : 'nao'}>
            <strong>{submissao.correta ? `+${submissao.pontos} pontos` : 'ainda não'}</strong>{' '}
            {submissao.explicacao}
          </p>
        )}

        {execucao !== null && ultimoDesafio !== null && (
          <div className="testes" data-tudo={execucao.aprovados === execucao.total ? 'sim' : 'nao'}>
            <p className="testes-resumo">
              <strong>{ultimoDesafio.titulo}</strong> · {execucao.aprovados}/{execucao.total} casos
              em {execucao.duracaoMs}ms
            </p>
            <ul className="testes-lista">
              {execucao.casos.map((caso) => (
                <li key={caso.indice} data-passou={caso.passou ? 'sim' : 'nao'}>
                  <span className="testes-marca" aria-hidden="true">
                    {caso.passou ? '✓' : '×'}
                  </span>
                  <code className="testes-entrada">
                    ({caso.entrada}){caso.oculto ? ' · oculto' : ''}
                  </code>
                </li>
              ))}
            </ul>
          </div>
        )}


        {revisao !== null && (
          <div className="revisao" data-alvo={revisao.dentroDoAlvo ? 'sim' : 'nao'}>
            <header className="revisao-topo">
              <span className="revisao-marca">IA · {revisao.origem}</span>
              <span className="revisao-complexidade">
                {revisao.complexidadeEstimada}
                <span className="revisao-alvo">alvo {revisao.complexidadeAlvo}</span>
              </span>
            </header>
            <p className="revisao-veredito">{revisao.veredito}</p>
            <ul className="revisao-lista">
              {revisao.observacoes.map((observacao, i) => (
                <li key={i} data-tipo={observacao.tipo}>
                  <span className="revisao-icone" aria-hidden="true">
                    {observacao.tipo === 'elogio' ? '✓' : observacao.tipo === 'alerta' ? '!' : '→'}
                  </span>
                  <span>
                    {observacao.texto}
                    {observacao.linha !== undefined && (
                      <span className="revisao-linha"> (linha {observacao.linha})</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button type="button" className="botao botao-grande" onClick={onSortear} disabled={bloqueado}>
          sortear desafio de código
        </button>
      </section>
    );
  }

  const visiveis = execucao?.casos.filter((caso) => !caso.oculto || execucao.aprovados > 0) ?? [];

  return (
    <section className="desafio" data-dificuldade={desafio.dificuldade} data-piloto={pilotando ? 'sim' : 'nao'}>
      <header className="problema-topo">
        <span className="problema-numero">#{desafio.numero}</span>
        <h3 className="problema-titulo">{desafio.titulo}</h3>
        <span className="problema-dificuldade">{desafio.dificuldade}</span>
      </header>

      <p className="problema-enunciado">{desafio.enunciado}</p>

      <EditorDeCodigo
        valor={codigo}
        onChange={setCodigo}
        somenteLeitura={pilotando}
        rotulo={`solução para ${desafio.titulo}`}
      />

      {pilotando && (
        <p className="piloto-aviso" role="status">
          <span aria-hidden="true">▮▮</span> piloto automático escrevendo — isto é uma
          demonstração, não uma submissão sua
        </p>
      )}

      <div className="desafio-botoes">
        <button
          type="button"
          className="botao"
          onClick={() => void rodar()}
          disabled={rodando || pilotando || bloqueado}
        >
          {rodando ? 'rodando…' : 'rodar testes'}
        </button>

        <button
          type="button"
          className="botao botao-grande"
          onClick={() => {
            void rodar().then((resultado) => {
              if (resultado === null) return;
              revisar(codigo);
              submeter(resultado);
            });
          }}
          disabled={rodando || pilotando || bloqueado}
        >
          submeter
        </button>

        <button
          type="button"
          className="botao botao-piloto"
          onClick={pilotoAutomatico}
          disabled={pilotando || bloqueado}
          title="digita a solução de referência e submete — para demonstrar em aula"
        >
          piloto automático
        </button>

        <button type="button" className="botao botao-discreto" onClick={onPular} disabled={pilotando}>
          pular
        </button>
      </div>

      {execucao !== null && (
        <div className="testes" data-tudo={execucao.aprovados === execucao.total ? 'sim' : 'nao'}>
          <p className="testes-resumo">
            <strong>
              {execucao.aprovados}/{execucao.total} casos
            </strong>{' '}
            em {execucao.duracaoMs}ms
            {execucao.falhaGeral !== undefined && (
              <span className="testes-falha"> · {execucao.falhaGeral}</span>
            )}
          </p>

          <ul className="testes-lista">
            {visiveis.map((caso) => (
              <li key={caso.indice} data-passou={caso.passou ? 'sim' : 'nao'}>
                <span className="testes-marca" aria-hidden="true">
                  {caso.passou ? '✓' : '×'}
                </span>
                <code className="testes-entrada">
                  ({caso.entrada}){caso.oculto ? ' · oculto' : ''}
                </code>
                {!caso.passou && (
                  <code className="testes-diferenca">
                    esperava {caso.esperado} · veio {caso.erro ?? caso.obtido}
                  </code>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {submissao !== null && (
        <p className="problema-retorno" data-correta={submissao.correta ? 'sim' : 'nao'}>
          <strong>{submissao.correta ? `+${submissao.pontos} pontos` : 'ainda não'}</strong>{' '}
          {submissao.explicacao}
        </p>
      )}
    </section>
  );
}
