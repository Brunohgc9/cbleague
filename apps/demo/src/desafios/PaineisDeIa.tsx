/**
 * Os resultados dos dois serviços novos, que abrem no lugar do editor:
 * a explicação da dúvida por áudio e a imagem explicativa.
 *
 * Os mesmos quatro estados da avaliação: ocioso (nada), carregando (o que
 * está acontecendo e quanto demora), erro (a mensagem do serviço que falhou)
 * e pronto. Pronto sempre leva o aviso de IA.
 */
import type { JSX } from 'react';

import { AvisoDeIa } from '../ia/AvisoDeIa.js';
import type { EstadoDoPedido } from '../ia/estado.js';
import type { AbaDeResultado } from './AbasDoEditor.js';
import type { AvaliacaoDaIa } from './avaliacaoDaIa.js';
import { PainelDaAvaliacao } from './PainelDaAvaliacao.js';
import type { ExplicacaoDaDuvida, ImagemExplicativa } from './servicosNovos.js';
import type { ServicosDeIa } from './useServicosDeIa.js';

function Espera({ texto }: { readonly texto: string }): JSX.Element {
  return (
    <p className="avaliacao-espera" role="status">
      {texto}
    </p>
  );
}

function Falha({ titulo, mensagem }: { readonly titulo: string; readonly mensagem: string }): JSX.Element {
  return (
    <p className="problema-retorno" data-correta="nao" role="alert">
      <strong>{titulo}</strong> {mensagem}
    </p>
  );
}

export function PainelDaDuvida({ estado }: { readonly estado: EstadoDoPedido<ExplicacaoDaDuvida> }): JSX.Element | null {
  if (estado.fase === 'ocioso') return null;
  if (estado.fase === 'carregando') return <Espera texto="transcrevendo o áudio e pensando na resposta… costuma levar de 10 a 40 segundos" />;
  if (estado.fase === 'erro') return <Falha titulo="a dúvida não foi respondida" mensagem={estado.mensagem} />;

  const e = estado.resultado;
  return (
    <section className="ia-resultado" aria-label="resposta da dúvida" data-escopo={e.dentroDoEscopo ? 'dentro' : 'fora'}>
      <p className="ia-transcricao">
        <span className="ia-rotulo">você perguntou</span> “{e.transcricao}”
      </p>

      {e.dadosSensiveis.length > 0 && (
        <p className="alerta-sensivel" role="alert">
          <strong>a sua fala parece ter dados pessoais</strong> ({e.dadosSensiveis.map((d) => d.tipo).join(', ')}). Evite falar
          dados assim nas próximas perguntas: o áudio vai para um serviço de fora.
        </p>
      )}

      {!e.dentroDoEscopo && <p className="ia-fora-do-escopo">fora do escopo do monitor de AED</p>}
      <p className="ia-texto">{e.resposta}</p>

      {e.passos.length > 0 && (
        <ol className="ia-passos">
          {e.passos.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      )}
      {e.conceitos.length > 0 && (
        <p className="ia-conceitos">
          <span className="ia-rotulo">para estudar</span> {e.conceitos.join(' · ')}
        </p>
      )}

      <AvisoDeIa origem={`${e.modeloDeTranscricao} transcreveu · ${e.modelo} explicou`} />
    </section>
  );
}

export function PainelDaImagem({ estado }: { readonly estado: EstadoDoPedido<ImagemExplicativa> }): JSX.Element | null {
  if (estado.fase === 'ocioso') return null;
  if (estado.fase === 'carregando') return <Espera texto="lendo o código e desenhando a imagem… costuma levar de 20 a 60 segundos" />;
  if (estado.fase === 'erro') return <Falha titulo="a imagem não veio" mensagem={estado.mensagem} />;

  const i = estado.resultado;
  return (
    <section className="ia-resultado ia-imagem" aria-label="imagem explicativa">
      <h3 className="ia-titulo">{i.titulo}</h3>
      <figure>
        <img src={i.imagem} alt={`imagem explicativa gerada por IA: ${i.legenda}`} />
        <figcaption>{i.legenda}</figcaption>
      </figure>
      {i.passos.length > 0 && (
        <ol className="ia-passos">
          {i.passos.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      )}
      <AvisoDeIa origem={`${i.modelo} roteirizou · ${i.modeloDeImagem} desenhou — a imagem é ilustrativa e pode ter textos ou números errados`} />
    </section>
  );
}

/** "nota 8/10", "ouvindo…", "não veio": a dica de cada aba conforme o estado. */
function dica<T>(estado: EstadoDoPedido<T>, carregando: string, pronto: (r: T) => string): string {
  if (estado.fase === 'carregando') return carregando;
  if (estado.fase === 'pronto') return pronto(estado.resultado);
  if (estado.fase === 'erro') return 'não veio';
  return '';
}

/** As abas dos serviços que já foram pedidos, na ordem dos botões. */
export function abasDeResultado(servicos: ServicosDeIa): readonly AbaDeResultado[] {
  const { avaliacao, duvida, imagem } = servicos;
  const daAvaliacao: EstadoDoPedido<AvaliacaoDaIa> =
    avaliacao.estado.fase === 'pronto' ? { fase: 'pronto', resultado: avaliacao.estado.avaliacao } : avaliacao.estado;

  const abas: AbaDeResultado[] = [];
  if (avaliacao.estado.fase !== 'ocioso') {
    abas.push({
      id: 'avaliacao',
      rotulo: 'avaliação da IA',
      dica: dica(daAvaliacao, 'avaliando…', (a) => `nota ${a.nota}/10`),
      conteudo: <PainelDaAvaliacao estado={avaliacao.estado} />,
    });
  }
  if (duvida.estado.fase !== 'ocioso') {
    abas.push({
      id: 'duvida',
      rotulo: 'dúvida',
      dica: dica(duvida.estado, 'ouvindo…', (e) => (e.dentroDoEscopo ? 'respondida' : 'fora do escopo')),
      conteudo: <PainelDaDuvida estado={duvida.estado} />,
    });
  }
  if (imagem.estado.fase !== 'ocioso') {
    abas.push({
      id: 'imagem',
      rotulo: 'imagem',
      dica: dica(imagem.estado, 'desenhando…', () => 'pronta'),
      conteudo: <PainelDaImagem estado={imagem.estado} />,
    });
  }
  return abas;
}
