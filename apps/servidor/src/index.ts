import { criarAvaliador } from './avaliacao.js';
import { fileURLToPath } from 'node:url';

import { criarServidor } from './http.js';
import { juizPorHttp } from './juiz.js';
import { Sala } from './sala.js';
import { MuralDeSolucoes, referenciasDoRepositorio } from './solucoes.js';

const juiz = juizPorHttp(process.env.JUIZ_URL ?? 'http://localhost:5000');
const porta = Number(process.env.PORTA ?? 5100);
// Origens do browser autorizadas a ler as respostas, separadas por vírgula.
const origens = (process.env.ORIGENS_PERMITIDAS ?? 'http://localhost:5183')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// A avaliação por IA lê ANTHROPIC_API_KEY do ambiente na primeira chamada;
// sem chave, o resto do servidor funciona e só a rota /avaliacoes avisa.
// O mural de soluções: as publicadas num JSON local, mais as de referência.
// Os caminhos-padrão são relativos a este arquivo (dist/index.js), não ao cwd.
const aqui = (relativo: string): string => fileURLToPath(new URL(relativo, import.meta.url));
const mural = new MuralDeSolucoes(
  process.env.SOLUCOES_ARQUIVO ?? aqui('../dados/solucoes.json'),
  juiz,
  referenciasDoRepositorio(juiz, process.env.GABARITOS_DIR ?? aqui('../../api/tests/CBLeague.Api.Testes/Gabaritos')),
);

criarServidor(new Sala({ juiz }), origens, criarAvaliador(), mural).listen(porta, () => {
  console.log(`servidor da partida ouvindo em :${porta}`);
});
