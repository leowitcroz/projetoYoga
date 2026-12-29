import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

/**
 * Os testes que mexem na versão vigente do motor.
 *
 * Moram num passo próprio porque prendem no banco uma linha que as outras
 * suítes leem — a versão vigente do motor é global, e trocá-la muda a
 * recomendação de quem estiver chamando `/hoje` ao lado. Aqui, um arquivo
 * por vez.
 *
 * São dois: `motor-disputa`, duas pessoas gravando ao mesmo tempo, e
 * `motor-config`, que ativa versões de teste. O segundo veio da suíte e2e na
 * F6.5.8. Lá ele tentava se proteger devolvendo a v1 num `afterEach`, mas
 * isso é uma janela, não uma trava: o `hoje.e2e-spec.ts` pede `/hoje` duas
 * vezes seguidas e exige o mesmo resultado, e uma troca de pesos no meio
 * fazia o segundo pedido responder 77 onde o primeiro respondeu 74,5. A
 * falha ficou escondida enquanto o pool de processos derrubava o worker
 * antes de ela ser contada.
 */
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    setupFiles: ['./test/ambiente-de-teste.ts'],
    root: './',
    include: ['**/*.disputa-spec.ts'],
    fileParallelism: false,
    hookTimeout: 60_000,
  },
});
