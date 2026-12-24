import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

/**
 * Os testes de duas pessoas gravando ao mesmo tempo.
 *
 * Moram num passo próprio porque prendem no banco uma linha que as outras
 * suítes leem — a versão vigente do motor. Rodando junto com elas, em
 * paralelo e contra o mesmo banco, derrubavam um worker a cada três
 * execuções: a suíte ficava intermitente e a falha não dizia nada sobre o
 * código. Aqui, um arquivo por vez.
 */
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.disputa-spec.ts'],
    fileParallelism: false,
    hookTimeout: 60_000,
  },
});
