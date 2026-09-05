/**
 * Persistência local: a conta e o contador de acessos.
 *
 * ── Sobre o contador ───────────────────────────────────────────────────────
 *
 * Um contador de site precisa de estado compartilhado, e este build é estático
 * — não há servidor nosso para guardar número. As opções honestas eram três:
 *
 * 1. contar só neste navegador (é o seu contador, não o do site);
 * 2. subir um backend só para isso (caro em complexidade para um número);
 * 3. usar um contador público de terceiros.
 *
 * A escolha é a **3 com queda para a 1**: bate num contador público e gratuito
 * e, se ele não responder — offline, bloqueio, rede da faculdade —, mostra a
 * contagem local com o rótulo dizendo que é local. O que sai daqui é um
 * incremento anônimo numa chave; nenhum dado de quem está jogando.
 *
 * Quando existir backend, troque `CONTADOR_REMOTO` por um endpoint próprio e o
 * resto continua igual.
 */
import { lerConta, serializarConta, type ContaGuardada } from '@cbleague/compete';
import type { PerfilDeJogador } from '@cbleague/compete';

const CHAVE_DA_CONTA = 'cbleague:conta:v1';
const CHAVE_DO_CONTADOR = 'cbleague:acessos:v1';
const CHAVE_DA_SESSAO = 'cbleague:visitou:v1';

/** Contador público, sem cadastro e sem chave. Namespace/chave nossos. */
const CONTADOR_REMOTO = 'https://abacus.jasoncameron.dev/hit/cbleague-aed/acessos';

function armazenamento(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // Modo anônimo estrito e navegador com site data bloqueado caem aqui.
    return null;
  }
}

// ── conta ───────────────────────────────────────────────────────────────────

export function carregarConta(): ContaGuardada | null {
  return lerConta(armazenamento()?.getItem(CHAVE_DA_CONTA) ?? null);
}

export function salvarConta(perfil: PerfilDeJogador, partidas: number): void {
  try {
    armazenamento()?.setItem(CHAVE_DA_CONTA, serializarConta(perfil, partidas));
  } catch {
    // Sem armazenamento, a conta vale só para esta aba. A tela já avisa que a
    // conta é local; falhar em silêncio aqui é melhor do que travar o jogo.
  }
}

export function esquecerConta(): void {
  try {
    armazenamento()?.removeItem(CHAVE_DA_CONTA);
  } catch {
    /* nada a fazer */
  }
}

// ── contador de acessos ─────────────────────────────────────────────────────

export interface Acessos {
  readonly total: number;
  readonly origem: 'global' | 'local';
}

function contarLocal(): number {
  const guardado = Number(armazenamento()?.getItem(CHAVE_DO_CONTADOR) ?? '0');
  const total = Number.isFinite(guardado) ? guardado + 1 : 1;
  try {
    armazenamento()?.setItem(CHAVE_DO_CONTADOR, String(total));
  } catch {
    /* nada a fazer */
  }
  return total;
}

/**
 * Registra o acesso e devolve o total.
 *
 * Conta **uma vez por sessão do navegador**: recarregar a página cinco vezes
 * enquanto se programa não são cinco acessos, e um contador que se engana para
 * cima não serve para decidir nada.
 */
export async function registrarAcesso(): Promise<Acessos> {
  const jaVisitou = (() => {
    try {
      return window.sessionStorage.getItem(CHAVE_DA_SESSAO) === 'sim';
    } catch {
      return false;
    }
  })();

  try {
    // `hit` incrementa; `get` só lê. Recarregar não infla o número.
    const url = jaVisitou ? CONTADOR_REMOTO.replace('/hit/', '/get/') : CONTADOR_REMOTO;
    const resposta = await fetch(url, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(String(resposta.status));

    const dados = (await resposta.json()) as { value?: number };
    if (typeof dados.value !== 'number') throw new Error('resposta sem contagem');

    if (!jaVisitou) {
      try {
        window.sessionStorage.setItem(CHAVE_DA_SESSAO, 'sim');
      } catch {
        /* nada a fazer */
      }
      contarLocal();
    }

    return { total: dados.value, origem: 'global' };
  } catch {
    // Sem rede ou contador fora do ar: mostra o número local, rotulado.
    return { total: jaVisitou ? Number(armazenamento()?.getItem(CHAVE_DO_CONTADOR) ?? '1') : contarLocal(), origem: 'local' };
  }
}
