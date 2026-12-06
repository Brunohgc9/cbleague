#!/usr/bin/env node
/**
 * Tira os prints da apresentação: abre o Chrome sem janela, percorre o site
 * como uma pessoa faria e salva cada tela em docs/entrega/prints/*.png.
 *
 * Usa o protocolo de depuração do Chrome direto (WebSocket do Node), sem
 * Puppeteer nem Playwright: nenhuma dependência nova.
 *
 *   node docs/entrega/prints/capturar.mjs                 # telas do site, sem IA de verdade
 *   GROQ_KEY=... GEMINI_KEY=... node docs/entrega/prints/capturar.mjs --ia
 *                                                 # + avaliação e imagem com IA real
 *
 * As chaves do modo --ia vêm do ambiente do seu terminal e não são gravadas
 * em lugar nenhum. Precisa do site em http://localhost:5183 (npm run dev), do
 * servidor (apps/servidor, porta 5100) e do juiz (docker, porta 5000).
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = process.env.SITE ?? 'http://localhost:5183';
const PASTA = dirname(fileURLToPath(import.meta.url));
const COM_IA = process.argv.includes('--ia');
const CHROME = process.env.CHROME ?? 'google-chrome-stable';
const PORTA = 9333;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const perfil = mkdtempSync(join(tmpdir(), 'cbleague-prints-'));
const chrome = spawn(
  CHROME,
  ['--headless=new', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${perfil}`, '--hide-scrollbars', '--no-first-run', 'about:blank'],
  { stdio: 'ignore' },
);

let ws;
let proximo = 1;
const pendentes = new Map();
function cdp(method, params = {}) {
  const id = proximo++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pendentes.set(id, { resolve, reject }));
}

async function conectar() {
  for (let i = 0; i < 50; i++) {
    try {
      const alvos = await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json();
      const pagina = alvos.find((a) => a.type === 'page');
      if (pagina) {
        ws = new WebSocket(pagina.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener('open', r, { once: true }));
        ws.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          const p = pendentes.get(m.id);
          if (!p) return;
          pendentes.delete(m.id);
          m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
        });
        return;
      }
    } catch {
      /* o Chrome ainda está subindo */
    }
    await espera(200);
  }
  throw new Error('não deu para falar com o Chrome');
}

const js = async (expressao) =>
  (await cdp('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: true })).result.value;

async function tela(largura = 1512, altura = 860, celular = false) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: celular ? 2 : 1, mobile: celular });
}

async function ir(hash, ms = 1500) {
  await js(`location.hash = ${JSON.stringify(hash)}`);
  await espera(ms);
}

async function print(nome) {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(PASTA, `${nome}.png`), Buffer.from(data, 'base64'));
  console.log(`  ✓ ${nome}.png`);
}

/** Clica no primeiro botão (ou aba) cujo texto contém `texto`. */
async function clicar(texto, seletor = 'button, [role=tab]') {
  const ok = await js(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(seletor)})].find((b) => b.textContent.toLowerCase().includes(${JSON.stringify(texto.toLowerCase())}));
    if (!el) return false; el.click(); return true;
  })()`);
  if (!ok) throw new Error(`não achei "${texto}"`);
  await espera(400);
}

/** Troca todo o código do editor (CodeMirror) pelo texto dado. */
async function escrever(codigo) {
  await js(`document.querySelector('.cm-content')?.focus()`);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
  await cdp('Input.insertText', { text: codigo });
  await espera(500);
}

/** Cola um valor num campo do painel de chaves (rótulo contém `rotulo`). */
async function colarChave(rotulo, valor) {
  await js(`(() => {
    const campo = [...document.querySelectorAll('.chaves-de-ia-campo')].find((c) => c.textContent.includes(${JSON.stringify(rotulo)}));
    campo.querySelector('input').focus();
  })()`);
  await cdp('Input.insertText', { text: valor });
  await espera(300);
}

const JS_BOM = `function duasSomas(nums, alvo) {
  const visto = new Map(); // valor -> índice
  for (let i = 0; i < nums.length; i++) {
    if (visto.has(alvo - nums[i])) return [visto.get(alvo - nums[i]), i];
    visto.set(nums[i], i);
  }
  return [];
}`;

const CPP_BOM = `#include <unordered_map>
#include <vector>
using namespace std;

vector<int> duasSomas(vector<int> nums, int alvo) {
    unordered_map<int, int> visto;  // valor -> índice
    for (int i = 0; i < (int)nums.size(); i++) {
        auto achou = visto.find(alvo - nums[i]);
        if (achou != visto.end()) return {achou->second, i};
        visto[nums[i]] = i;
    }
    return {};
}`;

const CPP_RUIM = `#include <vector>
using namespace std;

vector<int> duasSomas(vector<int> nums, int alvo) {
    vector<int> copia = nums;
    for (int i = 0; i < copia.size(); i++) {
        for (int j = 0; j < copia.size(); j++) {
            if (copia[i] + copia[j] == alvo) {
                return {i, j};
            }
        }
    }
    return {-1, -1};
}`;

try {
  await conectar();
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await tela();
  console.log(`prints de ${SITE}`);

  // ── entrada e telas principais ──────────────────────────────────────────
  await cdp('Page.navigate', { url: `${SITE}/` });
  await espera(3000);
  await print('01-entrada');

  await js(`document.querySelector('input')?.focus()`);
  await cdp('Input.insertText', { text: 'Diogo' });
  await clicar('CRIAR CONTA');
  await espera(1500);
  await ir('#/inicio');
  await print('02-inicio');

  await ir('#/aprender', 2500);
  await print('03-aprender');

  await ir('#/desafios', 2000);
  await print('04-lista-de-desafios');

  await ir('#/competir', 2000);
  await print('05-competir');

  // ── página de desafio ───────────────────────────────────────────────────
  await ir('#/desafios/duas-somas', 3000);
  await print('06-desafio-enunciado');

  await clicar('editorial', '[role=tab]');
  await print('07-desafio-editorial');
  await clicar('enunciado', '[role=tab]');

  await escrever(JS_BOM);
  await clicar('rodar');
  await espera(2500);
  await print('08-rodar-javascript');

  await clicar('C++');
  await escrever(CPP_BOM);
  await clicar('submeter');
  await espera(12000);
  await print('09-submeter-cpp-aceito');

  await escrever(CPP_RUIM);
  await clicar('submeter');
  await espera(12000);
  await print('10-submeter-cpp-com-erro');

  // ── IA: chaves, avisos e alerta ─────────────────────────────────────────
  await clicar('avaliar com IA');
  await espera(800);
  await print('11-ia-falta-chave');

  await clicar('chaves de IA');
  await print('12-painel-de-chaves');

  if (COM_IA) {
    if (process.env.GROQ_KEY) await colarChave('Groq', process.env.GROQ_KEY);
    if (process.env.GEMINI_KEY) await colarChave('Gemini', process.env.GEMINI_KEY);
  } else {
    // Valor de teste, num site local: só para o alerta de dados sensíveis aparecer.
    await colarChave('Groq', 'gsk_valor_de_teste');
  }
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await espera(400);

  await escrever(`// autor: aluno.exemplo@puc.br\n${CPP_RUIM}`);
  await clicar('avaliar com IA');
  await espera(800);
  await print('13-alerta-de-dados-sensiveis');
  await clicar('cancelar e revisar');

  if (COM_IA) {
    await escrever(CPP_RUIM);
    await clicar('avaliar com IA');
    await espera(25000);
    await print('14-ia-avaliacao');

    await clicar('gerar imagem');
    await espera(60000);
    await print('15-ia-imagem-explicativa');
  } else {
    // Com o valor de teste, o Groq recusa: mostra o erro tratado e o histórico.
    await clicar('avaliar com IA');
    await clicar('enviar mesmo assim');
    await espera(5000);
    await print('14-ia-erro-tratado');
  }

  await ir('#/historico', 1500);
  await print('16-historico-da-sessao');

  // ── tema estúdio e celular ──────────────────────────────────────────────
  await ir('#/desafios', 1500);
  await clicar('estilo');
  await espera(800);
  await print('17-tema-estudio');
  await clicar('estilo');

  await tela(390, 844, true);
  await ir('#/desafios', 2000);
  await print('18-celular-lista');
  await ir('#/desafios/duas-somas', 2500);
  await print('19-celular-desafio');
} catch (erro) {
  console.error('falhou:', erro.message);
  process.exitCode = 1;
} finally {
  ws?.close();
  chrome.kill();
  await espera(500);
  rmSync(perfil, { recursive: true, force: true });
}
