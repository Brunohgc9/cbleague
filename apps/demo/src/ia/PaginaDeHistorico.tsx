/**
 * O histórico da sessão: tudo o que as três IAs responderam, do mais novo
 * para o mais velho, com filtro por serviço. Falhas também entram — o
 * histórico é do que aconteceu, não só do que deu certo.
 *
 * Cada entrada abre e mostra o resultado inteiro com o mesmo painel da página
 * de desafio, aviso de IA incluído.
 */
import { useState } from 'react';
import type { JSX } from 'react';

import { PainelDaAvaliacao } from '../desafios/PainelDaAvaliacao.js';
import { PainelDaDuvida, PainelDaImagem } from '../desafios/PaineisDeIa.js';
import type { AvaliacaoDaIa } from '../desafios/avaliacaoDaIa.js';
import type { ExplicacaoDaDuvida, ImagemExplicativa } from '../desafios/servicosNovos.js';
import { NOME_DO_SERVICO, limparHistorico, useHistorico, type EntradaDoHistorico, type ServicoDeIa } from './historico.js';

type Filtro = 'todos' | ServicoDeIa;

const FILTROS: readonly { readonly id: Filtro; readonly rotulo: string }[] = [
  { id: 'todos', rotulo: 'todos' },
  { id: 'avaliacao', rotulo: 'avaliação' },
  { id: 'duvida', rotulo: 'áudio' },
  { id: 'imagem', rotulo: 'imagem' },
];

const ICONE: Readonly<Record<ServicoDeIa, string>> = { avaliacao: '✓', duvida: '🎙', imagem: '🖼' };

function Detalhe({ entrada }: { readonly entrada: EntradaDoHistorico }): JSX.Element {
  if (entrada.fase === 'erro') {
    return (
      <p className="problema-retorno" data-correta="nao">
        <strong>falhou</strong> {entrada.mensagem}
      </p>
    );
  }
  if (entrada.servico === 'avaliacao') {
    return <PainelDaAvaliacao estado={{ fase: 'pronto', avaliacao: entrada.resultado as AvaliacaoDaIa }} />;
  }
  if (entrada.servico === 'duvida') {
    return <PainelDaDuvida estado={{ fase: 'pronto', resultado: entrada.resultado as ExplicacaoDaDuvida }} />;
  }
  return <PainelDaImagem estado={{ fase: 'pronto', resultado: entrada.resultado as ImagemExplicativa }} />;
}

export function PaginaDeHistorico({ onAbrirDesafio }: { readonly onAbrirDesafio: (id: string) => void }): JSX.Element {
  const entradas = useHistorico();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [aberta, setAberta] = useState<number | null>(null);
  const visiveis = filtro === 'todos' ? entradas : entradas.filter((e) => e.servico === filtro);

  return (
    <div className="historico">
      <header className="desafios-topo">
        <h1 className="desafios-titulo">HISTÓRICO DA SESSÃO</h1>
        <p className="comentario">
          Tudo o que as IAs responderam nesta sessão — avaliações, dúvidas por áudio e imagens —, e o que falhou. Fica só
          na memória desta aba: recarregar a página apaga.
        </p>
      </header>

      <div className="historico-controles">
        <div className="frentes historico-filtros" role="group" aria-label="filtrar por serviço">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              className="desafios-tag"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
            >
              {f.rotulo}{' '}
              <span className="desafios-tag-conta">
                {f.id === 'todos' ? entradas.length : entradas.filter((e) => e.servico === f.id).length}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="botao botao-discreto" onClick={limparHistorico} disabled={entradas.length === 0}>
          limpar histórico
        </button>
      </div>

      {visiveis.length === 0 ? (
        <p className="desafios-vazio">
          {entradas.length === 0
            ? 'nada ainda — abra um desafio e use avaliar com IA, 🎙 perguntar ou 🖼 gerar imagem'
            : 'nenhuma resposta deste serviço nesta sessão'}
        </p>
      ) : (
        <ul className="historico-lista">
          {visiveis.map((e) => (
            <li key={e.id} data-fase={e.fase}>
              <button
                type="button"
                className="historico-item"
                aria-expanded={aberta === e.id}
                onClick={() => setAberta(aberta === e.id ? null : e.id)}
              >
                <time dateTime={e.quando.toISOString()}>{e.quando.toLocaleTimeString('pt-BR')}</time>
                <span className="historico-servico">
                  <span aria-hidden="true">{ICONE[e.servico]}</span> {NOME_DO_SERVICO[e.servico]}
                </span>
                <span className="historico-desafio">{e.desafioTitulo}</span>
                <span className="historico-resumo">{e.fase === 'erro' ? `falhou: ${e.mensagem}` : e.resumo}</span>
              </button>
              {aberta === e.id && (
                <div className="historico-detalhe">
                  <Detalhe entrada={e} />
                  <button type="button" className="botao botao-discreto" onClick={() => onAbrirDesafio(e.desafioId)}>
                    abrir o desafio
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
