/**
 * A aplicação, dentro da casca do LazyVim.
 *
 * Três áreas — início, aprender, competir — e a mesma moldura em volta das
 * três. A bufferline diz onde você está e qual tecla leva a cada lugar; a
 * statusline diz em que modo a sessão está e o que ela sabe sobre você.
 *
 * **Aprender** e **competir** não são telas parecidas por acaso: são o mesmo
 * produto em dois momentos. Quem aprende vê a máquina executando devagar; quem
 * compete usa o que aprendeu contra o relógio e contra alguém. O caminho de
 * volta para o estudo está a uma tecla de qualquer derrota.
 *
 * A conta é local e a statusline diz isso. O contador de acessos mostra a
 * origem — número sem procedência não serve para decidir nada.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';
import { DESAFIOS, type PerfilDeJogador } from '@cbleague/compete';

import { Aprender } from './aprender/Aprender.js';
import { Competicao } from './competicao/Competicao.js';
import { Casca, type Aba, type BlocoDeStatus, type Modo } from './casca/Casca.js';
import { Flutuante } from './casca/Flutuante.js';
import { Inicio } from './casca/Inicio.js';
import { LinhaDeComando, type Comando } from './casca/LinhaDeComando.js';
import { GRUPOS, destinoDe, useAtalhos, type Destino } from './casca/atalhos.js';
import { useRota, type Rota } from './casca/rota.js';
import { ListaDeDesafios } from './desafios/ListaDeDesafios.js';
import { BotaoDeChaves } from './ia/BotaoDeChaves.js';
import { PaginaDeHistorico } from './ia/PaginaDeHistorico.js';
import './ia/ia.css';
import { PaginaDeDesafio } from './desafios/PaginaDeDesafio.js';
import { Entrada } from './conta/Entrada.js';
import {
  carregarConta,
  esquecerConta,
  registrarAcesso,
  salvarConta,
  type Acessos,
} from './conta/armazenamento.js';

import '@cbleague/react/cbleague.css';
import './casca/casca.css';
import './casca/inicio.css';
import './aprender/aprender.css';
import './desafios/desafios.css';
import '@cbleague/visual/visual.css';
import './competicao/competicao.css';
import './competicao/codigo.css';
import './competicao/perfil.css';
import './competicao/ia.css';
import './conta/conta.css';

const ABAS: readonly Aba[] = [
  { id: 'inicio', rotulo: 'início', tecla: '⌂' },
  { id: 'aprender', rotulo: 'aprender', tecla: 'a' },
  { id: 'desafios', rotulo: 'desafios', tecla: 'c' },
  { id: 'competir', rotulo: 'competir', tecla: 'd' },
  { id: 'historico', rotulo: 'histórico', tecla: 'h' },
];

const TEMAS = ['storm', 'night', 'moon', 'day', 'estudio'];
const TEMAS_DE_TERMINAL = ['storm', 'night', 'moon', 'day'];

/**
 * O tema escolhido sobrevive ao recarregar — é conveniência de quem usa, então
 * mora no navegador. Armazenamento bloqueado (aba anônima, cookies desligados)
 * não pode derrubar a tela: aí o tema só não é lembrado.
 */
const CHAVE_DO_TEMA = 'cbleague:tema';

function temaSalvo(): string {
  try {
    const salvo = localStorage.getItem(CHAVE_DO_TEMA);
    return salvo !== null && TEMAS.includes(salvo) ? salvo : 'storm';
  } catch {
    return 'storm';
  }
}

function salvarTema(tema: string): void {
  try {
    localStorage.setItem(CHAVE_DO_TEMA, tema);
  } catch {
    // sem armazenamento: o tema vale só nesta visita
  }
}

type Sobreposicao = 'nenhuma' | 'comando' | 'ajuda';

export function App(): JSX.Element {
  const [rota, irPara] = useRota();
  const [conta, setConta] = useState<PerfilDeJogador | null>(null);
  const [visitante, setVisitante] = useState(false);
  const [acessos, setAcessos] = useState<Acessos | null>(null);
  const [partidas, setPartidas] = useState(0);
  const [tema, setTema] = useState(temaSalvo);
  // Para onde o botão de estilo volta ao sair do `estudio`: o último tema de terminal usado.
  const [terminal, setTerminal] = useState(() => (TEMAS_DE_TERMINAL.includes(temaSalvo()) ? temaSalvo() : 'storm'));

  useEffect(() => {
    salvarTema(tema);
    if (TEMAS_DE_TERMINAL.includes(tema)) setTerminal(tema);
  }, [tema]);

  const alternarEstilo = useCallback(() => {
    setTema((atual) => (atual === 'estudio' ? terminal : 'estudio'));
  }, [terminal]);
  const [sobre, setSobre] = useState<Sobreposicao>('nenhuma');

  useEffect(() => {
    const guardada = carregarConta();
    if (guardada !== null) {
      setConta(guardada.perfil);
      setPartidas(guardada.partidas);
    }
    void registrarAcesso().then(setAcessos);
  }, []);

  const gravar = (perfil: PerfilDeJogador): void => {
    // Contagem e gravação ficam fora do updater: escrever no armazenamento
    // dentro de um `setState` é efeito colateral em função que precisa ser pura.
    const total = partidas + 1;
    setPartidas(total);

    // Visitante não vira conta por ter terminado uma partida.
    //
    // Isto não é só respeitar o "só olhar, sem conta": `<Competicao>` é
    // chaveada pelo id da conta, então promover o visitante aqui **remontava**
    // a competição no exato segundo em que a partida acabava — e a tela de
    // resultado, com o rating e a classificação, ia embora antes de ser lida.
    // Um defeito que não dava erro em lugar nenhum; só sumia com o resultado.
    if (conta === null) return;

    setConta(perfil);
    salvarConta(perfil, total);
  };

  // O atalho de teclado fala em 'destino'; o roteador fala em 'rota'. Esta e a
  // unica traducao entre os dois, e ela mora aqui de proposito: o mapa de
  // teclas nao precisa saber que existe hash na URL.
  const irParaDestino = useCallback(
    (destino: Destino) => irPara({ nome: destino } as Rota),
    [irPara],
  );
  const voltar = useCallback(() => irPara({ nome: 'inicio' }), [irPara]);

  useAtalhos({
    onDestino: irParaDestino,
    onComando: () => setSobre('comando'),
    onAjuda: () => setSobre('ajuda'),
    onVoltar: voltar,
    ativo: sobre === 'nenhuma' && (conta !== null || visitante),
  });

  const comandos: readonly Comando[] = useMemo(
    () => [
      { nome: 'inicio', descricao: 'volta para a tela inicial', executar: () => irPara({ nome: 'inicio' }) },
      { nome: 'aprender', descricao: 'catálogo e visualizador', executar: () => irPara({ nome: 'aprender' }) },
      { nome: 'desafios', descricao: 'problemas para resolver', executar: () => irPara({ nome: 'desafios' }) },
      { nome: 'duelo', descricao: 'competição contra alguém', executar: () => irPara({ nome: 'competir' }) },
      { nome: 'ranking', descricao: 'a tabela e os perfis', executar: () => irPara({ nome: 'competir' }) },
      { nome: 'perfil', descricao: 'o seu perfil e conquistas', executar: () => irPara({ nome: 'competir' }) },
      { nome: 'historico', descricao: 'o que as IAs responderam na sessão', executar: () => irPara({ nome: 'historico' }) },
      {
        // Tema desconhecido volta para `storm` em vez de sumir com a tela:
        // comando digitado errado não pode deixar o produto sem cor nenhuma.
        nome: 'tema',
        descricao: 'storm · night · moon · day · estudio',
        executar: (arg: string) => setTema(TEMAS.includes(arg) ? arg : 'storm'),
      },
      {
        nome: 'sair',
        descricao: 'esquece a conta local',
        executar: () => {
          esquecerConta();
          setConta(null);
          setPartidas(0);
          setVisitante(false);
        },
      },
    ],
    [],
  );

  if (conta === null && !visitante) {
    return (
      <Entrada
        acessos={acessos}
        onEntrar={(perfil) => {
          setConta(perfil);
          salvarConta(perfil, 0);
          irPara({ nome: 'inicio' });
        }}
        onVisitar={() => setVisitante(true)}
      />
    );
  }

  const nome = conta?.nome ?? 'visitante';
  const modo: Modo = rota.nome === 'competir' ? 'partida' : 'aprendendo';

  const esquerda: readonly BlocoDeStatus[] = [
    { rotulo: 'conta', valor: `${nome} · local` },
    { rotulo: 'partidas', valor: String(partidas) },
  ];

  const direita: readonly BlocoDeStatus[] =
    acessos === null
      ? []
      : [
          {
            rotulo: acessos.origem === 'global' ? 'acessos' : 'acessos (local)',
            valor: acessos.total.toLocaleString('pt-BR'),
          },
        ];

  return (
    <>
      <Casca
        tema={tema}
        onAlternarEstilo={alternarEstilo}
        extras={<BotaoDeChaves />}
        abas={ABAS}
        ativa={rota.nome === 'desafio' ? 'desafios' : rota.nome}
        onTrocar={(id) => irParaDestino(id as Destino)}
        modo={modo}
        blocos={esquerda}
        direita={direita}
      >
        {rota.nome === 'inicio' && (
          <Inicio
            grupos={GRUPOS}
            legenda={`sessão de ${nome} — conta local, sem senha e sem e-mail`}
            onAcao={(tecla) => {
              const destino = destinoDe(tecla);
              if (destino !== undefined) irParaDestino(destino);
            }}
          />
        )}
        {rota.nome === 'aprender' && (
          <Aprender {...(rota.algoritmo !== undefined ? { algoritmo: rota.algoritmo } : {})} />
        )}

        {rota.nome === 'desafios' && (
          <ListaDeDesafios
            desafios={DESAFIOS}
            onAbrir={(id) => irPara({ nome: 'desafio', id })}
          />
        )}

        {rota.nome === 'desafio' && <AbrirDesafio id={rota.id} onVoltar={() => irPara({ nome: 'desafios' })} autor={conta?.nome} />}
        {rota.nome === 'historico' && <PaginaDeHistorico onAbrirDesafio={(id) => irPara({ nome: 'desafio', id })} />}
        {rota.nome === 'competir' && (
          <Competicao
            key={conta?.id ?? 'visitante'}
            {...(conta !== null ? { conta } : {})}
            onPerfilMudou={gravar}
          />
        )}
      </Casca>

      {sobre === 'comando' && (
        <LinhaDeComando comandos={comandos} onFechar={() => setSobre('nenhuma')} />
      )}

      {sobre === 'ajuda' && (
        <Flutuante titulo="ATALHOS" onFechar={() => setSobre('nenhuma')}>
          <Inicio
            grupos={GRUPOS}
            legenda="a mesma tabela que monta a tela inicial — não existe uma segunda lista"
            onAcao={(tecla) => {
              const destino = destinoDe(tecla);
              if (destino !== undefined) irParaDestino(destino);
              setSobre('nenhuma');
            }}
          />
        </Flutuante>
      )}
    </>
  );
}

/**
 * Resolve o id da rota num desafio.
 *
 * Id que não existe — link velho, ou alguém editando a URL na mão — devolve um
 * aviso com caminho de volta, e não uma tela branca. É o caso mais provável de
 * alguém chegar aqui por link compartilhado.
 */
function AbrirDesafio({
  id,
  onVoltar,
  autor,
}: {
  readonly id: string;
  readonly onVoltar: () => void;
  readonly autor: string | undefined;
}): JSX.Element {
  const desafio = DESAFIOS.find((d) => d.id === id);
  if (desafio === undefined) {
    return (
      <div className="desafios">
        <p className="diagnostico" role="alert">
          <span aria-hidden="true">●</span> não existe desafio com o id <code>{id}</code>
        </p>
        <button type="button" className="botao botao-discreto" onClick={onVoltar}>
          ← ver a lista
        </button>
      </div>
    );
  }
  return <PaginaDeDesafio desafio={desafio} onVoltar={onVoltar} autor={autor} />;
}
