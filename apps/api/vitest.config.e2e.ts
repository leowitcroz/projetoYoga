import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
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
     * Seis arquivos por vez, e não os dezoito.
     *
     * Cada arquivo sobe uma aplicação Nest com o seu próprio `PrismaService`,
     * e o pool do `@prisma/adapter-pg` abre até dez conexões. Dezoito em
     * paralelo passam das 100 conexões que o Postgres aceita, e o worker que
     * recebe o "too many connections" morre inteiro: o vitest reporta
     * "Worker exited unexpectedly" e os testes daquele arquivo **não contam
     * como falha** — somem da contagem. Era isso que fazia o portão fechar
     * verde com 280 de 301 testes.
     *
     * **Baixado de seis para quatro na F6.5.5.** Com seis, o "Worker exited
     * unexpectedly" voltou a aparecer em toda rodada da raiz, onde esta
     * suíte divide a máquina com as outras cinco: sozinha ela passava (382
     * de 382), logo depois das outras caía para 337 e 360. Seis era folga
     * para a suíte sozinha, não para ela junto do resto.
     *
     * Quatro × 10 = 40 conexões.
     */
    maxWorkers: 4,
  },
});
