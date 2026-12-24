import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Retomada do onboarding (ONB-08).
 *
 * "Se o app fechar no meio, retoma do passo em que parou." Quem respondeu
 * quatro telas e fechou o app não deve recomeçar da primeira.
 */

const push = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}));

import WelcomePage from './WelcomePage.vue';
import { guardarPasso, limparRespostas } from '@/servicos/respostas';

function montar() {
  return mount(WelcomePage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
}

/** O botão que começa o onboarding, seja qual for o rótulo do momento. */
function botaoDeComecar(tela: ReturnType<typeof montar>) {
  return tela.find('[data-acao="comecar"]');
}

describe('Boas-vindas', () => {
  beforeEach(async () => {
    push.mockClear();
    localStorage.clear();
    await limparRespostas();
  });

  it('ONB-08: sem onboarding começado, começa do primeiro passo', async () => {
    const tela = montar();
    await flushPromises();
    await botaoDeComecar(tela).trigger('click');
    await flushPromises();

    expect(push).toHaveBeenCalledWith('/onboarding');
  });

  it('ONB-08: com o onboarding pela metade, retoma da etapa em que parou', async () => {
    await guardarPasso(4, { constituicao: 'vata' });

    const tela = montar();
    await flushPromises();
    await botaoDeComecar(tela).trigger('click');
    await flushPromises();

    expect(push).toHaveBeenCalledWith('/onboarding/preferencias');
  });

  it('ONB-08: o botão avisa que vai continuar, e não recomeçar', async () => {
    // Um botão que diz "Começar" e abre a quinta tela parece defeito.
    await guardarPasso(4, { constituicao: 'vata' });

    const tela = montar();
    await flushPromises();

    expect(botaoDeComecar(tela).text()).toContain('Continuar');
  });
});
