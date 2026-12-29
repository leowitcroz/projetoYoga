import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    setupFiles: ['./test/ambiente-de-teste.ts'],
    root: './',
    include: ['**/*.e2e-spec.ts'],

    /**
     * Os testes de disputa ficam de fora: eles prendem uma linha que todas as
     * outras suítes leem, e como aqui os arquivos rodam em paralelo contra o
     * mesmo banco, isso derrubava um worker a cada três execuções. Rodam no
     * passo seguinte do `npm test`, sozinhos, pelo `vitest.config.disputa.ts`.
     */
    exclude: ['**/node_modules/**', '**/*.disputa-spec.ts'],

    /**
     * O `beforeAll` de cada arquivo sobe uma aplicação Nest inteira contra o
     * banco de verdade, e os onze arquivos sobem ao mesmo tempo. Com os 10s
     * que o vitest dá por padrão, a suíte passava ou falhava conforme a
     * máquina estivesse ocupada — e falha por relógio não diz nada sobre o
     * código. O limite segue existindo, só que largo o bastante para só
     * disparar quando algo travou de verdade.
     */
    hookTimeout: 60_000,

    /**
     * Um arquivo por vez.
     *
     * Rodando em paralelo, esta suite perdia worker em tres de cada quatro
     * execucoes: o vitest reportava "Worker exited unexpectedly" e os testes
     * daquele arquivo **nao contavam como falha** — sumiam da contagem, e o
     * portao fechava verde com 327 de 358.
     *
     * O que foi descartado por medicao, e nao por palpite:
     *
     * - **Conexao de banco.** Amostrando `pg_stat_activity` durante a suite
     *   inteira, o pico foi de 25 conexoes de 100, e o log do Postgres nao
     *   tem nenhum "too many clients". Baixar `maxWorkers` de 6 para 4 so
     *   mudou o ritmo da falha.
     * - **Servidores de desenvolvimento no ar.** Havia um `nest start --watch`
     *   reiniciando a API contra este mesmo banco; encerra-lo ajudou, mas a
     *   falha continuou.
     * - **`pool: 'threads'`.** Tira o "Worker exited", e piora: derruba o
     *   processo inteiro com 0xC0000409 quando a suite roda dentro do
     *   `npm test` da raiz.
     *
     * Com um arquivo por vez, tres execucoes seguidas deram 358 de 358. Custa
     * 39 segundos a mais (26s para 65s), que e o preco de um portao que
     * significa alguma coisa.
     *
     * Cada arquivo sobe uma aplicacao Nest inteira contra o banco de verdade,
     * e e dessa concorrencia que vem a instabilidade — a mesma razao pela
     * qual `vitest.config.disputa.ts` ja roda sequencial.
     */
    fileParallelism: false,
  },
});
