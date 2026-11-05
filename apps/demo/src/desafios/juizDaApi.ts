/**
 * A instância do cliente do juiz que o app usa.
 *
 * A URL vem do ambiente porque a API muda de lugar entre a máquina de quem
 * desenvolve e a produção; o padrão é a porta que `dotnet run` abre. Ela precisa
 * estar em `OrigensPermitidas` da API para o browser aceitar a resposta (CORS).
 */
import { criarClienteDoJuiz } from './juiz.js';

const URL_PADRAO = 'http://localhost:5000';

export const juizDaApi = criarClienteDoJuiz({
  baseUrl: (import.meta.env.VITE_JUIZ_URL as string | undefined) ?? URL_PADRAO,
});
