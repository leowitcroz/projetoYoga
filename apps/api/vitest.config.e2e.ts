import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],

    /**
     * O `beforeAll` de cada arquivo sobe uma aplicação Nest inteira contra o
     * banco de verdade, e os onze arquivos sobem ao mesmo tempo. Com os 10s
     * que o vitest dá por padrão, a suíte passava ou falhava conforme a
     * máquina estivesse ocupada — e falha por relógio não diz nada sobre o
     * código. O limite segue existindo, só que largo o bastante para só
     * disparar quando algo travou de verdade.
     */
    hookTimeout: 60_000,
  },
});
