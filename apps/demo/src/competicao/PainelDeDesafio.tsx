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
import { assistente, type DesafioDeCodigo, type RespostaDeSubmissao, type RevisaoDeCodigo } from '@cbleague/compete';

import { EditorDeCodigo } from './EditorDeCodigo.js';
import { executar, type ResultadoDaExecucao } from './executor.js';

export interface PainelDeDesafioProps {
  /**
   * O problema da partida. **Nunca nulo**: é um problema do começo ao fim.
   *
   * Antes a partida sorteava um desafio novo a cada acerto, e o painel tinha um
   * estado vazio com um botão "sortear". Isso vinha do quiz, onde a rodada era
   * a unidade; aqui a unidade é o **caso de teste**, e trocar de problema no
   * meio jogaria fora o placar que a pessoa acabou de construir.
   */
  readonly desafio: DesafioDeCodigo;
  readonly bloqueado: boolean;
  /** Segundos até a próxima submissão ser aceita. 0 = liberada. */
  readonly espera: number;
  /** Devolve o que o motor respondeu — inclusive a recusa por espera. */
  readonly onSubmeter: (aprovados: number) => RespostaDeSubmissao;
  readonly onDesistir: () => void;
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
  espera,
  onSubmeter,
  onDesistir,
}: PainelDeDesafioProps): JSX.Element {
  const [codigo, setCodigo] = useState(desafio.assinatura);
  const [execucao, setExecucao] = useState<ResultadoDaExecucao | null>(null);
  const [rodando, setRodando] = useState(false);
  const [pilotando, setPilotando] = useState(false);
  const [submissao, setSubmissao] = useState<RespostaDeSubmissao | null>(null);
  const [revisao, setRevisao] = useState<RevisaoDeCodigo | null>(null);
  const pilotoRef = useRef<number | null>(null);

  useEffect(() => {
    setCodigo(desafio.assinatura);
    setExecucao(null);
    setSubmissao(null);
    setRevisao(null);
  }, [desafio.id, desafio.assinatura]);

  useEffect(
    () => () => {
      if (pilotoRef.current !== null) clearInterval(pilotoRef.current);
    },
    [],
  );

  const rodar = async (codigoParaRodar = codigo): Promise<ResultadoDaExecucao | null> => {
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
    setRevisao(assistente.revisarCodigo(codigoSubmetido, desafio));
  };

  const submeter = (resultado: ResultadoDaExecucao): void => {
    setSubmissao(onSubmeter(resultado.aprovados));
  };

  /** Digita a solução de referência e submete. Só para demonstração. */
  const pilotoAutomatico = (): void => {
    if (pilotando) return;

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
          if (resultado === null) return;
          revisar(alvo);
          // Submete mesmo com casos faltando: é assim que a demonstração mostra
          // o placar subindo em degraus, que é o ponto da mecânica nova.
          submeter(resultado);
        });
      }
    }, 16);
  };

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
          /* A espera aparece **no botão**, não só numa mensagem depois do
             clique: trava que só se descobre tentando é trava que irrita. */
          disabled={rodando || pilotando || bloqueado || espera > 0}
          title={espera > 0 ? `a próxima submissão abre em ${espera}s` : 'manda para o juiz da partida'}
        >
          {espera > 0 ? `submeter em ${espera}s` : 'submeter'}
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

        <button
          type="button"
          className="botao botao-discreto"
          onClick={onDesistir}
          disabled={pilotando || bloqueado}
          title="entrega a partida"
        >
          desistir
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

      {submissao !== null && <RetornoDaSubmissao resposta={submissao} />}

      {/* A revisão aparece **aqui**, depois da submissão, e não no meio da
          escrita. Assistente que comenta enquanto a pessoa digita ensina a
          esperar a dica em vez de pensar — e numa competição entrega vantagem
          a quem escreve devagar. */}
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
    </section>
  );
}

/**
 * O retorno de uma submissão, na voz que o P1 pede.
 *
 * Nenhuma das frases diz "errado". Submeter e não avançar é informação — o
 * placar não caiu, o tempo andou — e é o que o texto conta. Punir aqui faria a
 * pessoa parar de submeter, que é justamente a ação que a partida precisa que
 * ela repita.
 */
function RetornoDaSubmissao({ resposta }: { readonly resposta: RespostaDeSubmissao }): JSX.Element {
  if (!resposta.aceita) {
    const texto =
      resposta.motivo === 'esperando'
        ? `a próxima submissão abre em ${resposta.faltam}s`
        : resposta.motivo === 'fora'
          ? 'sua torre caiu — esta partida acabou para você'
          : 'a partida já terminou';

    return (
      <p className="problema-retorno" data-correta="nao" role="status">
        <strong>não enviada</strong> {texto}
      </p>
    );
  }

  if (resposta.resolveu) {
    return (
      <p className="problema-retorno" data-correta="sim" role="status">
        <strong>
          {resposta.passados}/{resposta.total}
        </strong>{' '}
        todos os casos passaram.
      </p>
    );
  }

  return (
    <p className="problema-retorno" data-correta={resposta.avancou ? 'sim' : 'nao'} role="status">
      <strong>
        {resposta.passados}/{resposta.total}
      </strong>{' '}
      {resposta.avancou
        ? `o placar subiu. Faltam ${resposta.total - resposta.passados}.`
        : 'o placar não caiu — ele guarda a sua melhor submissão. Faltam ' +
          `${resposta.total - resposta.passados}.`}
    </p>
  );
}
