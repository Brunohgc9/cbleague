#!/usr/bin/env node
/**
 * Mantém o vault do Obsidian (docs/interno/vault/) honesto.
 *
 * Faz duas coisas, e a segunda é a que importa:
 *
 *   1. Gera `00-INDEX.md` e os hubs em `areas/` a partir do frontmatter das
 *      notas. O índice nunca fica velho porque ninguém o escreve.
 *   2. VALIDA o vault, e sai com código 1 se algo estiver errado:
 *        - todo caminho em `arquivos:` existe no repositório;
 *        - todo [[link]] aponta para uma nota que existe;
 *        - nenhuma nota passa de 150 linhas, o índice de 60;
 *        - ids únicos; frontmatter completo; toda nota tem "**Resumo:**".
 *
 * Uma nota que cita um arquivo que não existe mais é pior do que nenhuma nota:
 * a próxima sessão confia nela e não confere. Por isso a checagem de caminho é
 * o coração disto — e por isso roda no CI.
 *
 * O objetivo do vault é economizar contexto: uma sessão lê SÓ o índice (≤60
 * linhas) e segue os links do que a tarefa exige. O grafo do Obsidian é a vista;
 * quem economiza é o índice curto mais as notas pequenas e ligadas.
 *
 * Uso: npm run vault
 */
import fs from 'node:fs';
import path from 'node:path';

const RAIZ_DO_REPO = process.cwd();
const VAULT = path.join(RAIZ_DO_REPO, 'docs', 'interno', 'vault');
const LIMITE_NOTA = 150;
const LIMITE_INDICE = 60;
const AREAS_GERADAS = 'areas';

const erros = [];
const avisos = [];

/* ── leitura ─────────────────────────────────────────────────────────────── */

function arquivosMd(dir) {
  const achados = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === AREAS_GERADAS) continue; // gerado: não é fonte
      achados.push(...arquivosMd(p));
    } else if (e.name.endsWith('.md') && e.name !== '00-INDEX.md') {
      achados.push(p);
    }
  }
  return achados;
}

function lerValor(bruto) {
  const v = bruto.trim();
  if (v.startsWith('[') && v.endsWith(']')) {
    const miolo = v.slice(1, -1).trim();
    return miolo === '' ? [] : miolo.split(',').map((x) => x.trim());
  }
  return v;
}

function lerNota(caminho) {
  const texto = fs.readFileSync(caminho, 'utf8').replace(/\r\n/g, '\n');
  const m = texto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const relativo = path.relative(VAULT, caminho);
  if (!m) {
    erros.push(`${relativo}: sem frontmatter`);
    return null;
  }

  const meta = {};
  for (const linha of m[1].split('\n')) {
    const i = linha.indexOf(':');
    if (i > 0) meta[linha.slice(0, i).trim()] = lerValor(linha.slice(i + 1));
  }

  const corpo = m[2];
  const resumo = corpo.match(/\*\*Resumo:\*\*\s*(.+)/)?.[1]?.trim() ?? '';
  const titulo = corpo.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.basename(caminho, '.md');

  return {
    meta,
    corpo,
    resumo,
    titulo,
    relativo,
    arquivo: path.basename(caminho, '.md'),
    linhas: texto.split('\n').length,
  };
}

/* ── validação ───────────────────────────────────────────────────────────── */

function validar(notas) {
  const ids = new Map();
  const alvos = new Set(['00-INDEX']);
  for (const n of notas) alvos.add(n.arquivo);

  for (const n of notas) {
    const { meta } = n;

    for (const campo of ['id', 'tipo', 'area', 'status']) {
      if (!meta[campo]) erros.push(`${n.relativo}: falta o campo "${campo}" no frontmatter`);
    }

    if (meta.id) {
      if (ids.has(meta.id)) erros.push(`${n.relativo}: id "${meta.id}" repetido (já em ${ids.get(meta.id)})`);
      ids.set(meta.id, n.relativo);
    }

    if (n.resumo === '') erros.push(`${n.relativo}: sem a linha "**Resumo:**"`);

    if (n.linhas > LIMITE_NOTA) {
      erros.push(`${n.relativo}: ${n.linhas} linhas (limite ${LIMITE_NOTA}) — divida a nota`);
    }

    // Todo caminho citado tem que existir. É a checagem que justifica o vault.
    for (const caminho of Array.isArray(meta.arquivos) ? meta.arquivos : []) {
      if (!fs.existsSync(path.join(RAIZ_DO_REPO, caminho))) {
        erros.push(`${n.relativo}: o arquivo "${caminho}" não existe no repositório`);
      }
    }

    for (const m of n.corpo.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
      if (!alvos.has(m[1].trim())) erros.push(`${n.relativo}: [[${m[1]}]] não aponta para nenhuma nota`);
    }
  }
}

/* ── geração ─────────────────────────────────────────────────────────────── */

const ROTULO_DE_AREA = {
  aprender: 'Aprender',
  desafios: 'Desafios',
  competir: 'Competir',
  identidade: 'Identidade e progressão',
  plataforma: 'Plataforma',
  problemas: 'Problemas',
  codigo: 'Código como está',
  decisoes: 'Decisões',
  armadilhas: 'Armadilhas',
  trabalho: 'Como trabalhar',
};

const ORDEM_DE_AREA = Object.keys(ROTULO_DE_AREA);
const AREAS_DE_PEDIDO = ['aprender', 'desafios', 'competir', 'identidade', 'plataforma'];
const PESO = { alta: 0, media: 1, baixa: 2 };

const ehAberto = (n) => ['aberto', 'bloqueado'].includes(String(n.meta.status));

function curto(texto, max = 100) {
  const limpo = texto.replace(/\*\*/g, '').replace(/`/g, '');
  return limpo.length > max ? `${limpo.slice(0, max - 1).trimEnd()}…` : limpo;
}

const link = (n, rotulo = n.meta.id) => `[[${n.arquivo}|${rotulo}]]`;

function gerarHub(area, notas) {
  const doArea = notas
    .filter((n) => n.meta.area === area)
    .sort((a, b) => String(a.meta.id).localeCompare(String(b.meta.id), 'pt', { numeric: true }));

  const linhas = [
    `# ${ROTULO_DE_AREA[area] ?? area}`,
    '',
    `**Resumo:** ${doArea.length} notas. Gerado por \`npm run vault\` — não edite à mão.`,
    '',
    ...doArea.map((n) => `- ${link(n)} [${n.meta.status}] ${curto(n.titulo.replace(/^[^—]+—\s*/, ''), 80)}`),
    '',
    '## Relacionados',
    '- [[00-INDEX]]',
  ];
  return linhas.join('\n') + '\n';
}

function gerarIndice(notas) {
  const por = (area) => notas.filter((n) => n.meta.area === area);
  const conta = (lista, status) => lista.filter((n) => n.meta.status === status).length;

  const linhas = [
    '---',
    'id: INDEX',
    'tipo: indice',
    'area: indice',
    'status: vigente',
    '---',
    '# CBLeague — índice',
    '',
    '**Resumo:** plataforma onde o estudante vê a máquina executando o próprio código, é obrigado a prever, e disputa isso contra outra pessoa. Este é o único arquivo que toda sessão lê.',
    '',
    '**Como usar:** leia só este índice → siga os links do que a tarefa exige → ao terminar, atualize as notas tocadas e rode `npm run vault`. Detalhe: [[W2-antes-de-comecar-uma-sessao|W2]].',
    '',
    '## Pedidos (49) — estado real',
  ];

  for (const area of AREAS_DE_PEDIDO) {
    const l = por(area);
    linhas.push(
      `- [[${AREAS_GERADAS}/${area}|${ROTULO_DE_AREA[area]}]]: ${conta(l, 'feito')} feito · ${conta(l, 'parcial')} parcial · ${conta(l, 'falta')} falta${conta(l, 'bloqueado') ? ` · ${conta(l, 'bloqueado')} bloqueado` : ''}`,
    );
  }

  const abertos = notas
    .filter((n) => n.meta.tipo === 'problema' && ehAberto(n))
    .sort((a, b) => (PESO[a.meta.prioridade] ?? 3) - (PESO[b.meta.prioridade] ?? 3) || String(a.meta.id).localeCompare(String(b.meta.id)));
  const resolvidos = notas.filter((n) => n.meta.tipo === 'problema' && n.meta.status === 'resolvido').length;

  linhas.push('', `## Problemas abertos (${abertos.length}) · resolvidos: ${resolvidos}`);
  for (const n of abertos.filter((x) => x.meta.prioridade === 'alta')) {
    linhas.push(`- ${link(n)} [alta] ${curto(n.titulo.replace(/^[^—]+—\s*/, ''), 78)}`);
  }
  const resto = abertos.filter((x) => x.meta.prioridade !== 'alta');
  if (resto.length) linhas.push(`- demais (${resto.length}): ${resto.map((n) => link(n)).join(' ')} — ver [[${AREAS_GERADAS}/problemas|problemas]]`);

  linhas.push(
    '',
    '## O código como está (comece aqui para entender o projeto)',
    '- [[MC-mapa-do-codigo|MC mapa]] · [[RN-regras-de-negocio|RN regras]] · [[AS-arquitetura-como-construida|AS arquitetura]] · [[ID-ideia-do-projeto|ID ideia]] · [[OR-origem-e-divergencias|OR origem]]',
    '',
    '## O que decide tudo',
    '- Contrato e regras: [[RG-regras-de-codigo|RG]] · arquitetura-alvo (proposta): [[AR-arquitetura-alvo|AR]] · ADRs: [[ADR-indice-das-adrs|ADR]]',
    '- Decisões: [[DC1-duas-camadas-de-execucao|DC1]] [[DC2-backend-aspnet-core|DC2]] [[DC3-glicko-2|DC3]] [[DC4-big-o-empirico|DC4]] [[DC5-sem-detector-de-ia|DC5]] · princípios [[PP1-nunca-so-assistir|PP1]] [[PP2-ensinar-a-maquina-primeiro|PP2]] [[PP3-um-unico-campo-de-visao|PP3]] [[PP4-o-andaime-tem-que-morrer|PP4]]',
    '- **Parado esperando o Bruno + próximo passo:** [[W3-aguardando-o-bruno|W3]]',
    '- Trabalho: [[W1-como-o-bruno-trabalha|W1]] · fontes completas de contexto: [[FT-fontes-de-contexto-completas|FT]] · chaves de API: [[S2-seguranca-de-chaves|S2]] · armadilhas: [[areas/armadilhas|lista]]',
    '',
    '## Hubs',
    `- ${['codigo', 'decisoes', 'trabalho'].map((a) => `[[${AREAS_GERADAS}/${a}|${ROTULO_DE_AREA[a]}]]`).join(' · ')}`,
  );

  return linhas.join('\n') + '\n';
}

/* ── execução ────────────────────────────────────────────────────────────── */

if (!fs.existsSync(VAULT)) {
  console.error(`Não achei ${path.relative(RAIZ_DO_REPO, VAULT)}. Rode da raiz do repositório.`);
  process.exit(1);
}

const notas = arquivosMd(VAULT).map(lerNota).filter(Boolean);
validar(notas);

const dirAreas = path.join(VAULT, AREAS_GERADAS);
fs.mkdirSync(dirAreas, { recursive: true });
for (const a of ORDEM_DE_AREA) {
  if (notas.some((n) => n.meta.area === a)) fs.writeFileSync(path.join(dirAreas, `${a}.md`), gerarHub(a, notas));
}

const indice = gerarIndice(notas);
const linhasDoIndice = indice.split('\n').length - 1;
if (linhasDoIndice > LIMITE_INDICE) {
  erros.push(`00-INDEX.md: ${linhasDoIndice} linhas (limite ${LIMITE_INDICE}) — o índice engordou; corte`);
}
fs.writeFileSync(path.join(VAULT, '00-INDEX.md'), indice);

const porTipo = {};
for (const n of notas) porTipo[n.meta.tipo] = (porTipo[n.meta.tipo] ?? 0) + 1;

console.log(`vault: ${notas.length} notas (${Object.entries(porTipo).map(([k, v]) => `${v} ${k}`).join(', ')}) · índice: ${linhasDoIndice} linhas`);
for (const a of avisos) console.warn(`aviso: ${a}`);
if (erros.length) {
  console.error(`\n${erros.length} problema(s) no vault:`);
  for (const e of erros) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('vault: ok — todo caminho existe, todo link resolve');
