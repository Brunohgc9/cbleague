/**
 * Os três serviços de IA da página de desafio, orquestrados num lugar só:
 *
 * 1. **avaliar com IA** (Claude) — nota e Big O da solução contra o ideal;
 * 2. **perguntar por áudio** (OpenAI transcreve, Claude explica);
 * 3. **gerar imagem** (Claude roteiriza, OpenAI desenha).
 *
 * Cada resposta — e cada falha — entra no histórico da sessão
 * (`ia/historico.ts`). Cada resultado abre numa aba no lugar do editor.
 *
 * ── O portão de dados sensíveis ────────────────────────────────────────────
 * Antes de mandar o código para fora, ele passa pelo detector
 * (`acharDadosSensiveis`). Achou e-mail, CPF, chave…: nada sai até a pessoa
 * confirmar ou cancelar (`alerta`). O áudio só dá para checar depois de
 * transcrito, e o servidor devolve o que achou nele.
 */
import { useCallback, useMemo, useState } from 'react';
import { acharDadosSensiveis, type DadoSensivel, type DesafioDeCodigo } from '@cbleague/compete';

import { lerChaves, type Provedor } from '../ia/chaves.js';
import { usePedido, type Pedido } from '../ia/estado.js';
import { useGravador, type Gravador } from '../ia/gravador.js';
import { registrarNoHistorico, type ServicoDeIa } from '../ia/historico.js';
import { criarPedirAvaliacao, useAvaliacao, type Avaliacao, type AvaliacaoDaIa, type ResultadoParaAvaliar } from './avaliacaoDaIa.js';
import type { IdDeLinguagem } from './linguagens.js';
import {
  criarPedirDuvida,
  criarPedirImagem,
  type ExplicacaoDaDuvida,
  type ImagemExplicativa,
  type PedidoDeCodigo,
  type PedidoDeDuvida,
} from './servicosNovos.js';

export type AbaDeIa = 'codigo' | 'avaliacao' | 'duvida' | 'imagem';

export interface AlertaDeDadosSensiveis {
  readonly achados: readonly DadoSensivel[];
  readonly servico: ServicoDeIa;
  readonly enviar: () => void;
  readonly cancelar: () => void;
}

export interface ServicosDeIa {
  readonly avaliacao: Avaliacao;
  readonly duvida: Pedido<PedidoDeDuvida, ExplicacaoDaDuvida>;
  readonly imagem: Pedido<PedidoDeCodigo, ImagemExplicativa>;
  readonly gravador: Gravador;
  readonly aba: AbaDeIa;
  readonly setAba: (aba: AbaDeIa) => void;
  /** Aviso antes de qualquer pedido: falta chave, por exemplo. */
  readonly aviso: string | null;
  readonly alerta: AlertaDeDadosSensiveis | null;
  readonly avaliar: () => void;
  readonly gravarDuvida: () => void;
  readonly ilustrar: () => void;
  readonly limpar: () => void;
}

/**
 * Texto: qualquer uma de Groq, Gemini ou Anthropic. Áudio: Groq ou OpenAI.
 * A imagem não pede chave de desenho: sem OpenAI, sai do Pollinations.
 */
const TEXTO: readonly Provedor[] = ['groq', 'gemini', 'anthropic'];
const AUDIO: readonly Provedor[] = ['groq', 'openai'];

function faltaChave(servico: ServicoDeIa): string | null {
  const chaves = lerChaves();
  const tem = (lista: readonly Provedor[]): boolean => lista.some((p) => chaves[p] !== '');
  if (servico === 'duvida' && !tem(AUDIO)) {
    return 'falta uma chave para ouvir o áudio: cole a do Groq (grátis) ou a da OpenAI no botão "chaves de IA", no topo da página';
  }
  if (!tem(TEXTO)) {
    return 'falta uma chave de IA: cole a do Groq ou do Gemini (grátis) ou a da Anthropic no botão "chaves de IA", no topo da página';
  }
  return null;
}

/** Envolve o pedido para registrar no histórico o que voltou — resultado ou erro. */
function comHistorico<P extends { readonly linguagem: string }, T>(
  servico: ServicoDeIa,
  desafio: DesafioDeCodigo,
  fazer: (pedido: P) => Promise<T>,
  resumir: (resultado: T) => string,
): (pedido: P) => Promise<T> {
  return async (pedido) => {
    const base = { servico, desafioId: desafio.id, desafioTitulo: desafio.titulo, linguagem: pedido.linguagem };
    try {
      const resultado = await fazer(pedido);
      registrarNoHistorico({ ...base, fase: 'pronto', resumo: resumir(resultado), resultado });
      return resultado;
    } catch (erro) {
      registrarNoHistorico({ ...base, fase: 'erro', mensagem: erro instanceof Error ? erro.message : 'falhou' });
      throw erro;
    }
  };
}

export interface EntradaDosServicos {
  readonly desafio: DesafioDeCodigo;
  readonly linguagem: IdDeLinguagem;
  readonly codigo: string;
  /** O último resultado dos testes, se houver: a avaliação o usa como fato. */
  readonly ultimoResultado: () => ResultadoParaAvaliar | undefined;
}

export function useServicosDeIa({ desafio, linguagem, codigo, ultimoResultado }: EntradaDosServicos): ServicosDeIa {
  const [aba, setAba] = useState<AbaDeIa>('codigo');
  const [aviso, setAviso] = useState<string | null>(null);
  const [alerta, setAlerta] = useState<AlertaDeDadosSensiveis | null>(null);

  const pedidos = useMemo(
    () => ({
      avaliacao: comHistorico('avaliacao', desafio, criarPedirAvaliacao(), (a: AvaliacaoDaIa) => `nota ${a.nota}/10 · tempo ${a.complexidade.tempo}`),
      duvida: comHistorico('duvida', desafio, criarPedirDuvida(), (e: ExplicacaoDaDuvida) => `“${e.transcricao.slice(0, 90)}”`),
      imagem: comHistorico('imagem', desafio, criarPedirImagem(), (i: ImagemExplicativa) => i.titulo),
    }),
    [desafio],
  );

  const avaliacao = useAvaliacao(desafio, pedidos.avaliacao);
  const duvida = usePedido(pedidos.duvida, desafio.id);
  const imagem = usePedido(pedidos.imagem, desafio.id);

  const gravador = useGravador((audio) => {
    duvida.pedir({ desafioId: desafio.id, linguagem, codigo, audio });
    setAba('duvida');
  });

  /** Confere chave e dados sensíveis; só então executa. */
  const pelaPorta = (servico: ServicoDeIa, executar: () => void): void => {
    const falta = faltaChave(servico);
    setAviso(falta);
    if (falta !== null) return;
    const achados = acharDadosSensiveis(codigo);
    if (achados.length === 0) {
      executar();
      return;
    }
    setAlerta({
      achados,
      servico,
      enviar: () => {
        setAlerta(null);
        executar();
      },
      cancelar: () => setAlerta(null),
    });
  };

  const avaliar = (): void =>
    pelaPorta('avaliacao', () => {
      const ultimo = ultimoResultado();
      avaliacao.avaliar({ linguagem, codigo, ...(ultimo !== undefined ? { resultado: ultimo } : {}) });
      setAba('avaliacao');
    });

  const gravarDuvida = (): void => {
    if (gravador.estado.fase === 'gravando') return gravador.parar();
    pelaPorta('duvida', gravador.iniciar);
  };

  const ilustrar = (): void =>
    pelaPorta('imagem', () => {
      imagem.pedir({ desafioId: desafio.id, linguagem, codigo });
      setAba('imagem');
    });

  const { limpar: limparAvaliacao } = avaliacao;
  const { limpar: limparDuvida } = duvida;
  const { limpar: limparImagem } = imagem;
  const limpar = useCallback(() => {
    limparAvaliacao();
    limparDuvida();
    limparImagem();
    setAviso(null);
    setAlerta(null);
    setAba('codigo');
  }, [limparAvaliacao, limparDuvida, limparImagem]);

  return { avaliacao, duvida, imagem, gravador, aba, setAba, aviso, alerta, avaliar, gravarDuvida, ilustrar, limpar };
}
