/**
 * O painel de código: enunciado, editor, testes e piloto automático.
 *
 * O **piloto automático** existe para uma situação concreta: demonstrar a
 * mecânica na frente de uma sala sem depender de alguém codar ao vivo — o que
 * sempre dá errado, sempre demora, e sempre rouba a atenção do que estava sendo
 * explicado. Ele pede a solução de referência ao juiz (ela não mora no bundle:
 * PR03), digita caractere a caractere e submete. Fica **rotulado na tela** enquanto age: demonstração que se
 * disfarça de habilidade é o começo de um produto que mente.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import { assistente, type DesafioDeCodigo, type RespostaDeSubmissao, type RevisaoDeCodigo } from '@cbleague/compete';

import { useInferencia } from '../desafios/useInferencia.js';
import { EditorDeCodigo } from './EditorDeCodigo.js';
import { executar, type ResultadoDaExecucao } from './executor.js';
import { ResultadoDoJuiz } from './ResultadoDoJuiz.js';
import { juizDaApi } from '../desafios/juizDaApi.js';
import type { ResultadoDaSubmissao } from '../desafios/juiz.js';
import { melhorForma } from '@cbleague/inferencia';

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
  /**
   * Devolve o que o motor respondeu — inclusive a recusa por espera.
   *
   * A `estrutura` vai junto: é o que a inferência leu do código **que você
   * acabou de submeter**, e é o que aparece no seu cartão ao lado do que o
   * adversário está construindo. Vai só o rótulo, nunca o código.
   */
  readonly onSubmeter: (
    aprovados: number,
    estrutura: { classe: string; confianca: number } | null,
  ) => RespostaDeSubmissao;
  /**
   * A inferência terminou e leu isto do código em edição.
   *
   * Existe porque a inferência roda com atraso: quem submete rápido submete
   * antes dela, e sem este aviso o cartão de quem joga ficaria vazio enquanto
   * o do adversário mostra a estrutura dele.
   */
  readonly onEstrutura: (estrutura: { classe: string; confianca: number }) => void;
  readonly onDesistir: () => void;
  /**
   * Quem julga a submissão. Sem isto, o juiz da API, direto.
   *
   * Numa partida mantida pelo servidor o código vai **para ele**, e é ele quem
   * pede o veredito ao juiz: esta tela só recebe a contagem de volta. O
   * veredito detalhado (casos, tempos) é opcional porque o servidor não o repassa.
   */
  readonly julgar?: (codigo: string) => Promise<{ aprovados: number; veredito?: ResultadoDaSubmissao }>;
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
  onEstrutura,
  onDesistir,
  julgar,
}: PainelDeDesafioProps): JSX.Element {
  const [codigo, setCodigo] = useState(desafio.assinatura);
  const [execucao, setExecucao] = useState<ResultadoDaExecucao | null>(null);
  const [rodando, setRodando] = useState(false);
  const [pilotando, setPilotando] = useState(false);
  const [submissao, setSubmissao] = useState<RespostaDeSubmissao | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [veredito, setVeredito] = useState<ResultadoDaSubmissao | null>(null);
  const [falhaDoJuiz, setFalhaDoJuiz] = useState<string | null>(null);
  const [revisao, setRevisao] = useState<RevisaoDeCodigo | null>(null);
  const pilotoRef = useRef<number | null>(null);

  /**
   * A inferência roda **enquanto a pessoa digita**, no Worker, como na página
   * de desafio. O argumento é o primeiro caso visível: é a entrada que ela tem
   * na cabeça lendo o enunciado, e é a mesma régua que o arnês usa para medir
   * a estrutura da solução de referência do adversário — comparar duas leituras
   * feitas de entradas diferentes não compararia nada.
   */
  // `useMemo` não é zelo: sem ele o objeto é novo a cada tecla, o efeito do
  // hook roda de novo, e o `JSON.stringify` dos argumentos acontece a cada
  // caractere que o piloto automático digita. Com a solução de referência
  // inteira isso dava segundos de atraso visível na demonstração.
  const chamada = useMemo(() => {
    const visivel = desafio.casos.find((c) => c.oculto !== true) ?? desafio.casos[0];
    return { funcao: desafio.funcao, argumentos: [...(visivel?.entrada ?? [])] };
  }, [desafio.id, desafio.funcao, desafio.casos]);

  const inferencia = useInferencia(codigo, chamada);

  useEffect(() => {
    setCodigo(desafio.assinatura);
    setExecucao(null);
    setSubmissao(null);
    setRevisao(null);
    setVeredito(null);
    setFalhaDoJuiz(null);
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

  /**
   * A estrutura sai da execução que já está rodando enquanto a pessoa digita —
   * a mesma que a página de desafio usa. Submeter não dispara inferência nova:
   * esperar por ela atrasaria a submissão numa partida cronometrada, e o que
   * interessa é o que o código **estava** construindo quando foi enviado.
   */
  const leitura = (): { classe: string; confianca: number } | null => {
    if (inferencia.execucao === null) return null;
    const forma = melhorForma(inferencia.execucao);
    if (forma === null) return null;
    return { classe: forma.inferencia.classe, confianca: forma.inferencia.confianca };
  };

  // A leitura é avisada assim que fica pronta, e não só na submissão. O aviso
  // é guardado numa ref para o efeito não depender da identidade da função,
  // que muda a cada render do pai.
  const avisar = useRef(onEstrutura);
  avisar.current = onEstrutura;

  useEffect(() => {
    const lida = leitura();
    if (lida !== null) avisar.current(lida);
  }, [inferencia.execucao]);

  /**
   * Quem julga é o juiz da API, contra **todos** os casos — os ocultos moram lá.
   *
   * Se o juiz está fora do ar nada é submetido: a falha aparece na tela e o
   * placar da partida não se mexe. Contar como zero puniria a pessoa por uma
   * falha nossa.
   */
  const submeter = async (codigoSubmetido: string): Promise<void> => {
    setEnviando(true);
    setFalhaDoJuiz(null);
    try {
      const resultado =
        julgar !== undefined
          ? await julgar(codigoSubmetido)
          : await juizDaApi
              .submeterDesafio(desafio.id, codigoSubmetido)
              .then((veredito) => ({ aprovados: veredito.aprovados, veredito }));
      setVeredito(resultado.veredito ?? null);
      revisar(codigoSubmetido);
      setSubmissao(onSubmeter(resultado.aprovados, leitura()));
    } catch (causa) {
      setFalhaDoJuiz(causa instanceof Error ? causa.message : 'o juiz falhou de um jeito não previsto');
    } finally {
      setEnviando(false);
    }
  };

  /** Digita a solução de referência e submete. Só para demonstração. */
  const pilotoAutomatico = (): void => {
    if (pilotando) return;

    setPilotando(true);
    setExecucao(null);
    setSubmissao(null);
    setRevisao(null);
    setVeredito(null);
    setFalhaDoJuiz(null);

    void juizDaApi
      .solucao(desafio.id)
      .then(({ codigo: alvo }) => {
        let escrito = 0;

        pilotoRef.current = window.setInterval(() => {
          escrito = Math.min(alvo.length, escrito + VELOCIDADE_DO_PILOTO);
          setCodigo(alvo.slice(0, escrito));

          if (escrito >= alvo.length) {
            if (pilotoRef.current !== null) clearInterval(pilotoRef.current);
            pilotoRef.current = null;

            // Submete mesmo com casos faltando: é assim que a demonstração mostra
            // o placar subindo em degraus, que é o ponto da mecânica nova.
            void submeter(alvo).then(() => setPilotando(false));
          }
        }, 16);
      })
      .catch((causa: unknown) => {
        setPilotando(false);
        setFalhaDoJuiz(causa instanceof Error ? causa.message : 'o juiz falhou de um jeito não previsto');
      });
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
          title="roda só os casos que o enunciado mostra; os ocultos o juiz guarda"
        >
          {rodando ? 'rodando…' : 'rodar testes'}
        </button>

        <button
          type="button"
          className="botao botao-grande"
          onClick={() => void submeter(codigo)}
          /* A espera aparece **no botão**, não só numa mensagem depois do
             clique: trava que só se descobre tentando é trava que irrita. */
          disabled={enviando || rodando || pilotando || bloqueado || espera > 0}
          title={espera > 0 ? `a próxima submissão abre em ${espera}s` : 'manda para o juiz da partida'}
        >
          {enviando ? 'julgando…' : espera > 0 ? `submeter em ${espera}s` : 'submeter'}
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
              {execucao.aprovados}/{execucao.total} casos visíveis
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

      {falhaDoJuiz !== null && (
        <p className="problema-retorno" data-correta="nao" role="alert">
          <strong>o juiz não respondeu</strong> {falhaDoJuiz}. Nada foi submetido — seu placar não mudou.
        </p>
      )}

      {veredito !== null && <ResultadoDoJuiz resultado={veredito} />}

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
