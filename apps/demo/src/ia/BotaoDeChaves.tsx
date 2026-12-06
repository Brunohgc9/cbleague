/**
 * O botão "chaves de IA" da barra de cima e o painel que ele abre.
 *
 * Duas chaves: a da Anthropic (avaliação, explicação da dúvida e roteiro da
 * imagem) e a da OpenAI (transcrição do áudio e desenho da imagem). Os campos
 * são de senha, a chave colada aparece resumida ("sk-ant-…a1b2"), e o painel
 * diz onde ela fica: só nesta aba, até fechar — nunca no código nem no
 * servidor (`chaves.ts`).
 *
 * Fecha com clique fora ou Esc; o Esc para aqui, para não subir até o atalho
 * global de "voltar" (o mesmo cuidado de `BarraDeFiltros`).
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';

import { PROVEDORES, apagarChaves, gravarChave, resumirChave, useChaves, type Provedor } from './chaves.js';
import { IA_NO_NAVEGADOR } from './servidor.js';

const CAMPOS: readonly { readonly provedor: Provedor; readonly rotulo: string; readonly usa: string; readonly onde: string }[] = [
  {
    provedor: 'groq',
    rotulo: 'chave do Groq — grátis',
    usa: 'avaliação, resposta da dúvida, roteiro da imagem e transcrição do áudio; sozinha, já liga os três serviços',
    onde: 'console.groq.com → API Keys',
  },
  {
    provedor: 'gemini',
    rotulo: 'chave do Gemini — grátis',
    usa: 'avaliação, resposta da dúvida e o desenho da imagem (não ouve áudio). No plano grátis o Google pode usar o que for enviado para treinar modelos',
    onde: 'aistudio.google.com → Get API key',
  },
  {
    provedor: 'anthropic',
    rotulo: 'chave da Anthropic (Claude) — paga',
    usa: 'avaliação do código, resposta da dúvida, roteiro da imagem; se colada, tem preferência no texto',
    onde: 'console.anthropic.com → API keys',
  },
  {
    provedor: 'openai',
    rotulo: 'chave da OpenAI — paga',
    usa: 'transcrição do áudio e desenho da imagem; sem ela, o desenho sai do Gemini (ou do Pollinations, se não houver chave do Gemini)',
    onde: 'platform.openai.com → API keys',
  },
];

export function BotaoDeChaves(): JSX.Element {
  const chaves = useChaves();
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const quantas = PROVEDORES.filter((p) => chaves[p] !== '').length;
  // Com uma chave de texto, os serviços já funcionam.
  const temTexto = chaves.groq !== '' || chaves.gemini !== '' || chaves.anthropic !== '';

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent): void => {
      if (raiz.current !== null && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [aberto]);

  return (
    <div
      className="chaves-de-ia"
      ref={raiz}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && aberto) {
          e.stopPropagation();
          setAberto(false);
        }
      }}
    >
      <button
        type="button"
        className="alternar-estilo"
        aria-expanded={aberto}
        aria-haspopup="dialog"
        data-completo={temTexto ? 'sim' : 'nao'}
        onClick={() => setAberto((a) => !a)}
      >
        🔑 chaves de IA <span className="chaves-de-ia-conta">{quantas === 0 ? 'nenhuma' : quantas}</span>
      </button>

      {aberto && (
        <div className="chaves-de-ia-painel" role="dialog" aria-label="chaves de API das IAs">
          {CAMPOS.map((c) => (
            <label key={c.provedor} className="chaves-de-ia-campo">
              <span className="chaves-de-ia-rotulo">{c.rotulo}</span>
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder={chaves[c.provedor] === '' ? 'cole a chave aqui' : resumirChave(chaves[c.provedor])}
                onChange={(e) => gravarChave(c.provedor, e.target.value)}
              />
              <span className="comentario">
                usada em: {c.usa} · onde criar: {c.onde}
                {chaves[c.provedor] !== '' && <> · colada: {resumirChave(chaves[c.provedor])}</>}
              </span>
            </label>
          ))}

          <p className="chaves-de-ia-nota">
            As chaves ficam <strong>só nesta aba do navegador</strong> e somem quando ela fecha.{' '}
            {IA_NO_NAVEGADOR
              ? 'Daqui elas vão direto para o provedor (Groq, Google, Anthropic ou OpenAI), a cada pedido, sem passar por nenhum servidor do CBLeague.'
              : 'Elas vão junto de cada pedido ao servidor do CBLeague, que as usa naquele pedido e não guarda.'}{' '}
            Nenhuma chave fica no código.
          </p>
          <button type="button" className="botao botao-discreto" onClick={apagarChaves} disabled={quantas === 0}>
            apagar as chaves
          </button>
        </div>
      )}
    </div>
  );
}
