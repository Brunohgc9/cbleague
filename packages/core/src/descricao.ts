/**
 * Descrição textual do passo — a visualização para quem não vê a visualização.
 *
 * Isto não é "acessibilidade como polimento final". Uma pessoa cega precisa
 * conseguir seguir o algoritmo; se ela não consegue, o componente não está
 * pronto. E o efeito colateral é que **todo mundo** ganha: a mesma frase vira
 * legenda, vira narração e vira o texto que o professor projeta.
 *
 * Sai daqui em português, com o valor junto do índice — "comparando 5 (índice 2)
 * com 2 (índice 3)" — porque índice sem valor não diz nada e valor sem índice
 * não localiza.
 */
import { formatarValor } from './scene.js';
import type { Json, TraceEvent } from './protocol.js';
import type { State } from './state.js';

function descreverNo(estado: State, id: string): string {
  const no = estado.nodes.get(id);
  if (no === undefined) return id;

  const valor = formatarValor(no.value);
  const posicao = no.slot !== undefined ? ` (índice ${no.slot})` : '';
  const rotulo = no.label !== undefined ? ` ${no.label}` : '';

  if (valor === '' && rotulo === '') return `elemento ${id}`;
  return `${valor !== '' ? valor : rotulo.trim()}${posicao}`;
}

const COMPARACAO: Record<-1 | 0 | 1, string> = {
  [-1]: 'o primeiro é menor',
  [0]: 'são iguais',
  [1]: 'o primeiro é maior',
};

const PAPEIS: Record<string, string> = {
  sorted: 'já está no lugar final',
  active: 'está ativo',
  visited: 'foi visitado',
  frontier: 'está na fronteira',
  candidate: 'é candidato',
  pivot: 'é o pivô',
  window: 'está na janela',
  path: 'está no caminho',
  ghost: 'saiu de escopo',
  error: 'está com erro',
};

/**
 * Descreve o evento que acabou de ser aplicado, usando o estado **depois** dele.
 * Devolve string vazia quando o evento não tem o que anunciar.
 */
export function descreverPasso(estado: State, evento: TraceEvent | undefined): string {
  if (evento === undefined) return 'início da execução';

  switch (evento.e) {
    case 'cmp':
      return `comparando ${descreverNo(estado, evento.a)} com ${descreverNo(estado, evento.b)}: ${COMPARACAO[evento.r]}`;

    case 'swap':
      return `trocando ${descreverNo(estado, evento.a)} com ${descreverNo(estado, evento.b)}`;

    case 'read':
      return `lendo ${descreverNo(estado, evento.id)}`;

    case 'set':
      return `escrevendo ${formatarValor(evento.value as Json)} em ${descreverNo(estado, evento.id)}`;

    case 'node':
      return `novo elemento ${descreverNo(estado, evento.id)}`;

    case 'drop':
      return `elemento ${evento.id} removido`;

    case 'link':
      return `ligando ${descreverNo(estado, evento.from)} a ${descreverNo(estado, evento.to)}${
        evento.slot !== undefined ? ` pelo lado ${traduzirSlot(evento.slot)}` : ''
      }`;

    case 'unlink':
      return `desfazendo ligação de ${descreverNo(estado, evento.from)}`;

    case 'point':
      return evento.to === null
        ? `ponteiro ${evento.name} não aponta para nada`
        : `ponteiro ${evento.name} vai para ${descreverNo(estado, evento.to)}`;

    case 'mark': {
      const quais = evento.ids.map((id) => descreverNo(estado, id)).join(', ');
      return `${quais}: ${PAPEIS[evento.role] ?? evento.role}`;
    }

    case 'unmark':
      return `marcação removida de ${evento.ids.length} elemento(s)`;

    case 'branch':
      return `${evento.label}: ${evento.taken ? 'sim' : 'não'}`;

    case 'push': {
      const args = (evento.args ?? []).map((a) => formatarValor(a)).join(', ');
      const frame = estado.frames.get(evento.frame);
      const profundidade = frame !== undefined ? `, profundidade ${frame.depth}` : '';
      return `chamando ${evento.fn}(${args})${profundidade}`;
    }

    case 'pop': {
      const frame = estado.frames.get(evento.frame);
      const nome = frame !== undefined ? `${frame.fn}(${frame.args.map((a) => formatarValor(a)).join(', ')})` : evento.frame;
      return evento.value === undefined
        ? `${nome} retornou`
        : `${nome} devolveu ${formatarValor(evento.value)}`;
    }

    case 'line':
      return `linha ${evento.n}`;

    case 'say':
      return evento.text;

    case 'inv':
      return `invariante: ${evento.text}${evento.holds ? '' : ' — quebrado'}`;

    case 'cost':
      return `${evento.label}: ${estado.costs.get(evento.label) ?? evento.n}`;

    case 'predict':
      return `pergunta: ${evento.q}`;

    case 'fault':
      return `falha: ${evento.msg}`;

    default:
      return '';
  }
}

function traduzirSlot(slot: string): string {
  if (slot === 'left' || slot === 'l') return 'esquerdo';
  if (slot === 'right' || slot === 'r') return 'direito';
  if (slot === 'next') return 'próximo';
  if (slot === 'parent') return 'pai';
  return slot;
}

/**
 * Representação textual navegável da cena — o que o leitor de tela percorre
 * quando a pessoa entra na visualização com o teclado.
 */
export function descreverElemento(estado: State, id: string): string {
  const no = estado.nodes.get(id);
  if (no === undefined) return id;

  const partes: string[] = [descreverNo(estado, id)];

  for (const papel of no.roles) partes.push(PAPEIS[papel] ?? papel);

  const apontando = [...estado.pointers.entries()]
    .filter(([, destino]) => destino === id)
    .map(([nome]) => nome);
  if (apontando.length > 0) partes.push(`apontado por ${apontando.join(', ')}`);

  for (const aresta of estado.edges.values()) {
    if (aresta.from !== id) continue;
    partes.push(`${traduzirSlot(aresta.slot)}: ${descreverNo(estado, aresta.to)}`);
  }

  return partes.join('; ');
}
