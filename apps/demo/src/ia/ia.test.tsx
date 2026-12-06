/**
 * @vitest-environment happy-dom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BotaoDeChaves } from './BotaoDeChaves.js';
import { PaginaDeHistorico } from './PaginaDeHistorico.js';
import { apagarChaves, cabecalhosDasChaves, gravarChave, lerChaves, resumirChave } from './chaves.js';
import { limparHistorico, registrarNoHistorico } from './historico.js';
import { criarPostDeIa } from './servidor.js';

afterEach(() => {
  cleanup();
  apagarChaves();
  limparHistorico();
});

describe('chaves de IA', () => {
  it('ficam no sessionStorage, não no localStorage, e vão só as preenchidas', () => {
    gravarChave('anthropic', '  sk-ant-abc123456789  ');
    expect(lerChaves().anthropic).toBe('sk-ant-abc123456789');
    expect(sessionStorage.getItem('cbleague:chave:anthropic')).toBe('sk-ant-abc123456789');
    expect(globalThis.localStorage?.getItem('cbleague:chave:anthropic') ?? null).toBeNull();
    expect(cabecalhosDasChaves()).toEqual({ 'x-chave-anthropic': 'sk-ant-abc123456789' });
  });

  it('apagar tira as duas', () => {
    gravarChave('anthropic', 'a');
    gravarChave('openai', 'b');
    apagarChaves();
    expect(lerChaves()).toEqual({ groq: '', gemini: '', anthropic: '', openai: '' });
    expect(sessionStorage.getItem('cbleague:chave:openai')).toBeNull();
  });

  it('resumir não mostra a chave inteira', () => {
    expect(resumirChave('sk-ant-1234567890abcd')).toBe('sk-ant…abcd');
    expect(resumirChave('curta')).toBe('•••••');
  });

  it('o botão conta as chaves e o painel diz onde elas ficam', () => {
    render(<BotaoDeChaves />);
    const botao = screen.getByRole('button', { name: /chaves de IA/ });
    expect(botao.textContent).toContain('nenhuma');
    fireEvent.click(botao);
    const campos = screen.getByRole('dialog').querySelectorAll('input[type="password"]');
    expect(campos).toHaveLength(4);
    fireEvent.change(campos[0]!, { target: { value: 'gsk_teste-0000' } });
    expect(lerChaves().groq).toBe('gsk_teste-0000');
    expect(botao.textContent).toContain('1');
    expect(botao.getAttribute('data-completo')).toBe('sim');
    expect(screen.getByText(/só nesta aba do navegador/)).toBeTruthy();
  });
});

describe('pedido ao servidor', () => {
  it('leva as chaves no cabeçalho e devolve o erro do servidor como mensagem', async () => {
    gravarChave('openai', 'sk-o');
    const buscar = vi.fn(async () => new Response(JSON.stringify({ erro: 'a chave da OpenAI foi recusada' }), { status: 401 }));
    const postar = criarPostDeIa('http://x', buscar);
    await expect(postar('/imagens', {}, 'imagem')).rejects.toThrow('a chave da OpenAI foi recusada');
    const [, init] = buscar.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['x-chave-openai']).toBe('sk-o');
  });
});

describe('histórico da sessão', () => {
  const base = { desafioId: 'duas-somas', desafioTitulo: 'Duas somas', linguagem: 'javascript' } as const;

  it('vazio diz como encher', () => {
    render(<PaginaDeHistorico onAbrirDesafio={() => {}} />);
    expect(screen.getByText(/nada ainda/)).toBeTruthy();
  });

  it('lista do mais novo ao mais velho, filtra por serviço e mostra falhas', () => {
    registrarNoHistorico({ ...base, servico: 'avaliacao', fase: 'erro', mensagem: 'chave recusada' });
    registrarNoHistorico({ ...base, servico: 'imagem', fase: 'erro', mensagem: 'bloqueada pela moderação' });
    render(<PaginaDeHistorico onAbrirDesafio={() => {}} />);

    const itens = screen.getAllByRole('listitem');
    expect(itens).toHaveLength(2);
    expect(itens[0]!.textContent).toContain('bloqueada pela moderação');

    fireEvent.click(screen.getByRole('button', { name: /^avaliação/ }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /^áudio/ }));
    expect(screen.getByText(/nenhuma resposta deste serviço/)).toBeTruthy();
  });

  it('abrir uma entrada mostra o detalhe e leva ao desafio', () => {
    registrarNoHistorico({ ...base, servico: 'duvida', fase: 'erro', mensagem: 'áudio vazio' });
    const abrir = vi.fn();
    render(<PaginaDeHistorico onAbrirDesafio={abrir} />);
    fireEvent.click(screen.getByRole('button', { expanded: false }));
    fireEvent.click(screen.getByRole('button', { name: 'abrir o desafio' }));
    expect(abrir).toHaveBeenCalledWith('duas-somas');
  });

  it('limpar apaga tudo', () => {
    registrarNoHistorico({ ...base, servico: 'avaliacao', fase: 'erro', mensagem: 'x' });
    render(<PaginaDeHistorico onAbrirDesafio={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'limpar histórico' }));
    expect(screen.getByText(/nada ainda/)).toBeTruthy();
  });
});

describe('IA no navegador (site estático)', () => {
  it('sem chave, diz qual falta sem chamar ninguém', async () => {
    const buscar = vi.fn();
    const postar = criarPostDeIa('http://x', buscar, true);
    await expect(postar('/avaliacoes', { desafioId: 'duas-somas', linguagem: 'javascript', codigo: 'x' }, 'avaliação')).rejects.toThrow(
      /falta uma chave de IA para o texto/,
    );
    expect(buscar).not.toHaveBeenCalled();
  });

  it('sem chave de texto, a imagem diz que serve Groq, Gemini ou Anthropic', async () => {
    gravarChave('openai', 'sk-o');
    const postar = criarPostDeIa('http://x', vi.fn(), true);
    await expect(postar('/imagens', { desafioId: 'duas-somas', linguagem: 'javascript', codigo: 'x' }, 'imagem')).rejects.toThrow(
      /Groq ou do Gemini/,
    );
  });
});
