import { criarServidor } from './http.js';
import { juizPorHttp } from './juiz.js';
import { Sala } from './sala.js';

const juiz = juizPorHttp(process.env.JUIZ_URL ?? 'http://localhost:5000');
const porta = Number(process.env.PORTA ?? 5100);

criarServidor(new Sala({ juiz })).listen(porta, () => {
  console.log(`servidor da partida ouvindo em :${porta}`);
});
