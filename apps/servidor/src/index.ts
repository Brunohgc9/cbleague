import { criarServidor } from './http.js';
import { juizPorHttp } from './juiz.js';
import { Sala } from './sala.js';

const juiz = juizPorHttp(process.env.JUIZ_URL ?? 'http://localhost:5000');
const porta = Number(process.env.PORTA ?? 5100);
// Origens do browser autorizadas a ler as respostas, separadas por vírgula.
const origens = (process.env.ORIGENS_PERMITIDAS ?? 'http://localhost:5183')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

criarServidor(new Sala({ juiz }), origens).listen(porta, () => {
  console.log(`servidor da partida ouvindo em :${porta}`);
});
